import { ELanguage } from '../enums/ELanguage';

export interface IGlobalConfigGlobal {
  host: string;
  port: number;
  language: ELanguage;
  identifier: string;
}
