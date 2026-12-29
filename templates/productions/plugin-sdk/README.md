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
    context.logger.info(`[${context.name}] loaded`);
  }
}
```

## Commands

Plugin commands are declared with the `Command` builder and registered against the plugin context:

```ts
import { Command, Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type {
  IPlugin,
  IPluginCommandInvocation,
  IPluginContext
} from '@lzimul/mcbbsmis-plugin-sdk';

export default class MyPlugin extends Plugin implements IPlugin {
  private command: Command | null = null;

  public onEnable(context: IPluginContext): void {
    const cmd: Command = new Command('hello');
    cmd
      .description('Hello test command')
      .version([1, 0, 0])
      .option('-n, --name', 'Name to greet', '');
    cmd.commandGroup('world', 'Say hello to the world', group => {
      group.execute((invocation: IPluginCommandInvocation): void => {
        invocation.sendMessage('hello world');
      });
    });
    cmd.execute((invocation: IPluginCommandInvocation): void => {
      invocation.sendMessage('hello');
    });
    cmd.register(context);
    this.command = cmd;
  }

  public onDisable(context: IPluginContext): void {
    this.command?.unregister(context);
    this.command = null;
  }
}
```

Subcommands are declared only inside `commandGroup(name, description, (group) => { ... })` callbacks via `group.subCommand(name, description, handler?)`; the optional third argument binds a dedicated handler for that subcommand, and when it is omitted the handler falls back to the nearest ancestor group handler (`group.execute(handler)`) and then the root `execute` handler, which receives the invocation with `invocation.subcommands` as before. For multi-level subcommands, nest `group.commandGroup(name, description, (nested) => { ... })`, for example `cmd.commandGroup('lang', 'Language settings', (group) => { group.subCommand('set', 'Set language', handler); group.subCommand('list', 'List languages', handler); })`; `invocation.subcommands` exposes `cmd`, `path` and `args`, and `$name <subcommand> -h` shows subcommand help.

Reserved command names — `help`, `send`, `config`, `keyword`, `plugin` and aliases `h`, `s`, `c`, `k`, `p` — are rejected when registering. The thrown error identifies the plugin and reserved name; the loader marks only that plugin as failed without stopping the server.

## Exports

The package exports the `Plugin` runtime base class, the `IPlugin` interface, `Command`, and every public plugin-facing interface, type alias and enum (`IPluginContext`, `IPluginTool`, `ISendDanmaku`, `ELanguage`, and so on). The raw command registry is internal to the SDK/server and is not exported from the package root.

See [plugin authoring guide](https://github.com/lZiMUl/Mcbbsmis/blob/main/apps/plugin-sdk/example/README.md) for the full plugin authoring guide and [core README](https://github.com/lZiMUl/Mcbbsmis/blob/main/apps/core/README.md) for how plugins are loaded.

## Workspace scripts

- `npm run build --workspace @lzimul/mcbbsmis-plugin-sdk`: compile to `build/` and emit declarations to `lib/`.
- `npm run test --workspace @lzimul/mcbbsmis-plugin-sdk`: run Vitest tests.
- `npm run typecheck --workspace @lzimul/mcbbsmis-plugin-sdk`: run the TypeScript type checker.
- `npm run lint --workspace @lzimul/mcbbsmis-plugin-sdk`: run ESLint.
- `npm run typedoc --workspace @lzimul/mcbbsmis-plugin-sdk`: generate TypeDoc documentation.
