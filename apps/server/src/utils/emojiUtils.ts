import { readFileSync } from 'fs';
import type { IEmojiData } from '../interfaces/IEmojiData';
import type { TEmojiKv } from '../types/TEmojiKv';
import type { TEmojiVk } from '../types/TEmojiVk';
import { LOGGER } from './loggerUtils';

class EmojiUtils {
  private static INSTANCE: EmojiUtils;
  private readonly kv: TEmojiKv = new Map<
    IEmojiData['name'],
    IEmojiData['code']
  >();
  private readonly vk: TEmojiVk = new Map<
    IEmojiData['code'],
    IEmojiData['name']
  >();

  private constructor(path: string) {
    this.load(path);
  }

  public static create(path: string): EmojiUtils {
    if (!EmojiUtils.INSTANCE) {
      EmojiUtils.INSTANCE = new EmojiUtils(path);
    }
    return EmojiUtils.INSTANCE;
  }

  public getCodeByName(name: string): string {
    return this.kv.get(name) ?? name;
  }

  public getNameByCode(code: string): string {
    return this.vk.get(code) ?? code;
  }

  private load(path: string): void {
    try {
      const data: Array<IEmojiData> = JSON.parse(
        readFileSync(path, {
          encoding: 'utf-8',
          flag: 'r'
        })
      ) as Array<IEmojiData>;

      for (const { name, code } of data) {
        this.kv.set(name, code);
        this.vk.set(code, name);
      }
    } catch (error) {
      if (error instanceof Error) {
        LOGGER.error(error);
      }
    }
  }
}

export default EmojiUtils;
