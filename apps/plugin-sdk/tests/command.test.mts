import { describe, expect, it } from 'vitest';

import { Command } from '../src/index';
import type { IPluginCommand } from '../src/interfaces/IPluginCommand';
import type { IPluginCommandRegistry } from '../src/interfaces/IPluginCommandRegistry';
import type {
  IPluginCommandInfo,
  IPluginCommandInvocation,
  IPluginCommandOptions,
  IPluginCommandSubcommands,
  IPluginRuntimeContext,
  TPluginCommandHandler
} from '../src/index';

class FakeCommandBuilder implements IPluginCommand {
  public readonly calls: string[] = [];
  public descriptionText: string = '';
  public versionParts: number[] = [];
  public options: Array<{
    flags: string;
    description: string;
    defaultValue: unknown;
  }> = [];
  public subcommands: Array<{ name: string; description: string }> = [];
  public handler: TPluginCommandHandler | null = null;

  public description(description: string): IPluginCommand {
    this.descriptionText = description;
    this.calls.push('description');
    return this;
  }

  public version(version: number[]): IPluginCommand {
    this.versionParts = [...version];
    this.calls.push('version');
    return this;
  }

  public getVersion(): string {
    return this.versionParts.join('.');
  }

  public option(
    flags: string,
    description: string,
    defaultValue?: unknown
  ): IPluginCommand {
    this.options.push({ flags, description, defaultValue });
    this.calls.push('option');
    return this;
  }

  public subcommand(name: string, description: string): IPluginCommand {
    this.subcommands.push({ name, description });
    this.calls.push('subcommand');
    return this;
  }

  public execute(handler: TPluginCommandHandler): IPluginCommand {
    this.handler = handler;
    this.calls.push('execute');
    return this;
  }

  public opts(): IPluginCommandOptions {
    return {};
  }

  public subcmds(): IPluginCommandSubcommands {
    return { cmd: null, args: [] };
  }
}

class FakeCommandRegistry implements IPluginCommandRegistry {
  public readonly registerCalls: string[] = [];
  public readonly unregisterCalls: string[] = [];
  public readonly builders: Map<string, FakeCommandBuilder> = new Map();

  public register(name: string): IPluginCommand {
    this.registerCalls.push(name);
    const builder: FakeCommandBuilder = new FakeCommandBuilder();
    this.builders.set(name, builder);
    return builder;
  }

  public unregister(name: string): boolean {
    this.unregisterCalls.push(name);
    return this.builders.delete(name);
  }

  public has(name: string): boolean {
    return this.builders.has(name);
  }

  public list(): IPluginCommandInfo[] {
    return [];
  }
}

const createContext = (
  name: string
): {
  context: IPluginRuntimeContext;
  registry: FakeCommandRegistry;
} => {
  const registry: FakeCommandRegistry = new FakeCommandRegistry();
  const context: IPluginRuntimeContext = {
    name,
    version: [1, 0, 0],
    rootPath: '',
    logger: {
      debug: (): void => {},
      info: (): void => {},
      warn: (): void => {},
      error: (): void => {}
    },
    tools: {
      register: (): never => {
        throw new Error('not used');
      },
      unregister: (): boolean => false,
      has: (): boolean => false,
      list: (): never[] => []
    },
    intercept: {
      listen: (): never => {
        throw new Error('not used');
      },
      unregister: (): boolean => false,
      has: (): boolean => false
    },
    danmaku: {
      send: (): Promise<never> => Promise.reject(new Error('not used'))
    },
    configs: {},
    command: registry
  };
  return { context, registry };
};

describe('Command', (): void => {
  it('stores configuration and does not register on construction', (): void => {
    const { context, registry } = createContext('plugin-a');
    const command: Command = new Command('hello');
    expect(registry.registerCalls).toEqual([]);
    expect(registry.has('hello')).toBe(false);
    expect(command.getVersion()).toBe('');

    expect(
      command
        .description('Hello')
        .version([1, 2, 3])
        .option('-v, --version', 'Version', false)
        .subcommand('world', 'World')
    ).toBe(command);
    expect(command.getVersion()).toBe('1.2.3');
    expect(registry.registerCalls).toEqual([]);
  });

  it('replays configuration onto the context builder at register', (): void => {
    const { context, registry } = createContext('plugin-a');
    const command: Command = new Command('hello');
    const handler = (_invocation: IPluginCommandInvocation): void => {};
    command
      .description('Hello')
      .version([1, 0, 0])
      .option('-v, --version', 'Version', false)
      .option('-n, --name', 'Name', '')
      .subcommand('world', 'World')
      .execute(handler);

    const builder: IPluginCommand = command.register(context);
    expect(registry.registerCalls).toEqual(['hello']);
    const fakeBuilder: FakeCommandBuilder = registry.builders.get('hello')!;
    expect(builder).toBe(fakeBuilder);
    expect(fakeBuilder.descriptionText).toBe('Hello');
    expect(fakeBuilder.versionParts).toEqual([1, 0, 0]);
    expect(fakeBuilder.options).toEqual([
      { flags: '-v, --version', description: 'Version', defaultValue: false },
      { flags: '-n, --name', description: 'Name', defaultValue: '' }
    ]);
    expect(fakeBuilder.subcommands).toEqual([
      { name: 'world', description: 'World' }
    ]);
    expect(fakeBuilder.handler).toBe(handler);
  });

  it('unregisters only in a context where it was registered', (): void => {
    const first = createContext('plugin-a');
    const second = createContext('plugin-b');
    const command: Command = new Command('hello');

    expect(command.unregister(first.context)).toBe(false);
    expect(first.registry.unregisterCalls).toEqual([]);

    command.description('Hello').register(first.context);
    expect(command.unregister(second.context)).toBe(false);
    expect(second.registry.unregisterCalls).toEqual([]);
    expect(first.registry.unregisterCalls).toEqual([]);

    expect(command.unregister(first.context)).toBe(true);
    expect(first.registry.unregisterCalls).toEqual(['hello']);
    expect(command.unregister(first.context)).toBe(false);
    expect(first.registry.unregisterCalls).toEqual(['hello']);
  });

  it('rejects a context without a command registry', (): void => {
    const { context } = createContext('plugin-a');
    const brokenContext: IPluginRuntimeContext = {
      ...context,
      command: void 0
    } as unknown as IPluginRuntimeContext;
    const command: Command = new Command('hello');

    expect(() => command.register(brokenContext)).toThrow(
      'Command requires a plugin runtime context with a command registry.'
    );
  });
});
