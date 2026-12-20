import type { ChangeEvent, ReactNode } from 'react';

import type { IXboxCardProps } from '../../interfaces/IXboxCardProps';

export default function XboxCard({
  config,
  translate,
  onUpdateConfig,
  onToggleFeature
}: IXboxCardProps): ReactNode {
  return (
    <div className="card">
      <h2>🎮 Xbox</h2>
      <label htmlFor="xbox_username-input" id="xbox-username">
        {translate('xbox-username')}
      </label>
      <input
        id="xbox_username-input"
        name="username_xbox"
        placeholder="Xbox username"
        type="text"
        value={config ? config.xbox.username : ''}
        onChange={(event: ChangeEvent<HTMLInputElement>): void =>
          onUpdateConfig({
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
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              onToggleFeature('resourcePack', event.target.checked)
            }
          />
          {translate('resourcePack')}
        </label>
      </div>
    </div>
  );
}
