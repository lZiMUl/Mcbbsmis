import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: vi.fn((key: string): string => `translated:${key}`)
    }
  }
}));

import type { IChatCommandContext } from '../src/interfaces/IChatCommandContext';
import { handleHelpCommand } from '../src/service/minecraft/helpCommandHandler';
import PluginCommandService from '../src/service/pluginCommandService';

describe('handleHelpCommand', (): void => {
  it('sends every command usage line in order', (): void => {
    const context: IChatCommandContext = {
      resourcePack: false,
      sendMessage: vi.fn()
    };

    handleHelpCommand(context);

    expect(context.sendMessage).toHaveBeenNthCalledWith(
      1,
      '§9Helper §atranslated:#57'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      2,
      '§9Helper §atranslated:#58'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      3,
      '§9Helper §atranslated:#43'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      4,
      '§9Helper §atranslated:#59'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      5,
      '§9Helper §atranslated:#35'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      6,
      '§9Helper §atranslated:#76'
    );
  });

  it('appends registered plugin command lines after built-ins', (): void => {
    const commandService: PluginCommandService = new PluginCommandService();
    commandService
      .register('demo-plugin', 'hello')
      .description('Demo')
      .version([1, 2, 3]);
    commandService.register('demo-plugin', 'quiet');
    const context: IChatCommandContext = {
      resourcePack: false,
      sendMessage: vi.fn()
    };

    handleHelpCommand(context, commandService);

    expect(context.sendMessage).toHaveBeenNthCalledWith(
      7,
      '§r§9Helper §a$hello - (demo-plugin@1.2.3) [Demo]'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      8,
      '§r§9Helper §a$quiet - (demo-plugin@) []'
    );
  });

  it('resolves plugin command metadata from definitions with manifest fallback', (): void => {
    const commandService: PluginCommandService = new PluginCommandService();
    const registry = commandService.createScopedRegistry('manifest-plugin', {
      description: 'Manifest Demo',
      version: [2, 1, 0]
    });
    registry.register('fallback');
    registry.register('defined').description('Own Demo').version([3, 0]);
    registry.register('partial').description('Own only');
    const context: IChatCommandContext = {
      resourcePack: false,
      sendMessage: vi.fn()
    };

    handleHelpCommand(context, commandService);

    expect(context.sendMessage).toHaveBeenNthCalledWith(
      7,
      '§r§9Helper §a$defined - (manifest-plugin@3.0) [Own Demo]'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      8,
      '§r§9Helper §a$fallback - (manifest-plugin@2.1.0) [Manifest Demo]'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      9,
      '§r§9Helper §a$partial - (manifest-plugin@2.1.0) [Own only]'
    );
  });
});
