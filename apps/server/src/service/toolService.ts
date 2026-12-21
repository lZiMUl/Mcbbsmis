import type { IPluginTool } from '../interfaces/IPluginTool';
import type { IPluginToolInfo } from '../interfaces/IPluginToolInfo';
import type { IPluginToolRegistry } from '../interfaces/IPluginToolRegistry';
import type { IRegisteredTool } from '../interfaces/IRegisteredTool';

function validateTool(tool: IPluginTool): void {
  if (typeof tool.name !== 'string' || tool.name.trim().length === 0) {
    throw new Error('Plugin tool name must be a non-empty string.');
  }
  if (typeof tool.execute !== 'function') {
    throw new Error(
      `Plugin tool "${tool.name}" must define an execute function.`
    );
  }
  if (tool.description !== void 0 && typeof tool.description !== 'string') {
    throw new Error(`Plugin tool "${tool.name}" description must be a string.`);
  }
}

class ToolService {
  private readonly tools: Map<string, IRegisteredTool> = new Map();

  public register(owner: string, tool: IPluginTool): void {
    const normalizedOwner: string = owner.trim();
    if (normalizedOwner.length === 0) {
      throw new Error('Plugin tool owner must be a non-empty string.');
    }
    validateTool(tool);

    const name: string = tool.name.trim();
    if (this.tools.has(name)) {
      throw new Error(`Tool "${name}" is already registered.`);
    }

    this.tools.set(name, {
      owner: normalizedOwner,
      tool: {
        ...tool,
        name,
        description: tool.description ?? ''
      }
    });
  }

  public unregister(owner: string, name: string): boolean {
    const normalizedName: string = name.trim();
    const existing: IRegisteredTool | undefined =
      this.tools.get(normalizedName);
    if (!existing || existing.owner !== owner) {
      return false;
    }
    this.tools.delete(normalizedName);
    return true;
  }

  public unregisterOwner(owner: string): number {
    let removed: number = 0;
    for (const [name, entry] of this.tools) {
      if (entry.owner === owner) {
        this.tools.delete(name);
        removed += 1;
      }
    }
    return removed;
  }

  public has(name: string): boolean {
    return this.tools.has(name.trim());
  }

  public list(): IPluginToolInfo[] {
    return Array.from(this.tools.values())
      .map((entry: IRegisteredTool): IPluginToolInfo => ({
        name: entry.tool.name,
        description: entry.tool.description ?? '',
        plugin: entry.owner
      }))
      .sort((left: IPluginToolInfo, right: IPluginToolInfo): number =>
        left.name.localeCompare(right.name)
      );
  }

  public async execute(name: string, input: unknown): Promise<unknown> {
    const normalizedName: string = name.trim();
    const entry: IRegisteredTool | undefined = this.tools.get(normalizedName);
    if (!entry) {
      throw new Error(`Unknown tool: ${normalizedName}`);
    }
    return Promise.resolve(entry.tool.execute(input));
  }

  public clear(): void {
    this.tools.clear();
  }

  public createScopedRegistry(owner: string): IPluginToolRegistry {
    const normalizedOwner: string = owner.trim();
    return {
      register: (tool: IPluginTool): void => {
        this.register(normalizedOwner, tool);
      },
      unregister: (name: string): boolean =>
        this.unregister(normalizedOwner, name),
      has: (name: string): boolean => this.has(name),
      list: (): IPluginToolInfo[] =>
        this.list().filter(
          (info: IPluginToolInfo): boolean => info.plugin === normalizedOwner
        ),
      execute: (name: string, input: unknown): Promise<unknown> =>
        this.execute(name, input)
    };
  }
}

export default ToolService;
