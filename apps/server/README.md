# Mcbbsmis Server

`apps/server` is the Mcbbsmis server workspace. It synchronizes messages between Minecraft and BiliBili live rooms, serves the configuration panel API, handles Minecraft chat commands, and runs the plugin runtime.

## Project Structure

- `src/index.ts`: server entry point; parses CLI options and starts either the WebSocket service or the configuration panel web service.
- `src/service/`: core services for Minecraft, BiliBili, WebSocket, configuration panel, plugin loading, and blacklists.
- `src/service/minecraft/`: Minecraft chat command parsing and handlers (`help`, `send`, `config`, `keyword`, `plugin`).
- `src/service/plugin/`: plugin discovery, manifest parsing, module loading, state persistence, and the plugin configuration API.
- `src/router/api/`: HTTP API routes used by the configuration panel.
- `src/tools/`, `src/utils/`: shared helpers for tools, logging, configuration, authentication, and initialization.
- `src/interfaces/`, `src/types/`, `src/enums/`: interfaces, types, and enums.
- `lang/`: server localization files.
- `proto/`: BiliBili interaction event protobuf definitions.
- `tests/`: Vitest tests.

Runtime data lives under the user home directory:

- `~/.config/mcbbsmis/`: profile configuration, cookies, `plugins.json`, `blacklist.json`, and other runtime settings.
- `~/.local/share/mcbbsmis/plugins/`: runtime plugin directory; see `apps/plugin-sdk/example/README.md` for the plugin authoring reference.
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
- `npm run install:china --workspace apps/server` / `npm run update:china --workspace apps/server`: install or update workspace dependencies through the npmmirror registry.

## Environment Variables

- `MCBBSMIS_CLIENT_URL`: override the configuration panel URL opened automatically in `--configure-panel` mode (default `http://127.0.0.1:3000`).
- `LOG_DIR`: override the server log directory (default `~/.local/state/mcbbsmis/logs`).
- `LOG_LEVEL`: override the server log level (default `info`).

## Chat Commands

- `$help`: show available commands.
- `$send <message>`: send a danmaku to the live room.
- `$config <danmaku|user|alias> <add|remove|list> [value]`: manage the danmaku blacklist, user blacklist, and command aliases.
- `$keyword <add|remove|list> [value]`: manage keyword-triggered events (keyword matches dispatch events to plugins).
- `$plugin <reload|list|disabled <name>|enabled <name>>`: manage plugins.
- Built-in aliases: `$h` = `$help`, `$s` = `$send`, `$c` = `$config`, `$k` = `$keyword`, `$p` = `$plugin`. Custom aliases are managed with `$config alias <add|remove|list>` (up to 5); for example, `$config alias add send oo` allows `$oo hello`.

## Plugins and Configuration Panel

Plugins live under the user plugin directory `~/.local/share/mcbbsmis/plugins`. The plugin SDK contracts are published by the workspace package `@lzimul/mcbbsmis-plugin-sdk` (`apps/plugin-sdk`). Each plugin has a `manifest.json` with required `name`, `description`, and `version`; the entry defaults to `index.ts` and can be overridden with `entry`. Plugins are written in TypeScript; native type stripping loads them directly, and plugins that use non-erasable syntax such as `enum` are transformed with `jiti`. The plugin context provides `context.tools`, `context.intercept`, `context.danmaku`, and `context.configs`; incoming danmaku delivered to `context.danmaku.on` has already passed the configured danmaku and user blacklists. Loaded plugins are logged at startup and after `$plugin reload`. See `apps/plugin-sdk/example/README.md` for details.

Configuration panel mode (`--configure-panel`) serves the HTTP API used to read and update configuration.
