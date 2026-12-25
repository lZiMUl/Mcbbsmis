import type { IPluginCommand } from '../../interfaces/IPluginCommand';
import type { IPluginCommandDefinition } from '../../interfaces/IPluginCommandDefinition';
import type { IPluginCommandOptionDefinition } from '../../interfaces/IPluginCommandOptionDefinition';
import type { IPluginCommandOptions } from '../../interfaces/IPluginCommandOptions';
import type { IPluginCommandSubcommandDefinition } from '../../interfaces/IPluginCommandSubcommandDefinition';
import type { IPluginCommandSubcommands } from '../../interfaces/IPluginCommandSubcommands';
import type { TPluginCommandHandler } from '../../types/TPluginCommandHandler';
import type { TPluginCommandOptionValue } from '../../types/TPluginCommandOptionValue';
import { parseCommandContent } from './pluginCommandParser';

const LONG_FLAG_PATTERN: RegExp = /^--[a-z0-9][a-z0-9-]*$/i;
const SHORT_FLAG_PATTERN: RegExp = /^-[a-z0-9]$/i;

export class PluginCommandBuilder implements IPluginCommand {
  private readonly definition: IPluginCommandDefinition;

  public constructor(definition: IPluginCommandDefinition) {
    this.definition = definition;
  }

  public description(description: string): IPluginCommand {
    this.definition.description = description;
    return this;
  }

  public version(version: number[]): IPluginCommand {
    if (
      !Array.isArray(version) ||
      version.some(
        (value: number): boolean =>
          typeof value !== 'number' || !Number.isFinite(value)
      )
    ) {
      throw new Error('Command version elements must be finite numbers.');
    }
    this.definition.version = [...version];
    return this;
  }

  public getVersion(): string {
    return this.definition.version.join('.');
  }

  public option(
    flags: string,
    description: string,
    defaultValue: TPluginCommandOptionValue = false
  ): IPluginCommand {
    const tokens: string[] = flags
      .split(',')
      .map((token: string): string => token.trim());
    if (
      tokens.length === 0 ||
      tokens.some((token: string): boolean => token.length === 0)
    ) {
      throw new Error(`Invalid command option flags: "${flags}".`);
    }

    const normalizedTokens: string[] = tokens.map((token: string): string =>
      token.toLowerCase()
    );
    for (const token of normalizedTokens) {
      if (!LONG_FLAG_PATTERN.test(token) && !SHORT_FLAG_PATTERN.test(token)) {
        throw new Error(
          `Invalid command option flag "${token}" in "${flags}".`
        );
      }
      if (token === '-h' || token === '--help') {
        throw new Error(
          `Command option flag "${token}" is reserved for built-in help.`
        );
      }
    }

    let short: string | null = null;
    let long: string | null = null;
    for (const token of normalizedTokens) {
      if (token.startsWith('--')) {
        if (long === null) {
          long = token.slice(2);
        }
        continue;
      }
      if (short === null) {
        short = token.slice(1);
      }
    }

    const key: string | null = short ?? long;
    if (key === null) {
      throw new Error(
        `Command option "${flags}" must define a short or long flag.`
      );
    }

    const duplicate: boolean = this.definition.options.some(
      (existing: IPluginCommandOptionDefinition): boolean =>
        existing.key === key ||
        (short !== null && existing.short === short) ||
        (long !== null && existing.long === long)
    );
    if (duplicate) {
      throw new Error(`Command option "${key}" is already defined.`);
    }

    const takesValue: boolean =
      typeof defaultValue === 'string' || typeof defaultValue === 'number';
    this.definition.options.push({
      flags: normalizedTokens.join(', '),
      short,
      long,
      key,
      description,
      defaultValue,
      takesValue
    });
    return this;
  }

  public subcommand(name: string, description: string): IPluginCommand {
    const normalizedName: string = name.trim().toLowerCase();
    if (normalizedName.length === 0 || /\s/.test(normalizedName)) {
      throw new Error(`Invalid command subcommand name: "${name}".`);
    }
    const duplicate: boolean = this.definition.subcommands.some(
      (existing: IPluginCommandSubcommandDefinition): boolean =>
        existing.name === normalizedName
    );
    if (duplicate) {
      throw new Error(
        `Command subcommand "${normalizedName}" is already defined.`
      );
    }
    this.definition.subcommands.push({
      name: normalizedName,
      description
    });
    return this;
  }

  public execute(handler: TPluginCommandHandler): IPluginCommand {
    if (typeof handler !== 'function') {
      throw new Error('Command handler must be a function.');
    }
    this.definition.handler = handler;
    return this;
  }

  public opts(content: string | null): IPluginCommandOptions {
    return parseCommandContent(this.definition, content).options;
  }

  public subcmds(content: string | null): IPluginCommandSubcommands {
    return parseCommandContent(this.definition, content).subcommands;
  }
}
