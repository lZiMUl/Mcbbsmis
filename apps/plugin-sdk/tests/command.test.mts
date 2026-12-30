import { describe, expect, it } from 'vitest';

import { Command } from '../src/index';
import type { IPluginCommand } from '../src/interfaces/IPluginCommand';
import type { IPluginCommandGroup } from '../src/interfaces/IPluginCommandGroup';
import type { IPluginCommandRegistry } from '../src/interfaces/IPluginCommandRegistry';
import type {
  IPluginCommandInfo,
  IPluginCommandInvocation,
  IPluginCommandOptions,
  IPluginCommandSubcommands,
  IPluginContext,
  TPluginCommandGroupCallback,
  TPluginCommandHandler
} from '../src/index';

const COMMAND_REGISTRY_KEY: symbol = Symbol.for(
  'mcbbsmis.pluginCommandRegistry'
);

type TFakeSubcommandConfig = {
  name: string;
  description: string;
  handler: TPluginCommandHandler | null;
  subcommands: TFakeSubcommandConfig[];
};

class FakeCommandGroup implements IPluginCommandGroup {
  public readonly calls: string[] = [];
  private readonly config: TFakeSubcommandConfig;

  public constructor(config: TFakeSubcommandConfig) {
    this.config = config;
  }

  public description(description: string): void {
    this.config.description = description;
    this.calls.push('description');
  }

  public execute(handler: TPluginCommandHandler): void {
    this.config.handler = handler;
    this.calls.push('execute');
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
      subcommands: []
    });
    this.calls.push('subcommand');
  }

  public commandGroup(
    name: string,
    description: string,
    callback: TPluginCommandGroupCallback
  ): void {
    const config: TFakeSubcommandConfig = {
      name,
      description,
      handler: null,
      subcommands: []
    };
    this.config.subcommands.push(config);
    this.calls.push('commandGroup');
    callback(new FakeCommandGroup(config));
  }
}

class FakeCommandBuilder implements IPluginCommand {
  public readonly calls: string[] = [];
  public descriptionText: string = '';
  public versionParts: number[] = [];
  public options: Array<{
    flags: string;
    description: string;
    defaultValue: unknown;
  }> = [];
  public subcommands: TFakeSubcommandConfig[] = [];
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

  public commandGroup(
    name: string,
    description: string,
    callback: TPluginCommandGroupCallback
  ): void {
    const config: TFakeSubcommandConfig = {
      name,
      description,
      handler: null,
      subcommands: []
    };
    this.subcommands.push(config);
    this.calls.push('commandGroup');
    callback(new FakeCommandGroup(config));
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
  context: IPluginContext;
  registry: FakeCommandRegistry;
} => {
  const registry: FakeCommandRegistry = new FakeCommandRegistry();
  const context: IPluginContext = {
    info: {
      id: 'plugin-a',
      name,
      version: [1, 0, 0],
      description: ''
    },
    path: {
      root: ''
    },
    system: {
      logger: {
        debug: (): void => {},
        info: (): void => {},
        warn: (): void => {},
        error: (): void => {}
      },
      config: {}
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
    message: {
      danmaku: {
        send: (): Promise<never> => Promise.reject(new Error('not used'))
      },
      chat: {
        send: (): Promise<boolean> => Promise.resolve(false)
      }
    }
  };
  Object.defineProperty(context, COMMAND_REGISTRY_KEY, {
    value: registry,
    enumerable: false
  });
  return { context, registry };
};

describe('Command', (): void => {
  it('stores configuration and does not register on construction', (): void => {
    const { context, registry } = createContext('plugin-a');
    const command: Command = new Command('hello');
    expect(registry.registerCalls).toEqual([]);
    expect(registry.has('hello')).toBe(false);
    expect(command.getVersion()).toBe('');

    command
      .description('Hello')
      .version([1, 2, 3])
      .option('-v, --version', 'Version', false);
    command.commandGroup('world', 'World', () => {});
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
      .option('-n, --name', 'Name', '');
    command.commandGroup('world', 'World', () => {});
    command.execute(handler);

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
      {
        name: 'world',
        description: 'World',
        handler: null,
        subcommands: []
      }
    ]);
    expect(fakeBuilder.handler).toBe(handler);
  });

  it('replays subcommand handlers onto the context builder', (): void => {
    const { context, registry } = createContext('plugin-a');
    const command: Command = new Command('hello');
    const worldHandler = (_invocation: IPluginCommandInvocation): void => {};
    command.commandGroup('world', 'World', group => {
      group.execute(worldHandler);
    });

    const builder: IPluginCommand = command.register(context);
    const fakeBuilder: FakeCommandBuilder = registry.builders.get('hello')!;
    expect(builder).toBe(fakeBuilder);
    expect(fakeBuilder.subcommands).toEqual([
      {
        name: 'world',
        description: 'World',
        handler: worldHandler,
        subcommands: []
      }
    ]);
  });

  it('replays nested command groups onto the context builder', (): void => {
    const { context, registry } = createContext('plugin-a');
    const command: Command = new Command('hello');
    const setHandler = (_invocation: IPluginCommandInvocation): void => {};
    const listHandler = (_invocation: IPluginCommandInvocation): void => {};
    const resetHandler = (_invocation: IPluginCommandInvocation): void => {};
    command.commandGroup('lang', 'Language settings', group => {
      group.subCommand('set', 'Set language', setHandler);
      group.subCommand('list', 'List languages', listHandler);
      group.commandGroup('reset', 'Reset language', nested => {
        nested.execute(resetHandler);
      });
    });

    const builder: IPluginCommand = command.register(context);
    const fakeBuilder: FakeCommandBuilder = registry.builders.get('hello')!;
    expect(builder).toBe(fakeBuilder);
    expect(fakeBuilder.subcommands).toEqual([
      {
        name: 'lang',
        description: 'Language settings',
        handler: null,
        subcommands: [
          {
            name: 'set',
            description: 'Set language',
            handler: setHandler,
            subcommands: []
          },
          {
            name: 'list',
            description: 'List languages',
            handler: listHandler,
            subcommands: []
          },
          {
            name: 'reset',
            description: 'Reset language',
            handler: resetHandler,
            subcommands: []
          }
        ]
      }
    ]);
  });

  it('replays callback-style command groups onto the context builder', (): void => {
    const { context, registry } = createContext('plugin-a');
    const command: Command = new Command('hello');
    const setHandler = (_invocation: IPluginCommandInvocation): void => {};
    const listHandler = (_invocation: IPluginCommandInvocation): void => {};
    command.commandGroup('lang', 'Lang', group => {
      group.subCommand('set', 'Set language', setHandler);
      group.subCommand('list', 'List languages', listHandler);
    });

    const builder: IPluginCommand = command.register(context);
    const fakeBuilder: FakeCommandBuilder = registry.builders.get('hello')!;
    expect(builder).toBe(fakeBuilder);
    expect(fakeBuilder.subcommands).toEqual([
      {
        name: 'lang',
        description: 'Lang',
        handler: null,
        subcommands: [
          {
            name: 'set',
            description: 'Set language',
            handler: setHandler,
            subcommands: []
          },
          {
            name: 'list',
            description: 'List languages',
            handler: listHandler,
            subcommands: []
          }
        ]
      }
    ]);
  });

  it('rejects non-function command group callbacks', (): void => {
    const { context } = createContext('plugin-a');
    const command: Command = new Command('hello');
    expect((): void => {
      command.commandGroup(
        'lang',
        'Language settings',
        'nope' as unknown as TPluginCommandGroupCallback
      );
    }).toThrow('Command group callback must be a function.');
    command.register(context);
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

  it('keeps the command registry non-enumerable and registers through Command', (): void => {
    const { context, registry } = createContext('plugin-a');
    const command: Command = new Command('hello');

    expect('command' in context).toBe(false);
    expect(Object.keys(context)).not.toContain('command');
    expect(
      Object.getOwnPropertyDescriptor(context, COMMAND_REGISTRY_KEY)?.enumerable
    ).toBe(false);

    command.register(context);

    expect(registry.registerCalls).toEqual(['hello']);
  });

  it('rejects a context without a command registry', (): void => {
    const { context } = createContext('plugin-a');
    const brokenContext: IPluginContext = { ...context };
    const command: Command = new Command('hello');

    expect(() => command.register(brokenContext)).toThrow(
      'Command requires a plugin context with a command registry.'
    );
  });
});
