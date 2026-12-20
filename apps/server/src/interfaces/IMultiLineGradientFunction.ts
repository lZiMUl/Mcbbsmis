import type { IGradientOptions } from './IGradientOptions';

export interface IMultiLineGradientFunction {
  (str: string): string;

  (str: string, opts?: IGradientOptions): string;
}
