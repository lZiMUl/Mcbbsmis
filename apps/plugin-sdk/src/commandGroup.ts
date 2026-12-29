import type { ICommandSubcommandConfig } from './interfaces/ICommandSubcommandConfig';
import type { IPluginCommandGroup } from './interfaces/IPluginCommandGroup';
import type { TPluginCommandGroupCallback } from './types/TPluginCommandGroupCallback';
import type { TPluginCommandHandler } from './types/TPluginCommandHandler';

export function assertCommandGroupCallback(
  callback: TPluginCommandGroupCallback
): void {
  if (typeof callback !== 'function') {
    throw new Error('Command group callback must be a function.');
  }
}

export class CommandGroup implements IPluginCommandGroup {
  private readonly config: ICommandSubcommandConfig;

  public constructor(config: ICommandSubcommandConfig) {
    this.config = config;
  }

  public description(description: string): void {
    this.config.description = description;
  }

  public execute(handler: TPluginCommandHandler): void {
    this.config.handler = handler;
  }

  public subCommand(
    name: string,
    description: string,
    handler?: TPluginCommandHandler
  ): void {
    this.config.subcommands.push({
      name,
      description,
      handler: handler ?? null,
      subcommands: [],
      isGroup: false
    });
  }

  public commandGroup(
    name: string,
    description: string,
    callback: TPluginCommandGroupCallback
  ): void {
    assertCommandGroupCallback(callback);
    const config: ICommandSubcommandConfig = {
      name,
      description,
      handler: null,
      subcommands: [],
      isGroup: true
    };
    this.config.subcommands.push(config);
    callback(new CommandGroup(config));
  }
}
