import type { ChangeEvent, ReactNode } from 'react';

import type { IGlobalSettingsCardProps } from '../../interfaces/IGlobalSettingsCardProps';
import type { ILanguage } from '../../interfaces/ILanguage';

export default function GlobalSettingsCard({
  config,
  languages,
  languageError,
  translate,
  onUpdateConfig
}: IGlobalSettingsCardProps): ReactNode {
  return (
    <div className="card">
      <h2 id="globalSettings">🌍 {translate('globalSettings')}</h2>
      <div className="grid-2">
        <div>
          <label htmlFor="host-input" id="host">
            {translate('host')}
          </label>
          <input
            id="host-input"
            name="host"
            placeholder="e.g. 127.0.0.1"
            type="text"
            value={config ? config.host : ''}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              onUpdateConfig({ host: event.target.value })
            }
          />
        </div>
        <div>
          <label htmlFor="port-input" id="port">
            {translate('port')}
          </label>
          <input
            id="port-input"
            name="port"
            placeholder="e.g. 8080"
            type="number"
            value={config ? config.port : ''}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              onUpdateConfig({ port: Number(event.target.value) })
            }
          />
        </div>
        <div>
          <label htmlFor="language-select" id="language">
            {translate('language')}
          </label>
          <select
            id="language-select"
            name="language"
            value={config ? config.language : ''}
            onChange={(event: ChangeEvent<HTMLSelectElement>): void =>
              onUpdateConfig({ language: event.target.value })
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
            {translate('identifier')}
          </label>
          <input
            id="identifier-input"
            maxLength={1}
            name="identifier"
            placeholder="Instance ID"
            type="text"
            value={config ? config.identifier : ''}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              onUpdateConfig({
                identifier: event.target.value.slice(0, 1)
              })
            }
          />
        </div>
      </div>
    </div>
  );
}
