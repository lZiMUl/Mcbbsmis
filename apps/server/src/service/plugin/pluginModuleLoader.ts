import { createJiti } from 'jiti';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import type {
  LoadFnOutput,
  LoadHookSync,
  ResolveFnOutput,
  ResolveHookSync
} from 'node:module';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { IPluginDescriptor } from '../../interfaces/IPluginDescriptor';
import type { IPluginModule } from '../../interfaces/IPluginModule';
import type { IPluginTool } from '../../interfaces/IPluginTool';
import type { TPluginHook } from '../../types/TPluginHook';
import type { TPluginToolExecutor } from '../../types/TPluginToolExecutor';
import { getErrorMessage } from './pluginError';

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
    resolve(pluginRootPath, 'manifest.json')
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

function isTypeScriptRequireError(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    (error as NodeJS.ErrnoException).code ===
      'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX'
  );
}

function isEsmEntryPath(entryPath: string): boolean {
  if (entryPath.endsWith('.mjs')) {
    return true;
  }
  if (!entryPath.endsWith('.js')) {
    return false;
  }
  let directoryPath: string = resolve(entryPath, '..');
  while (true) {
    const manifestPath: string = resolve(directoryPath, 'package.json');
    if (existsSync(manifestPath)) {
      try {
        const parsed: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'));
        if (isRecord(parsed) && parsed.type === 'module') {
          return true;
        }
      } catch {
        return false;
      }
      return false;
    }
    const parentPath: string = resolve(directoryPath, '..');
    if (parentPath === directoryPath) {
      return false;
    }
    directoryPath = parentPath;
  }
}

async function loadTypeScriptModule(entryPath: string): Promise<unknown> {
  const jiti: ReturnType<typeof createJiti> = createJiti(
    pathToFileURL(entryPath).href,
    {
      moduleCache: false,
      fsCache: false
    }
  );
  return await jiti.import(entryPath);
}

function isPluginFileUrl(rootUrl: string, candidateUrl: string): boolean {
  return candidateUrl.startsWith('file:') && candidateUrl.startsWith(rootUrl);
}

function isReloadUrl(url: string): boolean {
  return url.includes('pluginReload=');
}

function createSubmoduleReloadHooks(
  pluginRootUrl: string,
  nonce: string
): ReturnType<typeof registerHooks> {
  const resolveHook: ResolveHookSync = (
    specifier: string,
    context: { parentURL: string | undefined },
    nextResolve: (
      specifier: string,
      context?: { parentURL?: string | undefined }
    ) => ResolveFnOutput
  ): ResolveFnOutput => {
    const resolved: ResolveFnOutput = nextResolve(specifier, context);
    if (
      !isPluginFileUrl(pluginRootUrl, resolved.url) ||
      resolved.url.includes('pluginReload=')
    ) {
      return resolved;
    }
    const resolvedUrl: URL = new URL(resolved.url);
    resolvedUrl.searchParams.set('pluginReload', nonce);
    return { ...resolved, url: resolvedUrl.href };
  };
  const loadHook: LoadHookSync = (
    url: string,
    context: { format: string | null | undefined },
    nextLoad: (
      url: string,
      context?: { format?: string | null | undefined }
    ) => LoadFnOutput
  ): LoadFnOutput => {
    if (!isReloadUrl(url) || !isPluginFileUrl(pluginRootUrl, url)) {
      return nextLoad(url, context);
    }
    const cleanUrl: string = url.slice(0, url.indexOf('?'));
    return nextLoad(cleanUrl, context);
  };
  return registerHooks({ resolve: resolveHook, load: loadHook });
}

async function importEsmEntryWithReload(
  descriptor: IPluginDescriptor,
  reloadNonce: string
): Promise<unknown> {
  const pluginRootUrl: string = pathToFileURL(descriptor.rootPath).href.replace(
    /\/$/u,
    ''
  );
  const hooks: ReturnType<typeof registerHooks> = createSubmoduleReloadHooks(
    pluginRootUrl,
    reloadNonce
  );
  try {
    const jiti: ReturnType<typeof createJiti> = createJiti(
      pathToFileURL(descriptor.entryPath).href,
      {
        moduleCache: false,
        fsCache: false
      }
    );
    return await jiti.import(descriptor.entryPath);
  } finally {
    hooks.deregister();
  }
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

function resolvePluginClass(loaded: unknown): unknown {
  if (isRecord(loaded)) {
    if ('Plugin' in loaded) {
      return loaded.Plugin;
    }
    if ('default' in loaded) {
      const defaultExport: unknown = loaded.default;
      if (isRecord(defaultExport) && 'Plugin' in defaultExport) {
        return defaultExport.Plugin;
      }
      return defaultExport;
    }
  }
  return loaded;
}

function readBoundHook(
  instance: Record<string, unknown>,
  pluginName: string,
  hookName: string
): TPluginHook | undefined {
  const hook: TPluginHook | undefined = readHook(
    instance,
    pluginName,
    hookName
  );
  if (!hook) {
    return void 0;
  }
  return hook.bind(instance) as TPluginHook;
}

export function normalizePluginModule(
  loaded: unknown,
  pluginName: string
): IPluginModule {
  const pluginClass: unknown = resolvePluginClass(loaded);

  if (typeof pluginClass !== 'function') {
    throw new Error(`Plugin "${pluginName}" must export a Plugin class.`);
  }

  let instance: unknown;
  try {
    instance = new (pluginClass as unknown as new () => unknown)();
  } catch (error: unknown) {
    throw new Error(
      `Plugin "${pluginName}" failed to instantiate Plugin class: ${getErrorMessage(error)}`,
      { cause: error }
    );
  }

  if (!isRecord(instance)) {
    throw new Error(
      `Plugin "${pluginName}" Plugin instance must be an object.`
    );
  }

  const pluginModule: IPluginModule = {};
  const onLoad: TPluginHook | undefined = readBoundHook(
    instance,
    pluginName,
    'onLoad'
  );
  const onEnable: TPluginHook | undefined = readBoundHook(
    instance,
    pluginName,
    'onEnable'
  );
  const onDisable: TPluginHook | undefined = readBoundHook(
    instance,
    pluginName,
    'onDisable'
  );
  const onUnload: TPluginHook | undefined = readBoundHook(
    instance,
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

  if (instance.tools !== void 0) {
    if (!Array.isArray(instance.tools)) {
      throw new Error(`Plugin "${pluginName}" tools must be an array.`);
    }
    const toolValues: unknown[] = instance.tools;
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
    throw new Error(
      `Plugin "${descriptor.name}" entry file not found: ${descriptor.entryPath}`
    );
  }

  clearRequireCache(descriptor.rootPath);
  esmReloadCounter += 1;
  const reloadNonce: string = `${Date.now()}-${esmReloadCounter}`;
  let loaded: unknown;
  if (isEsmEntryPath(descriptor.entryPath)) {
    loaded = await importEsmEntryWithReload(descriptor, reloadNonce);
  } else {
    try {
      const pluginRequire: ReturnType<typeof createRequire> = createRequire(
        resolve(descriptor.rootPath, 'manifest.json')
      );
      const resolvedEntryPath: string = pluginRequire.resolve(
        descriptor.entryPath
      );
      clearRequireCache(descriptor.rootPath);
      Reflect.deleteProperty(pluginRequire.cache, resolvedEntryPath);
      loaded = pluginRequire(resolvedEntryPath);
    } catch (error: unknown) {
      if (!isEsmRequireError(error)) {
        if (!isTypeScriptRequireError(error)) {
          throw error;
        }
        loaded = await loadTypeScriptModule(descriptor.entryPath);
      } else {
        loaded = await importEsmEntryWithReload(descriptor, reloadNonce);
      }
    }
  }

  return normalizePluginModule(loaded, descriptor.name);
}
