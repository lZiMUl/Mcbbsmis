'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import I18nUtils from '../utils/i18nUtils';
import { LOGGER } from '../utils/loggerUtils';
import BilibiliProfileCard from './configuration/bilibiliProfileCard';
import CrossPlatformCard from './configuration/crossPlatformCard';
import FeatureOptionsCard from './configuration/featureOptionsCard';
import GlobalSettingsCard from './configuration/globalSettingsCard';
import XboxCard from './configuration/xboxCard';
import type { IConfig } from '../interfaces/IConfig';
import type { ILanguage } from '../interfaces/ILanguage';
import type { TLocale } from '../types/TLocale';

export default function ConfigPanel(): ReactNode {
  const { t } = useTranslation();
  const [config, setConfig] = useState<IConfig | null>(null);
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [languageError, setLanguageError] = useState<boolean>(false);

  useEffect((): (() => void) => {
    const controller: AbortController = new AbortController();
    let cancelled: boolean = false;

    async function loadConfig(): Promise<void> {
      try {
        const [localeResponse, configResponse]: [Response, Response] =
          await Promise.all([
            fetch('/api/locale', { signal: controller.signal }),
            fetch('/api/config', { signal: controller.signal })
          ]);
        if (!localeResponse.ok) {
          throw new Error('HTTP ' + localeResponse.status);
        }
        if (!configResponse.ok) {
          throw new Error('Failed to fetch config');
        }
        const [localeData, configData]: [TLocale, IConfig] = await Promise.all([
          localeResponse.json(),
          configResponse.json()
        ]);

        if (!cancelled) {
          I18nUtils.addResourceBundle(
            configData.language,
            'translation',
            localeData,
            true,
            true
          );
          await I18nUtils.changeLanguage(configData.language);
          if (!cancelled) {
            setConfig(configData);
          }
        }
      } catch (error) {
        if (!cancelled) {
          LOGGER.error({ err: error }, 'Error loading config');
        }
      }
    }

    void loadConfig();

    return (): void => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  useEffect((): (() => void) => {
    const controller: AbortController = new AbortController();

    async function loadLanguages(): Promise<void> {
      try {
        const response: Response = await fetch('/api/language', {
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        const data: ILanguage[] = await response.json();
        setLanguages(data);
      } catch {
        if (!controller.signal.aborted) {
          setLanguageError(true);
        }
      }
    }

    void loadLanguages();

    return (): void => {
      controller.abort();
    };
  }, []);

  function translate(key: string): string {
    return config ? t(key) : '';
  }

  function updateConfig(patch: Partial<IConfig>): void {
    setConfig((previous: IConfig | null): IConfig | null =>
      previous ? { ...previous, ...patch } : previous
    );
  }

  function toggleFeature(
    feature: keyof IConfig['options'],
    checked: boolean
  ): void {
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
  }

  return (
    <>
      <h1 id="title">Mcbbsmis {translate('title')}</h1>
      <form action="/api/save" method="post">
        <GlobalSettingsCard
          config={config}
          languages={languages}
          languageError={languageError}
          translate={translate}
          onUpdateConfig={updateConfig}
        />
        <FeatureOptionsCard
          config={config}
          translate={translate}
          onToggleFeature={toggleFeature}
        />
        <BilibiliProfileCard
          config={config}
          translate={translate}
          onUpdateConfig={updateConfig}
        />
        <XboxCard
          config={config}
          translate={translate}
          onUpdateConfig={updateConfig}
          onToggleFeature={toggleFeature}
        />
        <CrossPlatformCard
          config={config}
          translate={translate}
          onToggleFeature={toggleFeature}
        />
        <button className="submit-btn" id="save-configuration" type="submit">
          💾 {translate('save-configuration')}
        </button>
      </form>
    </>
  );
}
