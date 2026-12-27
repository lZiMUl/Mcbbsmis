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
    expect(command.subcommand('World', 'World subcommand')).toBe(command);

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
      command.subcommand('world', 'Duplicate');
    }).toThrow();
    expect((): void => {
      command.subcommand('', 'Empty');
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
      .option('--only', 'Only long', false)
      .subcommand('world', 'World');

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
      args: ['--version', '-v']
    });
    expect(command.opts('world -- --version -v')).toMatchObject({
      v: false
    });

    expect(command.subcmds('world -a foo -v')).toEqual({
      cmd: 'world',
      args: ['foo']
    });
    expect(command.subcmds('unknown foo')).toEqual({
      cmd: null,
      args: ['unknown', 'foo']
    });
    expect(command.subcmds('')).toEqual({ cmd: null, args: [] });
    expect(command.subcmds('-z')).toEqual({ cmd: null, args: ['-z'] });

    const plain = service.register('alpha', 'plain');
    expect(plain.subcmds('world foo')).toEqual({
      cmd: null,
      args: ['world', 'foo']
    });
    expect(plain.subcmds(null)).toEqual({ cmd: null, args: [] });
  });

  it('executes handlers with parsed invocation and message sender', async (): Promise<void> => {
    let received: IPluginCommandInvocation | undefined;
    service
      .register('alpha', 'hello')
      .description('Demo')
      .version([1, 0, 0])
      .option('-v, --version', 'Show version', false)
      .subcommand('world', 'World')
      .execute((invocation: IPluginCommandInvocation): void => {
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
    expect(received?.subcommands).toEqual({ cmd: 'world', args: ['foo'] });
    expect(received?.sendMessage).toBe(sendMessage);
    expect(sendMessage).toHaveBeenCalledWith('inside');
  });

  it('sends help lines for -h, --help, and missing handlers', async (): Promise<void> => {
    const handler = vi.fn();
    service
      .register('alpha', 'hello')
      .description('Demo')
      .version([1, 0, 0])
      .option('-v, --version', 'Show version', false)
      .subcommand('world', 'World')
      .execute(handler);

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
});
