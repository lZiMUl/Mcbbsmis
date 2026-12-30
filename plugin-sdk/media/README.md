# Mcbbsmis Plugin SDK

Shared plugin contracts for Mcbbsmis plugins (`@lzimul/mcbbsmis-plugin-sdk`).

## Installation

```bash
npm install @lzimul/mcbbsmis-plugin-sdk
```

## Usage

`Plugin` is a runtime base class and `IPlugin` is the plugin contract interface:

```ts
import { Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type { IPlugin, IPluginContext } from '@lzimul/mcbbsmis-plugin-sdk';

export default class MyPlugin extends Plugin implements IPlugin {
  public onLoad(context: IPluginContext): void {
    context.system.logger.info(`[${context.info.name}] loaded`);
  }
}
```

## Manifest

Each plugin directory contains a `manifest.json`:

```json
{
  "id": "my-plugin",
  "name": "my-plugin",
  "description": "Example plugin",
  "version": [1, 0, 0],
  "entry": "index.ts"
}
```

`id` and `name` are required non-empty strings that must each be unique among installed plugins (compared case-insensitively); a later plugin that repeats an `id` or a `name` is rejected with a discovery error. `id` only detects duplicate plugins and may contain letters, digits, `.`, `_` and `-`. `name` is the display name and the host-side identity: it keys plugin records, `disable`/`enable`, the `plugins.json` disabled list, ownership of tools, commands and interceptors, the `[plugin:<name>]` log prefix and the default `Config` file name (`~/.config/mcbbsmis/plugins/<name>.json`). `description` is a string, and `version` is a non-empty array of numbers. The entry module defaults to `index.ts` and can be overridden with `entry`; it must stay inside the plugin directory.

## Plugin context

Lifecycle hooks receive an `IPluginContext` exposing `info` (`id`, `name`, `version`, `description`), `path` (`root`), `system` (`logger`, `config`), `tools`, `intercept` and `message` (`danmaku`, `chat`). The command registry is not exposed on `context`; commands are registered with `register(context)`.

## Commands

Plugin commands are declared with the `Command` builder and registered against the plugin context; the command registry itself is not exposed:

```ts
import { Command, Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type {
  IPlugin,
  IPluginCommandGroup,
  IPluginCommandInvocation,
  IPluginContext
} from '@lzimul/mcbbsmis-plugin-sdk';

export default class MyPlugin extends Plugin implements IPlugin {
  private command: Command | null = null;

  public onLoad(context: IPluginContext): void {
    context.system.logger.info(`[${context.info.name}] loaded`);
  }

  public onEnable(context: IPluginContext): void {
    const cmd: Command = new Command('hello');
    cmd
      .description('Hello test command')
      .version([1, 0, 0])
      .option('-v, --version', 'Show command version', false)
      .option('-n, --name', 'Name to greet', '');
    const version: string = cmd.getVersion();
    cmd.commandGroup(
      'world',
      'Say hello to the world',
      (group: IPluginCommandGroup) => {
        group.execute((invocation: IPluginCommandInvocation): void => {
          const args: string = invocation.subcommands.args.join(' ');
          invocation.sendMessage(
            args === '' ? 'hello world' : `hello world ${args}`
          );
        });
      }
    );
    cmd.execute((invocation: IPluginCommandInvocation): void => {
      if (invocation.options.v === true) {
        invocation.sendMessage(`hello command version ${version}`);
        return;
      }
      const name: string =
        typeof invocation.options.n === 'string' ? invocation.options.n : '';
      invocation.sendMessage(name === '' ? 'hello' : `hello ${name}`);
    });
    cmd.commandGroup(
      'lang',
      'Language settings',
      (group: IPluginCommandGroup) => {
        group.subCommand(
          'set',
          'Set the language',
          (invocation: IPluginCommandInvocation): void => {
            const args: string = invocation.subcommands.args.join(' ');
            invocation.sendMessage(
              args === '' ? 'language unchanged' : `language set to ${args}`
            );
          }
        );
        group.subCommand(
          'list',
          'List available languages',
          (invocation: IPluginCommandInvocation): void => {
            invocation.sendMessage('available languages: en_US, zh_CN');
          }
        );
      }
    );
    cmd.register(context);
    this.command = cmd;
  }

  public onDisable(context: IPluginContext): void {
    this.command?.unregister(context);
    this.command = null;
    context.system.logger.info(`[${context.info.name}] disabled`);
  }

  public onUnload(context: IPluginContext): void {
    context.system.logger.info(`[${context.info.name}] unloaded`);
  }
}
```

Subcommands are declared only inside `commandGroup(name, description, (group) => { ... })` callbacks via `group.subCommand(name, description, handler?)`; the optional third argument binds a dedicated handler for that subcommand, and when it is omitted the handler falls back to the nearest ancestor group handler (`group.execute(handler)`) and then the root `execute` handler, which receives the invocation with `invocation.subcommands` as before. For multi-level subcommands, nest `group.commandGroup(name, description, (nested) => { ... })`; the `lang` command group in the example above shows `group.subCommand` with typed handlers for `set` and `list`. `invocation.subcommands` exposes `cmd`, `path` and `args`, and `$name <subcommand> -h` shows subcommand help.

Reserved command names — `help`, `send`, `config`, `keyword`, `plugin` and aliases `h`, `s`, `c`, `k`, `p` — are rejected when registering. The thrown error identifies the plugin and reserved name; the loader marks only that plugin as failed without stopping the server.

## Exports

The package exports the `Plugin` runtime base class, the `IPlugin` interface, the `Command` and `CommandGroup` classes, and every public plugin-facing interface, type alias and enum (`IPluginContext`, `IPluginTool`, `ISendDanmaku`, `ELanguage`, and so on). The raw command registry is internal to the SDK/server and is not exported from the package root.

See [plugin authoring guide](https://github.com/lZiMUl/Mcbbsmis/blob/main/apps/plugin-sdk/example/README.md) for the full plugin authoring guide and [core README](https://github.com/lZiMUl/Mcbbsmis/blob/main/apps/core/README.md) for how plugins are loaded.

## Workspace scripts

- `npm run build --workspace @lzimul/mcbbsmis-plugin-sdk`: compile to `build/` and emit declarations to `lib/`.
- `npm run test --workspace @lzimul/mcbbsmis-plugin-sdk`: run Vitest tests.
- `npm run typecheck --workspace @lzimul/mcbbsmis-plugin-sdk`: run the TypeScript type checker.
- `npm run lint --workspace @lzimul/mcbbsmis-plugin-sdk`: run ESLint.
- `npm run typedoc --workspace @lzimul/mcbbsmis-plugin-sdk`: generate TypeDoc documentation.
