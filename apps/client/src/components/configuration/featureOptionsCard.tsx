import type { ChangeEvent, ReactNode } from 'react';

import type { IConfig } from '../../interfaces/IConfig';
import type { IFeatureOptionsCardProps } from '../../interfaces/IFeatureOptionsCardProps';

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

export default function FeatureOptionsCard({
  config,
  translate,
  onToggleFeature
}: IFeatureOptionsCardProps): ReactNode {
  return (
    <div className="card">
      <h2 id="listenToEvents">⚙️ {translate('listenToEvents')}</h2>
      <div className="checkbox-group">
        {FEATURE_OPTIONS.map(
          (feature: keyof IConfig['options']): ReactNode => (
            <label className="checkbox" key={feature} htmlFor={feature}>
              <input
                id={feature}
                name={feature}
                type="checkbox"
                checked={config ? config.options[feature] : false}
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  onToggleFeature(feature, event.target.checked)
                }
              />
              {translate(feature)}
            </label>
          )
        )}
      </div>
    </div>
  );
}
