import type { IConfig } from './IConfig';

export interface IBilibiliProfileCardProps {
  config: IConfig | null;
  translate: (key: string) => string;
  onUpdateConfig: (patch: Partial<IConfig>) => void;
}
