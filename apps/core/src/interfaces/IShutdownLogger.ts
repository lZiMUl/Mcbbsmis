export interface IShutdownLogger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  flush(callback?: (error?: Error) => void): void;
}
