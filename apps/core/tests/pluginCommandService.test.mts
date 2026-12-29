import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { IPluginCommandInvocation } from '../src/interfaces/IPluginCommandInvocation';
import PluginCommandService from '../src/service/pluginCommandService';

describe('PluginCommandService', (): void => {
  let service: PluginCommandService;

  beforeEach((): void => {
    service = new PluginCommandService();
  });

  it('rejects reserved names, invalid names, and duplicates', (): void => {
    const reserved: string[] = [
      'help',
      'send',
      'config',
      'keyword',
      'plugin',
      'h',
      's',
      'c',
      'k',
      'p',
      'HELP',
      'P'
    ];
    for (const name of reserved) {
      expect((): void => {
        service.register('alpha', name);
      }).toThrow(
        `Plugin "alpha" cannot register reserved command name "${name}". Reserved command names: help, send, config, keyword, plugin (aliases: h, s, c, k, p).`
      );
    }

    expect((): void => {
      service.register('alpha', '   ');
    }).toThrow();
    expect((): void => {
      service.register('   ', 'hello');
    }).toThrow();
    expect((): void => {
      service.register('alpha', 'bad name');
    }).toThrow();
    expect((): void => {
      service.register('alpha', '-bad');
    }).toThrow();

    service.register('alpha', 'hello');
    expect((): void => {
      service.register('beta', 'HELLO');
    }).toThrow('Command "HELLO" is already registered.');
  });

  it('lists scoped commands and unregisters by owner', (): void => {
    const alpha = service.createScopedRegistry('alpha');
    const beta = service.createScopedRegistry('beta');
    alpha.register('zeta').description('Zeta');
    alpha.register('alpha').description('Alpha').version([2, 0]);
    beta.register('beta').description('Beta');

    expect(alpha.has('zeta')).toBe(true);
    expect(alpha.has('beta')).toBe(true);
    expect(alpha.list()).toEqual([
      {
        name: 'alpha',
        description: 'Alpha',
        version: [2, 0],
        plugin: 'alpha'
      },
      {
        name: 'zeta',
        description: 'Zeta',
        version: [],
        plugin: 'alpha'
      }
    ]);
    expect(beta.list()).toEqual([
      {
        name: 'beta',
        description: 'Beta',
        version: [],
        plugin: 'beta'
      }
    ]);

    expect(alpha.unregister('beta')).toBe(false);
    expect(service.unregisterOwner('alpha')).toBe(2);
    expect(alpha.list()).toEqual([]);
    expect(service.has('alpha')).toBe(false);
    expect(service.has('beta')).toBe(true);
    expect(service.has('   ')).toBe(false);
    expect(beta.unregister('beta')).toBe(true);
    expect(service.list()).toEqual([]);
  });

  it('builds command metadata, options, and subcommands', (): void => {
    const command = service.register('alpha', 'hello');
    expect(command.description('Demo')).toBe(command);
    expect(command.version([1, 2, 3])).toBe(command);
    expect(command.getVersion()).toBe('1.2.3');
    expect(command.option('-v, --version', 'Show version', false)).toBe(
      command
    );
    command.commandGroup('world', 'World subcommand', group => {
      group.subCommand('child', 'Child');
    });

    expect(service.list()).toEqual([
      {
        name: 'hello',
        description: 'Demo',
        version: [1, 2, 3],
        plugin: 'alpha'
      }
    ]);

    expect((): void => {
      command.version([1, Number.NaN]);
    }).toThrow();
    expect((): void => {
      command.option('-h', 'Help', false);
    }).toThrow();
    expect((): void => {
      command.option('--help', 'Help', false);
    }).toThrow();
    expect((): void => {
      command.option('bad', 'Bad', false);
    }).toThrow();
    expect((): void => {
      command.option('-v, --verbose', 'Duplicate short', false);
    }).toThrow();
    expect((): void => {
      command.commandGroup('world', 'Duplicate', () => {});
    }).toThrow();
    expect((): void => {
      command.commandGroup('', 'Empty', () => {});
    }).toThrow();
    expect((): void => {
      command.execute(null as unknown as () => void);
    }).toThrow();
  });

  it('parses options, values, clusters, terminator, and subcommands', (): void => {
    const command = service.register('alpha', 'hello');
    command
      .description('Demo')
      .option('-v, --version', 'Show version', false)
      .option('-a, --all', 'All', false)
      .option('-b, --beta', 'Beta', false)
      .option('-n, --name', 'Name', 'none')
      .option('-c, --count', 'Count', 1)
      .option('--only', 'Only long', false);
    command.commandGroup('world', 'World', () => {});

    expect(command.opts('world foo -v')).toEqual({
      v: true,
      a: false,
      b: false,
      n: 'none',
      c: 1,
      only: false
    });
    expect(command.subcmds('world foo -v')).toEqual({
      cmd: 'world',
      path: ['world'],
      args: ['foo']
    });

    expect(command.opts('world --version')).toEqual({
      v: true,
      a: false,
      b: false,
      n: 'none',
      c: 1,
      only: false
    });
    expect(command.opts('-ab')).toMatchObject({ a: true, b: true });
    expect(command.opts('--name foo')).toMatchObject({ n: 'foo' });
    expect(command.opts('--name=foo')).toMatchObject({ n: 'foo' });
    expect(command.opts('-na')).toMatchObject({ n: 'a' });
    expect(command.opts('--count 5')).toMatchObject({ c: 5 });
    expect(command.opts('-c 7')).toMatchObject({ c: 7 });

    expect(command.subcmds('world -- --version -v')).toEqual({
      cmd: 'world',
      path: ['world'],
      args: ['--version', '-v']
    });
    expect(command.opts('world -- --version -v')).toMatchObject({
      v: false
    });

    expect(command.subcmds('world -a foo -v')).toEqual({
      cmd: 'world',
      path: ['world'],
      args: ['foo']
    });
    expect(command.subcmds('unknown foo')).toEqual({
      cmd: null,
      path: [],
      args: ['unknown', 'foo']
    });
    expect(command.subcmds('')).toEqual({ cmd: null, path: [], args: [] });
    expect(command.subcmds('-z')).toEqual({
      cmd: null,
      path: [],
      args: ['-z']
    });

    const plain = service.register('alpha', 'plain');
    expect(plain.subcmds('world foo')).toEqual({
      cmd: null,
      path: [],
      args: ['world', 'foo']
    });
    expect(plain.subcmds(null)).toEqual({ cmd: null, path: [], args: [] });
  });

  it('executes handlers with parsed invocation and message sender', async (): Promise<void> => {
    let received: IPluginCommandInvocation | undefined;
    const command = service.register('alpha', 'hello');
    command
      .description('Demo')
      .version([1, 0, 0])
      .option('-v, --version', 'Show version', false);
    command.commandGroup('world', 'World', () => {});
    command.execute((invocation: IPluginCommandInvocation): void => {
      received = invocation;
      invocation.sendMessage('inside');
    });
    const sendMessage = vi.fn();

    await expect(
      service.execute('HELLO', '  world foo -v  ', sendMessage)
    ).resolves.toBe(true);

    expect(received).toBeDefined();
    expect(received?.name).toBe('hello');
    expect(received?.content).toBe('world foo -v');
    expect(received?.options).toEqual({ v: true });
    expect(received?.subcommands).toEqual({
      cmd: 'world',
      path: ['world'],
      args: ['foo']
    });
    expect(received?.sendMessage).toBe(sendMessage);
    expect(sendMessage).toHaveBeenCalledWith('inside');
  });

  it('sends help lines for -h, --help, and missing handlers', async (): Promise<void> => {
    const handler = vi.fn();
    const command = service.register('alpha', 'hello');
    command
      .description('Demo')
      .version([1, 0, 0])
      .option('-v, --version', 'Show version', false);
    command.commandGroup('world', 'World', () => {});
    command.execute(handler);

    const expectedLines: string[] = [
      'hello v1.0.0 - Demo',
      'Usage: $hello [options] [subcommand]',
      'Options:',
      '  -h, --help - Show help',
      '  -v, --version - Show version (default: false)',
      'Subcommands:',
      '  world - World'
    ];

    const shortHelp = vi.fn();
    await expect(service.execute('hello', '-h', shortHelp)).resolves.toBe(true);
    expect(handler).not.toHaveBeenCalled();
    expect(shortHelp).toHaveBeenCalledTimes(expectedLines.length);
    expectedLines.forEach((line: string, index: number): void => {
      expect(shortHelp).toHaveBeenNthCalledWith(index + 1, line);
    });

    const longHelp = vi.fn();
    await expect(service.execute('hello', '--help', longHelp)).resolves.toBe(
      true
    );
    expect(handler).not.toHaveBeenCalled();

    service.register('alpha', 'bare');
    const bareHelp = vi.fn();
    await expect(service.execute('bare', null, bareHelp)).resolves.toBe(true);
    expect(bareHelp).toHaveBeenNthCalledWith(1, 'bare');
    expect(bareHelp).toHaveBeenNthCalledWith(
      2,
      'Usage: $bare [options] [subcommand]'
    );

    await expect(service.execute('missing', null, vi.fn())).resolves.toBe(
      false
    );
  });

  it('dispatches matched subcommands to their own handlers', async (): Promise<void> => {
    const rootHandler = vi.fn();
    const worldHandler = vi.fn((invocation: IPluginCommandInvocation): void => {
      invocation.sendMessage('world handled');
    });
    const command = service.register('alpha', 'hello');
    command.option('-v, --version', 'Show version', false);
    command.commandGroup('world', 'World', group => {
      group.execute(worldHandler);
    });
    command.execute(rootHandler);
    const sendMessage = vi.fn();

    await expect(
      service.execute('hello', 'world foo -v', sendMessage)
    ).resolves.toBe(true);
    expect(worldHandler).toHaveBeenCalledTimes(1);
    expect(rootHandler).not.toHaveBeenCalled();
    const invocation: IPluginCommandInvocation = worldHandler.mock.calls[0][0];
    expect(invocation.options).toEqual({ v: true });
    expect(invocation.subcommands).toEqual({
      cmd: 'world',
      path: ['world'],
      args: ['foo']
    });
    expect(invocation.sendMessage).toBe(sendMessage);
    expect(sendMessage).toHaveBeenCalledWith('world handled');

    const unmatchedSend = vi.fn();
    await expect(
      service.execute('hello', 'other foo', unmatchedSend)
    ).resolves.toBe(true);
    expect(rootHandler).toHaveBeenCalledTimes(1);
    const rootInvocation: IPluginCommandInvocation =
      rootHandler.mock.calls[0][0];
    expect(rootInvocation.subcommands).toEqual({
      cmd: null,
      path: [],
      args: ['other', 'foo']
    });

    await expect(service.execute('hello', null, vi.fn())).resolves.toBe(true);
    expect(rootHandler).toHaveBeenCalledTimes(2);
  });

  it('prefers a subcommand handler over the root handler', async (): Promise<void> => {
    const rootHandler = vi.fn();
    const worldHandler = vi.fn();
    const command = service.register('alpha', 'hello');
    command.commandGroup('world', 'World', group => {
      group.execute(worldHandler);
    });
    command.execute(rootHandler);

    await expect(service.execute('hello', 'world', vi.fn())).resolves.toBe(
      true
    );
    expect(worldHandler).toHaveBeenCalledTimes(1);
    expect(rootHandler).not.toHaveBeenCalled();
  });

  it('shows subcommand help for matched subcommand with -h', async (): Promise<void> => {
    const rootHandler = vi.fn();
    const worldHandler = vi.fn();
    const command = service.register('alpha', 'hello');
    command
      .description('Demo')
      .version([1, 0, 0])
      .option('-v, --version', 'Show version', false);
    command.commandGroup('world', 'World', group => {
      group.execute(worldHandler);
    });
    command.execute(rootHandler);
    const sendMessage = vi.fn();

    await expect(
      service.execute('hello', 'world -h', sendMessage)
    ).resolves.toBe(true);
    expect(rootHandler).not.toHaveBeenCalled();
    expect(worldHandler).not.toHaveBeenCalled();
    const expectedLines: string[] = [
      'hello world - World',
      'Usage: $hello world [args]',
      'Options:',
      '  -h, --help - Show help',
      '  -v, --version - Show version (default: false)'
    ];
    expect(sendMessage).toHaveBeenCalledTimes(expectedLines.length);
    expectedLines.forEach((line: string, index: number): void => {
      expect(sendMessage).toHaveBeenNthCalledWith(index + 1, line);
    });
  });

  it('rejects non-function subcommand handlers', (): void => {
    const command = service.register('alpha', 'hello');
    command.commandGroup('world', 'World', group => {
      expect((): void => {
        group.subCommand('child', 'Child', 'nope' as unknown as () => void);
      }).toThrow('Command subcommand handler must be a function.');
    });
  });

  it('falls back to the root handler when a subcommand has no handler', async (): Promise<void> => {
    const rootHandler = vi.fn();
    const command = service.register('alpha', 'hello');
    command.commandGroup('world', 'World', () => {});
    command.execute(rootHandler);
    const sendMessage = vi.fn();

    await expect(
      service.execute('hello', 'world foo', sendMessage)
    ).resolves.toBe(true);
    expect(rootHandler).toHaveBeenCalledTimes(1);
    const invocation: IPluginCommandInvocation = rootHandler.mock.calls[0][0];
    expect(invocation.subcommands).toEqual({
      cmd: 'world',
      path: ['world'],
      args: ['foo']
    });
  });

  it('catches handler errors and still reports success', async (): Promise<void> => {
    service.register('alpha', 'boom').execute((): never => {
      throw new Error('handler failed');
    });

    await expect(service.execute('boom', null, vi.fn())).resolves.toBe(true);
  });

  it('resolves command metadata from definitions first with manifest fallback', (): void => {
    const registry = service.createScopedRegistry('meta-plugin', {
      description: 'Manifest description',
      version: [9, 8, 7]
    });
    registry.register('fallback');
    registry.register('defined').description('Own description').version([1, 2]);
    registry.register('partial').description('Own only');

    expect(registry.list()).toEqual([
      {
        name: 'defined',
        description: 'Own description',
        version: [1, 2],
        plugin: 'meta-plugin'
      },
      {
        name: 'fallback',
        description: 'Manifest description',
        version: [9, 8, 7],
        plugin: 'meta-plugin'
      },
      {
        name: 'partial',
        description: 'Own only',
        version: [9, 8, 7],
        plugin: 'meta-plugin'
      }
    ]);

    expect(service.unregisterOwner('meta-plugin')).toBe(3);
    expect(service.list()).toEqual([]);
    service.register('meta-plugin', 'after');
    expect(service.list()).toEqual([
      {
        name: 'after',
        description: '',
        version: [],
        plugin: 'meta-plugin'
      }
    ]);
  });

  it('resolves nested subcommand groups and dispatches deepest handlers', async (): Promise<void> => {
    const rootHandler = vi.fn();
    const setHandler = vi.fn();
    const resetHandler = vi.fn();
    const command = service.register('alpha', 'settings');
    command.option('-v, --version', 'Show version', false);
    command.execute(rootHandler);
    command.commandGroup('lang', 'Language settings', group => {
      group.subCommand('set', 'Set language', setHandler);
      group.commandGroup('reset', 'Reset language', nested => {
        nested.execute(resetHandler);
      });
    });

    const setSend = vi.fn();
    await expect(
      service.execute('settings', 'lang set zh_CN -v', setSend)
    ).resolves.toBe(true);
    expect(setHandler).toHaveBeenCalledTimes(1);
    expect(rootHandler).not.toHaveBeenCalled();
    expect(resetHandler).not.toHaveBeenCalled();
    const setInvocation: IPluginCommandInvocation = setHandler.mock.calls[0][0];
    expect(setInvocation.options).toEqual({ v: true });
    expect(setInvocation.subcommands).toEqual({
      cmd: 'set',
      path: ['lang', 'set'],
      args: ['zh_CN']
    });

    const resetSend = vi.fn();
    await expect(
      service.execute('settings', 'lang reset', resetSend)
    ).resolves.toBe(true);
    expect(resetHandler).toHaveBeenCalledTimes(1);
    const resetInvocation: IPluginCommandInvocation =
      resetHandler.mock.calls[0][0];
    expect(resetInvocation.subcommands).toEqual({
      cmd: 'reset',
      path: ['lang', 'reset'],
      args: []
    });

    const groupSend = vi.fn();
    await expect(
      service.execute('settings', 'lang unknown', groupSend)
    ).resolves.toBe(true);
    expect(rootHandler).toHaveBeenCalledTimes(1);
    const groupInvocation: IPluginCommandInvocation =
      rootHandler.mock.calls[0][0];
    expect(groupInvocation.subcommands).toEqual({
      cmd: 'lang',
      path: ['lang'],
      args: ['unknown']
    });

    await expect(service.execute('settings', null, vi.fn())).resolves.toBe(
      true
    );
    expect(rootHandler).toHaveBeenCalledTimes(2);
  });

  it('uses a group handler as fallback for unmatched children', async (): Promise<void> => {
    const rootHandler = vi.fn();
    const groupHandler = vi.fn();
    const childHandler = vi.fn();
    const command = service.register('alpha', 'settings');
    command.execute(rootHandler);
    command.commandGroup('lang', 'Language settings', group => {
      group.execute(groupHandler);
      group.subCommand('set', 'Set language', childHandler);
    });

    await expect(
      service.execute('settings', 'lang set', vi.fn())
    ).resolves.toBe(true);
    expect(childHandler).toHaveBeenCalledTimes(1);
    expect(groupHandler).not.toHaveBeenCalled();
    expect(rootHandler).not.toHaveBeenCalled();

    await expect(
      service.execute('settings', 'lang other', vi.fn())
    ).resolves.toBe(true);
    expect(groupHandler).toHaveBeenCalledTimes(1);
    const groupInvocation: IPluginCommandInvocation =
      groupHandler.mock.calls[0][0];
    expect(groupInvocation.subcommands).toEqual({
      cmd: 'lang',
      path: ['lang'],
      args: ['other']
    });

    await expect(service.execute('settings', 'other', vi.fn())).resolves.toBe(
      true
    );
    expect(rootHandler).toHaveBeenCalledTimes(1);
  });

  it('shows nested subcommand help and indented full help', async (): Promise<void> => {
    const rootHandler = vi.fn();
    const setHandler = vi.fn();
    const command = service.register('alpha', 'settings');
    command.description('Settings command');
    command.option('-v, --verbose', 'Verbose', false);
    command.execute(rootHandler);
    command.commandGroup('lang', 'Language settings', group => {
      group.subCommand('set', 'Set language', setHandler);
      group.subCommand('list', 'List languages');
    });

    const fullSend = vi.fn();
    await expect(service.execute('settings', '-h', fullSend)).resolves.toBe(
      true
    );
    const fullLines: string[] = [
      'settings - Settings command',
      'Usage: $settings [options] [subcommand]',
      'Options:',
      '  -h, --help - Show help',
      '  -v, --verbose - Verbose (default: false)',
      'Subcommands:',
      '  lang - Language settings',
      '    set - Set language',
      '    list - List languages'
    ];
    expect(fullSend).toHaveBeenCalledTimes(fullLines.length);
    fullLines.forEach((line: string, index: number): void => {
      expect(fullSend).toHaveBeenNthCalledWith(index + 1, line);
    });

    const langSend = vi.fn();
    await expect(
      service.execute('settings', 'lang -h', langSend)
    ).resolves.toBe(true);
    const langLines: string[] = [
      'settings lang - Language settings',
      'Usage: $settings lang [options] [subcommand]',
      'Options:',
      '  -h, --help - Show help',
      '  -v, --verbose - Verbose (default: false)',
      'Subcommands:',
      '  set - Set language',
      '  list - List languages'
    ];
    expect(langSend).toHaveBeenCalledTimes(langLines.length);
    langLines.forEach((line: string, index: number): void => {
      expect(langSend).toHaveBeenNthCalledWith(index + 1, line);
    });

    const setSend = vi.fn();
    await expect(
      service.execute('settings', 'lang set -h', setSend)
    ).resolves.toBe(true);
    expect(rootHandler).not.toHaveBeenCalled();
    expect(setHandler).not.toHaveBeenCalled();
    const setLines: string[] = [
      'settings lang set - Set language',
      'Usage: $settings lang set [args]',
      'Options:',
      '  -h, --help - Show help',
      '  -v, --verbose - Verbose (default: false)'
    ];
    expect(setSend).toHaveBeenCalledTimes(setLines.length);
    setLines.forEach((line: string, index: number): void => {
      expect(setSend).toHaveBeenNthCalledWith(index + 1, line);
    });

    const bare = service.register('alpha', 'bare');
    bare.commandGroup('lang', 'Language settings', group => {
      group.subCommand('set', 'Set language');
    });
    const bareSend = vi.fn();
    await expect(service.execute('bare', 'lang', bareSend)).resolves.toBe(true);
    expect(bareSend).toHaveBeenNthCalledWith(
      1,
      'bare lang - Language settings'
    );
    expect(bareSend).toHaveBeenNthCalledWith(
      2,
      'Usage: $bare lang [options] [subcommand]'
    );
  });

  it('supports callback-style command groups with recursive callbacks', async (): Promise<void> => {
    const listHandler = vi.fn();
    const setHandler = vi.fn();
    const resetHandler = vi.fn();
    service
      .register('alpha', 'settings')
      .commandGroup('lang', 'Language settings', group => {
        group.subCommand('list', 'List available languages', listHandler);
        group.subCommand('set', 'Set language', setHandler);
        group.commandGroup('reset', 'Reset language', nested => {
          nested.subCommand('all', 'Reset all', resetHandler);
        });
      });

    await expect(
      service.execute('settings', 'lang list', vi.fn())
    ).resolves.toBe(true);
    expect(listHandler).toHaveBeenCalledTimes(1);

    await expect(
      service.execute('settings', 'lang set zh_CN', vi.fn())
    ).resolves.toBe(true);
    expect(setHandler).toHaveBeenCalledTimes(1);
    const setInvocation: IPluginCommandInvocation = setHandler.mock.calls[0][0];
    expect(setInvocation.subcommands).toEqual({
      cmd: 'set',
      path: ['lang', 'set'],
      args: ['zh_CN']
    });

    await expect(
      service.execute('settings', 'lang reset all', vi.fn())
    ).resolves.toBe(true);
    expect(resetHandler).toHaveBeenCalledTimes(1);
    const resetInvocation: IPluginCommandInvocation =
      resetHandler.mock.calls[0][0];
    expect(resetInvocation.subcommands).toEqual({
      cmd: 'all',
      path: ['lang', 'reset', 'all'],
      args: []
    });

    const helpSend = vi.fn();
    await expect(
      service.execute('settings', 'lang -h', helpSend)
    ).resolves.toBe(true);
    const helpLines: string[] = [
      'settings lang - Language settings',
      'Usage: $settings lang [options] [subcommand]',
      'Options:',
      '  -h, --help - Show help',
      'Subcommands:',
      '  list - List available languages',
      '  set - Set language',
      '  reset - Reset language',
      '    all - Reset all'
    ];
    expect(helpSend).toHaveBeenCalledTimes(helpLines.length);
    helpLines.forEach((line: string, index: number): void => {
      expect(helpSend).toHaveBeenNthCalledWith(index + 1, line);
    });
  });

  it('rejects non-function command group callbacks', (): void => {
    const command = service.register('alpha', 'settings');
    expect((): void => {
      command.commandGroup(
        'lang',
        'Language settings',
        'nope' as unknown as () => void
      );
    }).toThrow('Command group callback must be a function.');
    command.commandGroup('nested', 'Nested group', nestedGroup => {
      expect((): void => {
        nestedGroup.commandGroup(
          'deep',
          'Deep group',
          'nope' as unknown as () => void
        );
      }).toThrow('Command group callback must be a function.');
    });
  });
});
