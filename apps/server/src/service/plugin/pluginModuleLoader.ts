import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { IPluginDescriptor } from '../../interfaces/IPluginDescriptor';
import type { IPluginModule } from '../../interfaces/IPluginModule';
import type { IPluginTool } from '../../interfaces/IPluginTool';
import type { TPluginHook } from '../../types/TPluginHook';
import type { TPluginToolExecutor } from '../../types/TPluginToolExecutor';

let esmReloadCounter: number = 0;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInsideRoot(rootPath: string, filePath: string): boolean {
  const relativePath: string = relative(rootPath, filePath);
  return (
    relativePath.length > 0 &&
    relativePath !== '..' &&
    !relativePath.startsWith(`..${sep}`) &&
    !isAbsolute(relativePath)
  );
}

function clearRequireCache(pluginRootPath: string): void {
  const pluginRequire: ReturnType<typeof createRequire> = createRequire(
    resolve(pluginRootPath, 'package.json')
  );
  for (const cacheKey of Object.keys(pluginRequire.cache)) {
    if (isInsideRoot(pluginRootPath, cacheKey)) {
      Reflect.deleteProperty(pluginRequire.cache, cacheKey);
    }
  }
}

function isEsmRequireError(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    ((error as NodeJS.ErrnoException).code === 'ERR_REQUIRE_ESM' ||
      (error as NodeJS.ErrnoException).code === 'ERR_REQUIRE_ASYNC_MODULE')
  );
}

function readHook(
  moduleValue: Record<string, unknown>,
  pluginName: string,
  hookName: string
): TPluginHook | undefined {
  const hookValue: unknown = moduleValue[hookName];
  if (hookValue === void 0) {
    return void 0;
  }
  if (typeof hookValue !== 'function') {
    throw new Error(
      `Plugin "${pluginName}" hook "${hookName}" must be a function.`
    );
  }
  return hookValue as unknown as TPluginHook;
}

function readTool(
  toolValue: unknown,
  pluginName: string,
  index: number
): IPluginTool {
  if (!isRecord(toolValue)) {
    throw new Error(
      `Plugin "${pluginName}" tool at index ${index} must be an object.`
    );
  }
  const nameValue: unknown = toolValue.name;
  if (typeof nameValue !== 'string' || nameValue.trim().length === 0) {
    throw new Error(
      `Plugin "${pluginName}" tool at index ${index} must define a non-empty name.`
    );
  }
  const executeValue: unknown = toolValue.execute;
  if (typeof executeValue !== 'function') {
    throw new Error(
      `Plugin "${pluginName}" tool "${nameValue}" must define an execute function.`
    );
  }
  if (
    toolValue.description !== void 0 &&
    typeof toolValue.description !== 'string'
  ) {
    throw new Error(
      `Plugin "${pluginName}" tool "${nameValue}" description must be a string.`
    );
  }

  const tool: IPluginTool = {
    name: nameValue.trim(),
    execute: executeValue as unknown as TPluginToolExecutor
  };
  if (typeof toolValue.description === 'string') {
    tool.description = toolValue.description;
  }
  return tool;
}

export function normalizePluginModule(
  loaded: unknown,
  pluginName: string
): IPluginModule {
  let candidate: unknown = loaded;
  if (isRecord(candidate) && 'default' in candidate) {
    candidate = candidate.default;
  }

  if (typeof candidate === 'function') {
    return {
      onLoad: candidate as unknown as TPluginHook
    };
  }

  if (!isRecord(candidate)) {
    throw new Error(
      `Plugin "${pluginName}" must export an object or a function.`
    );
  }

  const pluginModule: IPluginModule = {};
  const onLoad: TPluginHook | undefined = readHook(
    candidate,
    pluginName,
    'onLoad'
  );
  const onEnable: TPluginHook | undefined = readHook(
    candidate,
    pluginName,
    'onEnable'
  );
  const onDisable: TPluginHook | undefined = readHook(
    candidate,
    pluginName,
    'onDisable'
  );
  const onUnload: TPluginHook | undefined = readHook(
    candidate,
    pluginName,
    'onUnload'
  );

  if (onLoad) {
    pluginModule.onLoad = onLoad;
  }
  if (onEnable) {
    pluginModule.onEnable = onEnable;
  }
  if (onDisable) {
    pluginModule.onDisable = onDisable;
  }
  if (onUnload) {
    pluginModule.onUnload = onUnload;
  }

  if (candidate.tools !== void 0) {
    if (!Array.isArray(candidate.tools)) {
      throw new Error(`Plugin "${pluginName}" tools must be an array.`);
    }
    const toolValues: unknown[] = candidate.tools;
    pluginModule.tools = toolValues.map(
      (toolValue: unknown, index: number): IPluginTool =>
        readTool(toolValue, pluginName, index)
    );
  }

  return pluginModule;
}

export async function loadPluginModule(
  descriptor: IPluginDescriptor
): Promise<IPluginModule> {
  if (!existsSync(descriptor.entryPath)) {
    throw new Error(`Plugin entry file not found: ${descriptor.entryPath}`);
  }

  clearRequireCache(descriptor.rootPath);
  let loaded: unknown;
  try {
    const pluginRequire: ReturnType<typeof createRequire> = createRequire(
      resolve(descriptor.rootPath, 'package.json')
    );
    const resolvedEntryPath: string = pluginRequire.resolve(
      descriptor.entryPath
    );
    clearRequireCache(descriptor.rootPath);
    Reflect.deleteProperty(pluginRequire.cache, resolvedEntryPath);
    loaded = pluginRequire(resolvedEntryPath);
  } catch (error: unknown) {
    if (!isEsmRequireError(error)) {
      throw error;
    }
    esmReloadCounter += 1;
    const moduleUrl: string = `${pathToFileURL(descriptor.entryPath).href}?pluginReload=${Date.now()}-${esmReloadCounter}`;
    loaded = await import(moduleUrl);
  }

  return normalizePluginModule(loaded, descriptor.name);
}
