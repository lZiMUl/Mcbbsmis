import type { IGradientOptions } from './IGradientOptions';
import type { IMultiLineGradientFunction } from './IMultiLineGradientFunction';

export interface IGradientFunction {
  multiline: IMultiLineGradientFunction;

  (str: string): string;

  (str: string, opts?: IGradientOptions): string;
}
