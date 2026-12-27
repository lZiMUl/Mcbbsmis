'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { useTranslation } from 'react-i18next';

import I18nUtils from '../utils/i18nUtils';
import { LOGGER } from '../utils/loggerUtils';
import { loadConfigPanel } from '../utils/configPanelLoader';
import type { IConfigPanelLoaderResult } from '../interfaces/IConfigPanelLoaderResult';
import type { TLocale } from '../types/TLocale';
import BilibiliProfileCard from './configuration/bilibiliProfileCard';
import CrossPlatformCard from './configuration/crossPlatformCard';
import FeatureOptionsCard from './configuration/featureOptionsCard';
import GlobalSettingsCard from './configuration/globalSettingsCard';
import XboxCard from './configuration/xboxCard';
import type { IConfig } from '../interfaces/IConfig';
import type { ILanguage } from '../interfaces/ILanguage';

export default function ConfigPanel(): ReactNode {
  const { t } = useTranslation();
  const [config, setConfig] = useState<IConfig | null>(null);
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [languageError, setLanguageError] = useState<boolean>(false);
  const mountedRef: RefObject<boolean> = useRef<boolean>(true);
  const languageRequestIdRef: RefObject<number> = useRef<number>(0);

  useEffect((): (() => void) => {
    mountedRef.current = true;
    return (): void => {
      mountedRef.current = false;
    };
  }, []);

  useEffect((): (() => void) => {
    const controller: AbortController = new AbortController();
    let cancelled: boolean = false;

    async function loadConfig(): Promise<void> {
      const result: IConfigPanelLoaderResult = await loadConfigPanel(
        fetch,
        controller.signal
      );
      if (cancelled) {
        return;
      }
      if (result.configError !== null) {
        LOGGER.error({ err: result.configError }, 'Error loading config');
      }
      if (result.localeError !== null) {
        LOGGER.error({ err: result.localeError }, 'Error loading locale');
      }
      if (result.config === null) {
        return;
      }
      if (result.localeData !== null && result.localeLanguage !== null) {
        try {
          I18nUtils.addResourceBundle(
            result.localeLanguage,
            'translation',
            result.localeData,
            true,
            true
          );
          await I18nUtils.changeLanguage(result.localeLanguage);
        } catch (error: unknown) {
          LOGGER.error({ err: error }, 'Error applying locale');
        }
      }
      if (!cancelled) {
        setConfig(result.config);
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

  async function applyLanguage(language: string): Promise<void> {
    const requestId: number = languageRequestIdRef.current + 1;
    languageRequestIdRef.current = requestId;
    try {
      const response: Response = await fetch(
        `/api/locale?language=${encodeURIComponent(language)}`
      );
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      const data: unknown = await response.json();
      if (data === null || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('Invalid locale response');
      }
      if (!mountedRef.current || languageRequestIdRef.current !== requestId) {
        return;
      }
      I18nUtils.addResourceBundle(
        language,
        'translation',
        data as TLocale,
        true,
        true
      );
      await I18nUtils.changeLanguage(language);
    } catch (error: unknown) {
      if (mountedRef.current && languageRequestIdRef.current === requestId) {
        LOGGER.error({ err: error }, 'Error loading locale');
      }
    }
  }

  function updateConfig(patch: Partial<IConfig>): void {
    setConfig((previous: IConfig | null): IConfig | null =>
      previous ? { ...previous, ...patch } : previous
    );
    if (typeof patch.language === 'string') {
      void applyLanguage(patch.language);
    }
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
