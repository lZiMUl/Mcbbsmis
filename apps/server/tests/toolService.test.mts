import { beforeEach, describe, expect, it } from 'vitest';

import type { IPluginToolRegistry } from '../src/interfaces/IPluginToolRegistry';
import ToolService from '../src/service/toolService';

describe('ToolService', (): void => {
  let toolService: ToolService;
  let registry: IPluginToolRegistry;

  beforeEach((): void => {
    toolService = new ToolService();
    registry = toolService.createScopedRegistry('alpha');
  });

  it('registers, lists, and executes scoped tools', async (): Promise<void> => {
    registry.register({
      name: 'alpha.echo',
      description: 'Echo input',
      execute: (input: unknown): string => `echo:${String(input)}`
    });

    expect(registry.has('alpha.echo')).toBe(true);
    expect(registry.list()).toEqual([
      {
        name: 'alpha.echo',
        description: 'Echo input',
        plugin: 'alpha'
      }
    ]);
    await expect(registry.execute('alpha.echo', 'value')).resolves.toBe(
      'echo:value'
    );
  });

  it('prevents duplicates and removes only the owning plugin tools', async (): Promise<void> => {
    const otherRegistry: IPluginToolRegistry =
      toolService.createScopedRegistry('beta');
    registry.register({
      name: 'shared.tool',
      execute: (): string => 'alpha'
    });

    expect((): void => {
      otherRegistry.register({
        name: 'shared.tool',
        execute: (): string => 'beta'
      });
    }).toThrow('already registered');
    expect(otherRegistry.list()).toEqual([]);
    expect(otherRegistry.unregister('shared.tool')).toBe(false);
    expect(toolService.unregisterOwner('beta')).toBe(0);

    expect(otherRegistry.has('shared.tool')).toBe(true);
    expect(toolService.unregisterOwner('alpha')).toBe(1);
    expect(registry.has('shared.tool')).toBe(false);
    await expect(registry.execute('shared.tool', void 0)).rejects.toThrow(
      'Unknown tool: shared.tool'
    );
  });
});
