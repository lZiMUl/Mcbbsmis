import type { ChangeEvent, ReactNode } from 'react';

import type { ICrossPlatformCardProps } from '../../interfaces/ICrossPlatformCardProps';

export default function CrossPlatformCard({
  config,
  translate,
  onToggleFeature
}: ICrossPlatformCardProps): ReactNode {
  return (
    <div className="card">
      <h2 id="cross-platform">🧩 {translate('cross-platform')}</h2>
      <div className="checkbox-group">
        <label className="checkbox" htmlFor="geyser">
          <input
            id="geyser"
            name="geyser"
            type="checkbox"
            checked={config ? config.options.geyser : false}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              onToggleFeature('geyser', event.target.checked)
            }
          />
          {translate('geyser')}
        </label>
        <label className="checkbox" htmlFor="floodgate">
          <input
            id="floodgate"
            name="floodgate"
            type="checkbox"
            checked={config ? config.options.floodgate : false}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              onToggleFeature('floodgate', event.target.checked)
            }
          />
          {translate('floodgate')}
        </label>
      </div>
    </div>
  );
}
