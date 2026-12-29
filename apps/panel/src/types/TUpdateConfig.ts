import type { IConfig } from '../interfaces/IConfig';

export type TUpdateConfig = (patch: Partial<IConfig>) => void;
