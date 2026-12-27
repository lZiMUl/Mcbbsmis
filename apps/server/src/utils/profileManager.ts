import type { IProfile } from '../interfaces/IProfile';
import type { IProfileTemplate } from '../interfaces/IProfileTemplate';
import Config from '../config';
import BaseUtils from './base';
import fs from 'node:fs';
import { faker } from '@faker-js/faker';
import { join } from 'node:path';
import CookieUtils from './cookie';

class DataServer {
  protected readonly root: string;

  public constructor(root: string) {
    this.root = root;
  }

  protected get profilesFilePath(): string {
    return join(this.root, '..', 'profiles.json');
  }

  public load(): IProfileTemplate {
    try {
      return JSON.parse(
        fs.readFileSync(this.profilesFilePath, {
          encoding: 'utf-8'
        })
      ) as IProfileTemplate;
    } catch {
      return {
        lastUsed: '',
        profiles: []
      };
    }
  }

  public save(profileTemplate: IProfileTemplate): void {
    BaseUtils.saveFile(
      this.profilesFilePath,
      BaseUtils.formatProfileTemplate(profileTemplate)
    );
  }
}

class ProfileManager extends DataServer {
  private static INSTANCE: ProfileManager;
  private content: IProfileTemplate;

  private constructor(root: string) {
    super(root);
    this.content = super.load();
  }

  public get getLastUsed(): string {
    return this.content?.lastUsed ?? Config.APP_UUID;
  }

  public get getProfiles(): Array<IProfile> {
    return (
      this.content?.profiles ?? [
        {
          name: 'Default',
          uuid: Config.APP_UUID,
          createTime: new Date().getTime()
        }
      ]
    );
  }

  public static create(
    root: string = Config.PROFILES_DIR_PATH
  ): ProfileManager {
    if (!ProfileManager.INSTANCE) {
      ProfileManager.INSTANCE = new ProfileManager(root);
    }
    return ProfileManager.INSTANCE;
  }

  public createProfile(name: string, uuid: string): void {
    const profileTemplate: IProfileTemplate = super.load();
    profileTemplate.profiles.push({
      name,
      uuid,
      createTime: new Date().getTime()
    });
    super.save(profileTemplate);
  }

  public buildProfilePath(profileName: string): string {
    const uuid: string = !this.getLastUsed
      ? Config.APP_UUID
      : faker.string.uuid();
    this.createProfile(profileName, uuid);
    this.setProfile(uuid);
    return join(this.root, `${uuid}.toml`);
  }

  public getNameById(uuid: string): string {
    for (const profile of this.content.profiles) {
      if (uuid === profile.uuid) {
        return profile.name;
      }
    }
    return 'null';
  }

  public getFilePathById(uuid: string): string {
    for (const profile of this.content.profiles) {
      if (uuid === profile.uuid) {
        return join(this.root, `${uuid}.toml`);
      }
    }
    return 'null';
  }

  public setProfile(uuid: string): void {
    const profileTemplate: IProfileTemplate = this.load();
    profileTemplate.lastUsed = uuid;
    this.content = profileTemplate;
    super.save(profileTemplate);
  }

  public delete(): void {
    const uuid: string = this.getLastUsed;
    const profileTemplate: IProfileTemplate = super.load();
    profileTemplate.profiles = profileTemplate.profiles.filter(
      (profile: IProfile): boolean => profile.uuid !== uuid
    );
    profileTemplate.lastUsed = '';
    this.content = profileTemplate;
    super.save(profileTemplate);
    fs.rmSync(join(this.root, `${uuid}.toml`), {
      force: true,
      retryDelay: 1000
    });
    new CookieUtils().delete(uuid);
  }
}

export default ProfileManager;
