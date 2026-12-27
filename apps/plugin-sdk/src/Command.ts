import type { ICommandOptionConfig } from './interfaces/ICommandOptionConfig';
import type { ICommandSubcommandConfig } from './interfaces/ICommandSubcommandConfig';
import type { IPluginCommand } from './interfaces/IPluginCommand';
import type { IPluginCommandRegistry } from './interfaces/IPluginCommandRegistry';
import type { IPluginRuntimeContext } from './interfaces/IPluginRuntimeContext';
import type { TPluginCommandHandler } from './types/TPluginCommandHandler';
import type { TPluginCommandOptionValue } from './types/TPluginCommandOptionValue';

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
  private readonly registrations: WeakMap<
    IPluginRuntimeContext,
    IPluginCommand
  > = new WeakMap();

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

  public subcommand(name: string, description: string): Command {
    this.subcommands.push({ name, description });
    return this;
  }

  public execute(handler: TPluginCommandHandler): Command {
    this.handler = handler;
    return this;
  }

  private static getRegistry(
    context: IPluginRuntimeContext
  ): IPluginCommandRegistry {
    const registry: IPluginCommandRegistry | undefined = context.command;
    if (!registry) {
      throw new Error(
        'Command requires a plugin runtime context with a command registry.'
      );
    }
    return registry;
  }

  public register(context: IPluginRuntimeContext): IPluginCommand {
    const registry: IPluginCommandRegistry = Command.getRegistry(context);
    const builder: IPluginCommand = registry.register(this.name);
    try {
      builder.description(this.descriptionText);
      builder.version([...this.versionParts]);
      for (const option of this.options) {
        builder.option(option.flags, option.description, option.defaultValue);
      }
      for (const subcommand of this.subcommands) {
        builder.subcommand(subcommand.name, subcommand.description);
      }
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

  public unregister(context: IPluginRuntimeContext): boolean {
    if (!this.registrations.has(context)) {
      return false;
    }
    this.registrations.delete(context);
    return Command.getRegistry(context).unregister(this.name);
  }
}
