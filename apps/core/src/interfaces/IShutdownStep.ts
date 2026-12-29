export interface IShutdownStep {
  readonly name: string;
  run(): void | Promise<void>;
}
