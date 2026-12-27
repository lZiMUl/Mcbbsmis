import type { IShutdownLogger } from './IShutdownLogger';

export interface IShutdownOptions {
  readonly logger: IShutdownLogger;
  readonly exit: (code: number) => void;
  readonly closeLogger?: () => void;
  readonly timeoutMs?: number;
}
