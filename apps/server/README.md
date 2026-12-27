# Mcbbsmis Server

`apps/server` is the Mcbbsmis server workspace. It synchronizes messages between Minecraft and BiliBili live rooms, serves the configuration panel API, handles Minecraft chat commands, and runs the plugin runtime.

## Project Structure

- `src/index.ts` and `src/app.ts`: entry points; parse CLI options and start either the WebSocket service or the configuration panel web service.
- `src/service/`: core services for Minecraft, BiliBili, WebSocket, configuration panel, plugin loading, and blacklists.
- `src/service/minecraft/`: Minecraft chat command parsing and handlers (`help`, `send`, `config`, `keyword`, `plugin`).
- `src/service/plugin/`: plugin discovery, manifest parsing, module loading, state persistence, and the plugin configuration API.
- `src/router/api/`: HTTP API routes used by the configuration panel.
- `src/tools/`, `src/utils/`: shared helpers for tools, logging, configuration, authentication, and initialization.
- `src/interfaces/`, `src/types/`, `src/enums/`: interfaces, types, and enums.
- `lang/`: server localization files (`de_DE`, `en_US`, `fr_FR`, `ja_JP`, `ru_RU`, `zh_CN`, `zh_TW`).
- `proto/`: BiliBili interaction event protobuf definitions.
- `tests/`: Vitest tests.

## Runtime Data

Runtime data lives under the user home directory:

- `~/.config/mcbbsmis/`: profile configuration (`profiles.json`, `profiles/`), cookies, `plugins.json`, `blacklist.json`, `keywords.json` and `aliases.json`.
- `~/.local/share/mcbbsmis/plugins/`: runtime plugin directory; see [`apps/plugin-sdk/example/README.md`](../plugin-sdk/example/README.md) for the plugin authoring reference.
- `~/.local/state/mcbbsmis/logs/`: server log files (`LOG_DIR` overrides this location).

## Scripts

Run these from the repository root:

- `npm run init --workspace apps/server`: initialize and start the server (`node .`).
- `npm run start --workspace apps/server`: start the server (`node .`).
- `npm run config --workspace apps/server`: start in configuration panel mode (`node . --configure-panel`).
- `npm run dev --workspace apps/server`: alias for `config`.
- `npm run build --workspace apps/server`: compile TypeScript to `build/`.
- `npm run test --workspace apps/server`: run Vitest tests.
- `npm run typecheck --workspace apps/server`: run the TypeScript type checker.
- `npm run lint --workspace apps/server`: run ESLint.
- `npm run lint-fix --workspace apps/server`: run ESLint with automatic fixes.
- `npm run typedoc --workspace apps/server`: generate TypeDoc documentation.
- `npm run install:china --workspace apps/server` / `npm run update:china --workspace apps/server`: install or update dependencies through the npmmirror registry.

## Environment Variables

- `MCBBSMIS_CLIENT_URL`: override the configuration panel URL opened automatically in `--configure-panel` mode (default `http://127.0.0.1:3000`).
- `LOG_DIR`: override the server log directory (default `~/.local/state/mcbbsmis/logs`).
- `LOG_LEVEL`: override the server log level (default `info`).

## Chat Commands

- `$help`: show available commands. Built-in lines use the unified `$command <usage> - description` format (`$help - ...`, `$send <message> - ...`, `$config ... - Config command`, `$keyword ... - Keyword command`, `$plugin ... - Plugin command`), and the aliases line lists `$h=$help, $s=$send, $c=$config, $k=$keyword, $p=$plugin` with localized labels.
- `$send <message>`: send a danmaku to the live room.
- `$config <danmaku|user|alias> <add|remove|list> [value]`: manage the danmaku blacklist, user blacklist, and command aliases.
- `$keyword <add|remove|list> [value]`: manage keyword-triggered events (keyword matches dispatch events to plugins).
- `$plugin <reload|list|disabled <name>|enabled <name>>`: manage plugins.
- Built-in aliases: `$h` = `$help`, `$s` = `$send`, `$c` = `$config`, `$k` = `$keyword`, `$p` = `$plugin`. Custom aliases are managed with `$config alias <add|remove|list>` (up to 5); for example, `$config alias add send oo` allows `$oo hello`.
- Custom plugin commands appear after the built-in lines, rendered non-bold as `$name - (plugin@version) [description]`.

## Plugins and Configuration Panel

Plugins live under the user plugin directory `~/.local/share/mcbbsmis/plugins`. The plugin SDK is published by the workspace package `@lzimul/mcbbsmis-plugin-sdk` (`apps/plugin-sdk`), which exports the `Plugin` runtime base class, the `IPlugin` interface and `Command` together with the plugin contracts. Each plugin has a `manifest.json` with required `name`, `description`, and `version` (non-empty number array); the entry defaults to `index.ts` and can be overridden with `entry`. Plugins are written in TypeScript; native type stripping loads them directly, and plugins that use non-erasable syntax such as `enum` are transformed with `jiti`. The loader accepts a default export or a named `Plugin` export of a class extending the SDK `Plugin` base class (or implementing `IPlugin` directly).

Plugins use `onLoad`, `onEnable`, `onDisable` and `onUnload` hooks; the plugin context provides `context.tools`, `context.intercept`, `context.danmaku`, and `context.configs`; the runtime context passed to hooks also exposes `context.command`, the scoped command registry used by `Command.register` and `Command.unregister`. Incoming danmaku delivered to `context.danmaku.on` has already passed the configured danmaku and user blacklists. Plugin commands are declared with `new Command('name').description(...).version([...]).option(...).execute(...)` and registered with `cmd.register(context)` (removed with `cmd.unregister(context)`). Reserved command names — `help`, `send`, `config`, `keyword`, `plugin` and aliases `h`, `s`, `c`, `k`, `p` — are rejected at registration with a specific error; the loader records that plugin with `ERROR` status and logs the reason without terminating the process, and other plugins still load. Loaded plugins are logged at startup and after `$plugin reload`. See [`apps/plugin-sdk/example/README.md`](../plugin-sdk/example/README.md) for details.

Configuration panel mode (`--configure-panel`) serves the HTTP API at the configured global host and `port + 1` (the default profile port is `5700`, so the API listens on `5701`). The Next.js client proxies `/api/*` to `http://127.0.0.1:5701` by default.
