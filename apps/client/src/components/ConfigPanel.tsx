'use client';

import { useEffect, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';

import ILanguage from '../interfaces/ILanguage';
import IConfig from '../interfaces/IConfig';
import ILocale from '../interfaces/ILocale';

const FEATURE_OPTIONS: ReadonlyArray<keyof IConfig['options']> = [
  'join',
  'follow',
  'share',
  'view',
  'online',
  'like',
  'danmaku',
  'gift'
];

export default function ConfigPanel(): ReactNode {
  const [locale, setLocale] = useState<ILocale>({});
  const [config, setConfig] = useState<IConfig | null>(null);
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [languageError, setLanguageError] = useState<boolean>(false);

  useEffect((): (() => void) => {
    let cancelled: boolean = false;

    async function loadConfig(): Promise<void> {
      try {
        const localeResponse: Response = await fetch('/api/locale');
        if (!localeResponse.ok) {
          throw new Error('HTTP ' + localeResponse.status);
        }
        const localeData: ILocale = await localeResponse.json();

        const configResponse: Response = await fetch('/api/config');
        if (!configResponse.ok) {
          throw new Error('Failed to fetch config');
        }
        const configData: IConfig = await configResponse.json();

        if (!cancelled) {
          setLocale(localeData);
          setConfig(configData);
        }
      } catch (error) {
        console.error('Error loading config:', error);
      }
    }

    void loadConfig();

    return (): void => {
      cancelled = true;
    };
  }, []);

  useEffect((): void => {
    async function loadLanguages(): Promise<void> {
      try {
        const response: Response = await fetch('/api/language');
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        const data: ILanguage[] = await response.json();
        setLanguages(data);
      } catch {
        setLanguageError(true);
      }
    }

    void loadLanguages();
  }, []);

  function getLabel(key: string): string {
    return locale[key] || '';
  }

  function updateConfig(patch: Partial<IConfig>): void {
    setConfig((previous: IConfig | null): IConfig | null =>
      previous ? { ...previous, ...patch } : previous
    );
  }

  function toggleFeature(
    feature: keyof IConfig['options']
  ): (event: ChangeEvent<HTMLInputElement>) => void {
    return (event: ChangeEvent<HTMLInputElement>): void => {
      const checked: boolean = event.target.checked;
      setConfig((previous: IConfig | null): IConfig | null => {
        if (!previous) {
          return previous;
        }
        return {
          ...previous,
          options: {
            ...previous.options,
            [feature]: checked
          }
        };
      });
    };
  }

  return (
    <>
      <h1 id="title">Mcbbsmis {getLabel('title')}</h1>
      <form action="/api/save" method="post">
        <div className="card">
          <h2 id="globalSettings">🌍 {getLabel('globalSettings')}</h2>
          <div className="grid-2">
            <div>
              <label htmlFor="host-input" id="host">
                {getLabel('host')}
              </label>
              <input
                id="host-input"
                name="host"
                placeholder="e.g. 127.0.0.1"
                type="text"
                value={config ? config.host : ''}
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  updateConfig({ host: event.target.value })
                }
              />
            </div>
            <div>
              <label htmlFor="port-input" id="port">
                {getLabel('port')}
              </label>
              <input
                id="port-input"
                name="port"
                placeholder="e.g. 8080"
                type="number"
                value={config ? config.port : ''}
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  updateConfig({ port: Number(event.target.value) })
                }
              />
            </div>
            <div>
              <label htmlFor="language-select" id="language">
                {getLabel('language')}
              </label>
              <select
                id="language-select"
                name="language"
                value={config ? config.language : ''}
                onChange={(event: ChangeEvent<HTMLSelectElement>): void =>
                  updateConfig({ language: event.target.value })
                }
              >
                {languages.length === 0 ? (
                  <option value="">
                    {languageError ? 'Select language' : 'Loading...'}
                  </option>
                ) : null}
                {languages.map((language: ILanguage): ReactNode => (
                  <option key={language.code} value={language.code}>
                    {`${language.name} (${language.code})`}
                  </option>
                ))}
              </select>
              <div
                className="error"
                id="lang-error"
                style={{ display: languageError ? 'block' : 'none' }}
              >
                Failed to load languages.
              </div>
            </div>
            <div>
              <label htmlFor="identifier-input" id="identifier">
                {getLabel('identifier')}
              </label>
              <input
                id="identifier-input"
                maxLength={1}
                name="identifier"
                placeholder="Instance ID"
                type="text"
                value={config ? config.identifier : ''}
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  updateConfig({
                    identifier: event.target.value.slice(0, 1)
                  })
                }
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h2 id="listenToEvents">⚙️ {getLabel('listenToEvents')}</h2>
          <div className="checkbox-group">
            {FEATURE_OPTIONS.map(
              (feature: keyof IConfig['options']): ReactNode => (
                <label className="checkbox" key={feature} htmlFor={feature}>
                  <input
                    id={feature}
                    name={feature}
                    type="checkbox"
                    checked={config ? config.options[feature] : false}
                    onChange={toggleFeature(feature)}
                  />
                  {getLabel(feature)}
                </label>
              )
            )}
          </div>
        </div>

        <div className="card">
          <h2 id="bilibiliProfile">
            🎬 Bilibili {getLabel('bilibiliProfile')}
          </h2>
          <div className="grid-2" id="bilibili-fields">
            <div>
              <label htmlFor="roomid-input" id="bili-roomid">
                {getLabel('bili-roomid')}
              </label>
              <input
                id="roomid-input"
                name="roomid"
                placeholder="Live room ID"
                type="number"
                value={config ? config.bilibili.roomid : ''}
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  updateConfig({
                    bilibili: {
                      ...(config
                        ? config.bilibili
                        : { roomid: 0, username: '' }),
                      roomid: Number(event.target.value)
                    }
                  })
                }
              />
            </div>
            <div>
              <label htmlFor="bili_userid-input" id="bili-userid">
                {getLabel('bili-userid')}
              </label>
              <input
                id="bili_userid-input"
                name="userid"
                placeholder="Bilibili user ID"
                type="number"
              />
            </div>
            <div>
              <label htmlFor="bili_username-input" id="bili-username">
                {getLabel('bili-username')}
              </label>
              <input
                id="bili_username-input"
                name="username_bili"
                placeholder="Bilibili username"
                type="text"
                value={config ? config.bilibili.username : ''}
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  updateConfig({
                    bilibili: {
                      ...(config
                        ? config.bilibili
                        : { roomid: 0, username: '' }),
                      username: event.target.value
                    }
                  })
                }
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h2>🎮 Xbox</h2>
          <label htmlFor="xbox_username-input" id="xbox-username">
            {getLabel('xbox-username')}
          </label>
          <input
            id="xbox_username-input"
            name="username_xbox"
            placeholder="Xbox username"
            type="text"
            value={config ? config.xbox.username : ''}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              updateConfig({
                xbox: { username: event.target.value }
              })
            }
          />
          <h2 id="resourcePackSupport" />
          <div className="checkbox-group">
            <label className="checkbox" htmlFor="resourcePack">
              <input
                id="resourcePack"
                name="resourcePack"
                type="checkbox"
                checked={config ? config.options.resourcePack : false}
                onChange={toggleFeature('resourcePack')}
              />
              {getLabel('resourcePack')}
            </label>
          </div>
        </div>

        <div className="card">
          <h2 id="cross-platform">🧩 {getLabel('cross-platform')}</h2>
          <div className="checkbox-group">
            <label className="checkbox" htmlFor="geyser">
              <input
                id="geyser"
                name="geyser"
                type="checkbox"
                checked={config ? config.options.geyser : false}
                onChange={toggleFeature('geyser')}
              />
              {getLabel('geyser')}
            </label>
            <label className="checkbox" htmlFor="floodgate">
              <input
                id="floodgate"
                name="floodgate"
                type="checkbox"
                checked={config ? config.options.floodgate : false}
                onChange={toggleFeature('floodgate')}
              />
              {getLabel('floodgate')}
            </label>
          </div>
        </div>

        <button className="submit-btn" id="save-configuration" type="submit">
          💾 {getLabel('save-configuration')}
        </button>
      </form>
    </>
  );
}
