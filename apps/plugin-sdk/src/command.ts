import { assertCommandGroupCallback, CommandGroup } from './commandGroup';
import type { ICommandOptionConfig } from './interfaces/ICommandOptionConfig';
import type { ICommandSubcommandConfig } from './interfaces/ICommandSubcommandConfig';
import type { IPluginCommand } from './interfaces/IPluginCommand';
import type { IPluginCommandGroup } from './interfaces/IPluginCommandGroup';
import type { IPluginCommandRegistry } from './interfaces/IPluginCommandRegistry';
import type { IPluginContext } from './interfaces/IPluginContext';
import type { TPluginCommandGroupCallback } from './types/TPluginCommandGroupCallback';
import type { TPluginCommandHandler } from './types/TPluginCommandHandler';
import type { TPluginCommandOptionValue } from './types/TPluginCommandOptionValue';

const COMMAND_REGISTRY_KEY: symbol = Symbol.for(
  'mcbbsmis.pluginCommandRegistry'
);

function replayGroupSubcommands(
  group: IPluginCommandGroup,
  subcommands: ICommandSubcommandConfig[]
): void {
  for (const subcommand of subcommands) {
    if (!subcommand.isGroup) {
      group.subCommand(
        subcommand.name,
        subcommand.description,
        subcommand.handler ?? void 0
      );
      continue;
    }
    group.commandGroup(
      subcommand.name,
      subcommand.description,
      (child: IPluginCommandGroup): void => {
        if (subcommand.handler !== null) {
          child.execute(subcommand.handler);
        }
        replayGroupSubcommands(child, subcommand.subcommands);
      }
    );
  }
}

function replaySubcommands(
  builder: IPluginCommand,
  subcommands: ICommandSubcommandConfig[]
): void {
  for (const subcommand of subcommands) {
    builder.commandGroup(
      subcommand.name,
      subcommand.description,
      (group: IPluginCommandGroup): void => {
        if (subcommand.handler !== null) {
          group.execute(subcommand.handler);
        }
        replayGroupSubcommands(group, subcommand.subcommands);
      }
    );
  }
}

/**
 * Chainable plugin command declaration.
 *
 * A command only stores its configuration until {@link register} is called
 * with a plugin context. Registration replays the saved configuration onto
 * the context's command builder so host-side validation, ownership and
 * cleanup rules apply.
 */
export class Command {
  private readonly name: string;
  private descriptionText: string = '';
  private versionParts: number[] = [];
  private readonly options: ICommandOptionConfig[] = [];
  private readonly subcommands: ICommandSubcommandConfig[] = [];
  private handler: TPluginCommandHandler | null = null;
  private readonly registrations: WeakMap<IPluginContext, IPluginCommand> =
    new WeakMap();

  public constructor(name: string) {
    this.name = name;
  }

  public description(description: string): Command {
    this.descriptionText = description;
    return this;
  }

  public version(version: number[]): Command {
    this.versionParts = [...version];
    return this;
  }

  public getVersion(): string {
    return this.versionParts.join('.');
  }

  public option(
    flags: string,
    description: string,
    defaultValue?: TPluginCommandOptionValue
  ): Command {
    this.options.push({ flags, description, defaultValue });
    return this;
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
    this.subcommands.push(config);
    callback(new CommandGroup(config));
  }

  public execute(handler: TPluginCommandHandler): Command {
    this.handler = handler;
    return this;
  }

  private static getRegistry(context: IPluginContext): IPluginCommandRegistry {
    const registry: IPluginCommandRegistry | undefined = (
      context as unknown as Record<symbol, IPluginCommandRegistry | undefined>
    )[COMMAND_REGISTRY_KEY];
    if (!registry) {
      throw new Error(
        'Command requires a plugin context with a command registry.'
      );
    }
    return registry;
  }

  public register(context: IPluginContext): IPluginCommand {
    const registry: IPluginCommandRegistry = Command.getRegistry(context);
    const builder: IPluginCommand = registry.register(this.name);
    try {
      builder.description(this.descriptionText);
      builder.version([...this.versionParts]);
      for (const option of this.options) {
        builder.option(option.flags, option.description, option.defaultValue);
      }
      replaySubcommands(builder, this.subcommands);
      if (this.handler !== null) {
        builder.execute(this.handler);
      }
    } catch (error: unknown) {
      registry.unregister(this.name);
      throw error;
    }
    this.registrations.set(context, builder);
    return builder;
  }

  public unregister(context: IPluginContext): boolean {
    if (!this.registrations.has(context)) {
      return false;
    }
    this.registrations.delete(context);
    return Command.getRegistry(context).unregister(this.name);
  }
}
