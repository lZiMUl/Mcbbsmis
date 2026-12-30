# Mcbbsmis Plugins

Put each plugin in its own directory under the user plugin directory `~/.local/share/mcbbsmis/plugins` (Windows: `%USERPROFILE%\.local\share\mcbbsmis\plugins`). Nested directories are supported, and `node_modules` directories are ignored. This `apps/plugin-sdk/example` directory is a complete example of such a plugin directory.

Each plugin directory contains a `manifest.json`:

```json
{
  "id": "example-plugin",
  "name": "example-plugin",
  "description": "Example plugin demonstrating tools, send/listen interception and danmaku",
  "version": [1, 0, 0],
  "entry": "index.ts"
}
```

`id` and `name` are required non-empty strings that must each be unique among installed plugins (compared case-insensitively); a later plugin that repeats an `id` or a `name` is rejected with a discovery error. `id` only detects duplicate plugins: it may contain letters, digits, `.`, `_` and `-`. `name` is the display name and the host-side identity: it keys plugin records, `disable`/`enable`, the `plugins.json` disabled list, tool/command/intercept ownership, the `[plugin:<name>]` log prefix and the default `Config` file name. `description` is a string, and `version` is a non-empty array of numbers. The entry module defaults to `index.ts` in the plugin directory; the optional `entry` field can override it, and the entry file must stay inside the plugin directory. If the entry file is absent, loading fails with an error and the plugin is recorded with `ERROR` status without stopping the server.

Plugins are written in TypeScript. Native type stripping handles erasable syntax directly, and plugins that use non-erasable TypeScript syntax such as `enum` are transformed through `jiti`. No build step is required.

The entry module can use ESM or CommonJS syntax. It must export a plugin class (a default export or a named `Plugin` export). Plugins author against the `@lzimul/mcbbsmis-plugin-sdk` SDK, where `Plugin` is a runtime base class and `IPlugin` is the plugin contract interface:

```ts
import { Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type { IPlugin, IPluginContext } from '@lzimul/mcbbsmis-plugin-sdk';

export default class ExamplePlugin extends Plugin implements IPlugin {
  public onLoad(context: IPluginContext): void {
    context.system.logger.info('loaded');
  }

  public onEnable(context: IPluginContext): void {
    context.tools.register({
      name: 'example.ping',
      description: 'Return pong',
      execute: () => 'pong'
    });
  }

  public onDisable(context: IPluginContext): void {}
  public onUnload(context: IPluginContext): void {}
}
```

The loader instantiates the exported class without constructor arguments and invokes the lifecycle hooks with the instance as `this`. TypeScript plugins are loaded directly without a build step: use `export default class MyPlugin extends Plugin implements IPlugin` or a named `Plugin` export of a class extending the `Plugin` base class (or implementing `IPlugin` directly) as shown above. CommonJS plugins remain supported (`exports.Plugin = class ExamplePlugin extends Plugin { ... }`, or a class implementing `IPlugin` directly).

Tools can also be declared as a `tools` array on the plugin instance. Tools are removed automatically when a plugin is disabled, reloaded, or unloaded.

## Plugin capabilities

The plugin context exposes `info` (`id`, `name`, `version`, `description`), `path` (`root`), `system` (`logger`, `config`), `tools`, `intercept` and `message` (`danmaku`, `chat`). The command registry is not exposed on `context`; plugins create commands only with `new Command(name)` and register them with `register(context)`. Registrations made through `intercept` are scoped to the plugin: they are removed automatically when the plugin is disabled, reloaded, or unloaded, and the returned function removes a single registration earlier. Likewise, tools registered through `context.tools` are removed automatically on disable, reload, or unload.

### Declaring commands

Commands are declared with `new Command(name)` and registered with `register(context)`; plugins cannot access the command registry directly (`context.command` does not exist on `IPluginContext`), and commands are removed when the plugin is disabled, reloaded, or unloaded. See `command.ts` in this directory for a complete example:

```ts
import { Command, Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type {
  IPlugin,
  IPluginCommandGroup,
  IPluginCommandInvocation,
  IPluginContext
} from '@lzimul/mcbbsmis-plugin-sdk';

export default class ExamplePlugin extends Plugin implements IPlugin {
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

- `option(flags, description, defaultValue?)` declares options; parsed values are available in `invocation.options`.
- `commandGroup(name, description, callback)` declares a subcommand group; subcommands are declared only inside its callback, whose group exposes `subCommand(name, description, handler?)`, `description(...)`, `execute(...)` and nested `commandGroup(...)` without chaining. Parsed values are available in `invocation.subcommands` as `cmd` (deepest matched subcommand name), `path` (full matched chain such as `['lang', 'set']`) and `args` (remaining positional tokens).
- A subcommand without a handler falls back to its nearest ancestor group handler and then the root `execute` handler; a group-level `execute(handler)` acts as the default for its children.
- `execute(handler)` on the root command sets the command handler, which receives an `IPluginCommandInvocation` with `sendMessage`, `options` and `subcommands`. A matched subcommand handler takes precedence over its ancestor group handlers and the root handler.
- Calling `register(context)` replays the saved configuration onto the plugin command registry bound to that context; `unregister(context)` removes the command only from a context where it was registered.
- `$name <subcommand> -h` (including nested paths such as `$name lang set -h`) shows subcommand-specific help; `$name -h` shows the full command help with nested subcommands indented.

Reserved command names — `help`, `send`, `config`, `keyword`, `plugin` and aliases `h`, `s`, `c`, `k`, `p` — are rejected when registering. The error identifies the plugin and reserved name; the loader records that plugin with `ERROR` status and logs the reason, while the server keeps running and other plugins still load. In `$help`, custom plugin commands are listed after the built-in lines, rendered non-bold as `$name - (plugin@version) [description]`. Built-in lines use `$command <usage> - description` (for example `$help - ...`, `$send <message> - ...`, `$config ... - Config command`, `$keyword ... - Keyword command`, `$plugin ... - Plugin command`), and the aliases line uses `$h=$help, $s=$send, $c=$config, $k=$keyword, $p=$plugin` with localized labels.

### Persistent plugin configuration

Plugins persist their own key-value configuration with the SDK `Config` class. The config store is not exposed on `context` (`context.config` does not exist on `IPluginContext`); `context.system.config` remains the global configuration and blacklist API. Create a `Config`, register it with the context, and read or write JSON-serializable values:

```ts
import { Config, Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type { IPlugin, IPluginContext } from '@lzimul/mcbbsmis-plugin-sdk';

export default class ExamplePlugin extends Plugin implements IPlugin {
  private readonly config: Config = new Config();

  public onEnable(context: IPluginContext): void {
    this.config.register(context);
    const theme: string = this.config.get('theme', 'light');
    this.config.set('theme', 'dark');
    context.system.logger.info(
      `theme=${theme} has=${this.config.has('theme')} all=${JSON.stringify(this.config.all())}`
    );
  }
}
```

- `new Config(init?, config?)` optionally takes a config file name (without `.json`, or with it) and an options object `{ format?: 'json' }`; `json` is the default and currently the only supported format.
- Without `init`, `register(context)` uses the plugin name from `context.info.name`; with `init`, that name is used instead. Files live under `~/.config/mcbbsmis/plugins/` (for example `<name>.json` or `custom.json`).
- `get(key, defaultValue?)` returns the stored value, the default when the key is missing, or `undefined` when no default is provided; `set(key, value)` validates JSON serializability and writes the file immediately; `has(key)`, `delete(key)` and `all()` (a copy of all key-value pairs) complete the API. Methods called before `register(context)` throw.

### Intercepting sends and listens

`context.intercept` registers handlers that can observe, rewrite, or cancel outbound sends and suppress the core default output of inbound listens:

```ts
export default class ExamplePlugin extends Plugin implements IPlugin {
  public onEnable(context: IPluginContext): void {
    context.intercept.send(event => {
      if (event.target === 'message' && event.content.includes('secret')) {
        return { cancel: true };
      }
      if (event.target === 'command' && event.content === 'say hi') {
        return { content: 'say hello' };
      }
    });

    context.intercept.listen(event => {
      if (event.source === 'bilibili' && event.event === 'SEND_DANMAKU') {
        return { cancel: true };
      }
    });
  }
}
```

- `context.intercept.send(handler, options?)` receives `{ target, content }`, where `target` is one of `message`, `command`, `actionBar` (Minecraft) or `danmaku` (Bilibili). The handler may return `{ cancel: true }` to stop the send, `{ content }` to replace the content, or nothing to leave it unchanged.
- `context.intercept.listen(handler, options?)` receives `{ source, event, data }`, where `source` is `minecraft`, `bilibili`, or `keyword`. For Minecraft, `event` is `chat` and `data` is `{ message, sender, type }`; for Bilibili, `event` is an `ELiveEvent` name and `data` is the event payload; for keywords, `event` is the configured keyword action name and `data` is `{ keyword, action, danmaku }`. Keyword events fire only after a danmaku passes the blacklist and Bilibili listen interception, and only when the danmaku matches a configured keyword. The handler may return `{ cancel: true }` to suppress the core default output for that event, or `{ cancel: true, data: '<non-empty string>' }` to replace that core default output with the given string (Minecraft chat messages for USER_FOLLOW / USER_SHARE / USER_LIKE / SEND_DANMAKU / SEND_GIFT and action-bar entries for USER_JOIN / VIEW_COUNT / ONLINE_COUNT), `{ data }` to change the payload used by the core default handling, or nothing to leave it unchanged. On `{ cancel: true }`, `data` is optional: omitting it or passing `''` suppresses the output, a non-empty string overrides it, and at runtime a non-string `data` is also treated as suppression. When several interceptors return a cancel, the last one decides the override. For Minecraft chat, a cancel skips the default command handling (an override does not apply there); keyword events have no core default output, so a cancel there has no extra effect. A cancel does NOT stop other listeners — the event keeps propagating and every interceptor still runs; every interceptor always receives the original event `data`, and `{ data }` does not affect what other interceptors receive.
- Interceptors run in descending priority order. `options.priority` is an optional number; higher values run first, the default is `0`, and interceptors with equal priority keep their registration order. Existing `send(handler)` and `listen(handler)` calls remain valid.
- Interceptors must be synchronous. A handler that returns a Promise (for example an `async` function) is not awaited: its result is ignored with a warning, any rejection is logged instead of becoming an unhandled rejection, and the remaining interceptors still run. A handler that throws is logged and skipped.

### Sending and listening to danmaku

`context.message.danmaku` sends danmaku to the live room and listens to incoming danmaku:

```ts
export default class ExamplePlugin extends Plugin implements IPlugin {
  public onEnable(context: IPluginContext): void {
    context.message.danmaku.on(danmaku => {
      context.system.logger.info(`${danmaku.uname}: ${danmaku.danmu}`);
    });
    void context.message.danmaku.send('hello from plugin');
  }
}
```

- `context.message.danmaku.send(message)` returns `Promise<boolean>` and passes through send interceptors with `target: 'danmaku'`. It resolves to `false` when an interceptor cancels the send or when the send is dropped. Sends are scoped to the plugin owner: once a plugin is disabled, reloaded, or unloaded its stale `context.message.danmaku` closure resolves to `false` with a warning. Each owner is limited to 5 sent danmaku per 10 seconds; excess sends resolve to `false` with a warning. Calling `context.message.danmaku.send` re-entrantly from inside a danmaku interceptor is also dropped with a warning instead of recursing.
- `context.message.danmaku.on(listener)` receives incoming danmaku after the configured danmaku/user blacklists and listen interception, with `{ danmu, uname, medalStatus, medalLevel, medalName }`.

### Sending game chat messages

`context.message.chat` sends messages to the Minecraft game chat bar:

```ts
export default class ExamplePlugin extends Plugin implements IPlugin {
  public onEnable(context: IPluginContext): void {
    void context.message.chat.send('hello from plugin');
  }
}
```

- `context.message.chat.send(message)` returns `Promise<boolean>` and passes through send interceptors with `target: 'message'`, prepending the plugin label and the hardcoded Mcbbsmis prefix. For example, `context.message.chat.send('hello')` from plugin `Demo` renders as `§l§o§b(§l§o§3Mcbbsmis§l§o§b) §9Plugin §cDemo§d: §bhello` (`§9Plugin §c<name>`, followed by `§d: ` and `§b<message>`). It resolves to `false` when an interceptor cancels the send, when the plugin owner is inactive, or when no Minecraft connection is available. Sends are scoped to the plugin owner: once a plugin is disabled, reloaded, or unloaded its stale `context.message.chat` closure resolves to `false` with a warning.

### Reading and updating configuration

`context.system.config` exposes the active configuration and the blacklist settings managed by the `$config` command. Plugins can use it directly in lifecycle hooks and capture it in tool `execute` closures:

```ts
export default class ExamplePlugin extends Plugin implements IPlugin {
  public onLoad(context: IPluginContext): void {
    context.system.config.danmaku.add('blocked word');
    context.system.config.user.add('spammer');
    context.tools.register({
      name: 'demo.room',
      description: 'Read the configured room id',
      execute() {
        return context.system.config.get('bilibili', 'roomid');
      }
    });
  }
}
```

- `context.system.config.get(root, key)` reads a value from the active profile configuration (for example `get('bilibili', 'roomid')`).
- `context.system.config.danmaku.list()` / `add(content)` / `remove(content)` manage the danmaku blacklist; `isBlocked(content)` checks whether a danmaku would be filtered.
- `context.system.config.user.list()` / `add(name)` / `remove(name)` manage blocked users; `isBlocked(name)` checks whether a user would be filtered.
- Changes are persisted to `~/.config/mcbbsmis/blacklist.json` and take effect immediately.

Chat commands:

- `$plugin reload`: rescan manifests, unload current plugins, and reload enabled plugins.
- `$plugin list`: list discovered plugins with their version and status.
- `$plugin disabled <name>` (or `disable`): disable a plugin and persist the choice in `~/.config/mcbbsmis/plugins.json`.
- `$plugin enabled <name>` (or `enable`): enable a plugin and load it immediately.
