import Config from '../config';
import type { IParsedCommandContent } from '../interfaces/IParsedCommandContent';
import type { IPluginCommand } from '../interfaces/IPluginCommand';
import type { IPluginCommandDefinition } from '../interfaces/IPluginCommandDefinition';
import type { IPluginCommandInfo } from '../interfaces/IPluginCommandInfo';
import type { IPluginCommandInvocation } from '../interfaces/IPluginCommandInvocation';
import type { IPluginCommandOwnerMetadata } from '../interfaces/IPluginCommandOwnerMetadata';
import type { IPluginCommandRegistry } from '../interfaces/IPluginCommandRegistry';
import type { IPluginCommandSubcommandDefinition } from '../interfaces/IPluginCommandSubcommandDefinition';
import type { IRegisteredCommand } from '../interfaces/IRegisteredCommand';
import type { TPluginCommandHandler } from '../types/TPluginCommandHandler';
import { formatMessage } from '../utils/formatMessage';
import { LOGGER } from '../utils/logger';
import { PluginCommandBuilder } from './plugin/pluginCommandBuilder';
import {
  findSubcommandChain,
  formatCommandHelp,
  parseCommandContent
} from './plugin/pluginCommandParser';
import { getErrorMessage } from './plugin/pluginError';

const RESERVED_NAMES: ReadonlyArray<string> = [
  'help',
  'send',
  'config',
  'keyword',
  'plugin',
  'h',
  's',
  'c',
  'k',
  'p'
];

class PluginCommandService {
  private static INSTANCE: PluginCommandService | undefined;

  private readonly commands: Map<string, IRegisteredCommand> = new Map();
  private readonly ownerMetadata: Map<string, IPluginCommandOwnerMetadata> =
    new Map();

  public static getInstance(): PluginCommandService {
    const existing: PluginCommandService | undefined =
      PluginCommandService.INSTANCE;
    if (existing !== void 0) {
      return existing;
    }
    const created: PluginCommandService = new PluginCommandService();
    PluginCommandService.INSTANCE = created;
    return created;
  }

  public register(owner: string, name: string): IPluginCommand {
    const normalizedOwner: string = owner.trim();
    if (normalizedOwner.length === 0) {
      throw new Error('Plugin command owner must be a non-empty string.');
    }
    const trimmedName: string = name.trim();
    if (trimmedName.length === 0) {
      throw new Error('Plugin command name must be a non-empty string.');
    }
    if (/\s/.test(trimmedName)) {
      throw new Error(
        `Plugin command name "${trimmedName}" must not contain whitespace.`
      );
    }
    if (trimmedName.startsWith('-')) {
      throw new Error(
        `Plugin command name "${trimmedName}" must not start with "-".`
      );
    }
    const key: string = trimmedName.toLowerCase();
    if (RESERVED_NAMES.includes(key)) {
      throw new Error(
        `Plugin "${normalizedOwner}" cannot register reserved command name "${trimmedName}". Reserved command names: help, send, config, keyword, plugin (aliases: h, s, c, k, p).`
      );
    }
    if (this.commands.has(key)) {
      throw new Error(`Command "${trimmedName}" is already registered.`);
    }

    const definition: IPluginCommandDefinition = {
      name: key,
      description: '',
      version: [],
      options: [],
      subcommands: [],
      handler: null
    };
    this.commands.set(key, {
      owner: normalizedOwner,
      definition
    });
    return new PluginCommandBuilder(definition);
  }

  public unregister(owner: string, name: string): boolean {
    const normalizedOwner: string = owner.trim();
    const key: string = name.trim().toLowerCase();
    const existing: IRegisteredCommand | undefined = this.commands.get(key);
    if (!existing || existing.owner !== normalizedOwner) {
      return false;
    }
    this.commands.delete(key);
    return true;
  }

  public unregisterOwner(owner: string): number {
    const normalizedOwner: string = owner.trim();
    this.ownerMetadata.delete(normalizedOwner);
    let removed: number = 0;
    for (const [name, entry] of this.commands) {
      if (entry.owner === normalizedOwner) {
        this.commands.delete(name);
        removed += 1;
      }
    }
    return removed;
  }

  public has(name: string): boolean {
    const key: string = name.trim().toLowerCase();
    if (key.length === 0) {
      return false;
    }
    return this.commands.has(key);
  }

  public list(): IPluginCommandInfo[] {
    return Array.from(this.commands.values())
      .map((entry: IRegisteredCommand): IPluginCommandInfo => {
        const metadata: IPluginCommandOwnerMetadata | undefined =
          this.ownerMetadata.get(entry.owner);
        const description: string =
          entry.definition.description.length > 0
            ? entry.definition.description
            : (metadata?.description ?? '');
        const version: number[] =
          entry.definition.version.length > 0
            ? [...entry.definition.version]
            : [...(metadata?.version ?? [])];
        return {
          name: entry.definition.name,
          description,
          version,
          plugin: entry.owner
        };
      })
      .sort((left: IPluginCommandInfo, right: IPluginCommandInfo): number =>
        left.name.localeCompare(right.name)
      );
  }

  public createScopedRegistry(
    owner: string,
    metadata?: IPluginCommandOwnerMetadata
  ): IPluginCommandRegistry {
    const normalizedOwner: string = owner.trim();
    if (metadata !== void 0) {
      this.ownerMetadata.set(normalizedOwner, {
        description: metadata.description,
        version: [...metadata.version]
      });
    }
    return {
      register: (name: string): IPluginCommand =>
        this.register(normalizedOwner, name),
      unregister: (name: string): boolean =>
        this.unregister(normalizedOwner, name),
      has: (name: string): boolean => this.has(name),
      list: (): IPluginCommandInfo[] =>
        this.list().filter(
          (info: IPluginCommandInfo): boolean => info.plugin === normalizedOwner
        )
    };
  }

  public async execute(
    name: string,
    content: string | null,
    sendMessage: (message: string) => void
  ): Promise<boolean> {
    const key: string = name.trim().toLowerCase();
    const entry: IRegisteredCommand | undefined = this.commands.get(key);
    if (!entry) {
      return false;
    }
    const definition: IPluginCommandDefinition = entry.definition;
    const parsed: IParsedCommandContent = parseCommandContent(
      definition,
      content
    );
    const matchedChain: IPluginCommandSubcommandDefinition[] =
      findSubcommandChain(definition, parsed.subcommands.path);
    let matchedHandler: TPluginCommandHandler | null = null;
    for (let index: number = matchedChain.length - 1; index >= 0; index -= 1) {
      if (matchedChain[index].handler !== null) {
        matchedHandler = matchedChain[index].handler;
        break;
      }
    }
    const handler: TPluginCommandHandler | null =
      matchedHandler ?? definition.handler;
    if (parsed.help) {
      const lines: string[] = formatCommandHelp(
        definition,
        parsed.subcommands.path
      );
      for (const line of lines) {
        sendMessage(line);
      }
      return true;
    }
    if (handler === null) {
      const lines: string[] = formatCommandHelp(
        definition,
        parsed.subcommands.path
      );
      for (const line of lines) {
        sendMessage(line);
      }
      return true;
    }

    const invocation: IPluginCommandInvocation = {
      name: definition.name,
      content: (content ?? '').trim(),
      options: parsed.options,
      subcommands: parsed.subcommands,
      sendMessage
    };
    try {
      await handler(invocation);
    } catch (error: unknown) {
      LOGGER.warn(
        formatMessage(Config.LANGUAGE.translate('127'), [
          definition.name,
          getErrorMessage(error)
        ])
      );
    }
    return true;
  }

  public clear(): void {
    this.commands.clear();
    this.ownerMetadata.clear();
  }
}

export default PluginCommandService;
