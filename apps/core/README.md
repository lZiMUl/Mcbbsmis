# Mcbbsmis Core

`apps/core` is the Mcbbsmis core workspace. It synchronizes messages between Minecraft and BiliBili live rooms, serves the configuration panel API, handles Minecraft chat commands, and runs the plugin runtime.

## Project Structure

- `src/index.ts` and `src/app.ts`: entry points; register process shutdown handlers, parse CLI options, and start either the WebSocket service or the configuration panel web service.
- `src/service/`: core services for Minecraft, BiliBili, WebSocket, configuration panel, plugin loading, blacklists, and graceful shutdown (`shutdownService.ts`).
- `src/service/minecraft/`: Minecraft chat command parsing and handlers (`help`, `send`, `config`, `keyword`, `plugin`).
- `src/service/plugin/`: plugin discovery, manifest parsing, module loading (module caches are cleared on reload), state persistence, command parsing/building, configs, hook timeout helper (`pluginHookTimeout.ts`), and the plugin configuration API.
- `src/service/websocket/`: WebSocket server helpers, live event handlers with payload validation, BiliBili connection retry/timeout logic (`bilibiliConnection.ts`), and Minecraft connection handling.
- `src/service/bilibili/`: BiliBili socket event bindings with payload validation and gift debouncing.
- `src/service/web/`: Koa web service factory and middleware (Origin/Referer and CSRF checks).
- `src/router/api/`: HTTP API routes used by the configuration panel (`config`, `language`, `locale`, `save`).
- `src/tools/`, `src/utils/`: shared helpers for tools, logging (Pino with an asynchronous rotating file destination), localization, configuration, authentication, and initialization.
- `src/interfaces/`, `src/types/`, `src/enums/`: interfaces, types, and enums.
- `lang/`: core localization files (`de_DE`, `en_US`, `fr_FR`, `ja_JP`, `ru_RU`, `zh_CN`, `zh_TW`). JSON keys keep the `#` prefix (`#-1`, `#0`–`#80` with gaps, `#100`–`#169`, `#30000`–`#30024`); call sites pass unprefixed keys such as `Config.LANGUAGE.translate('30000')` or `Config.LANGUAGE.translateIn(language, '126')`, and `src/utils/language.ts` adds the `#` prefix centrally in `resolveLookupKey`.
- `proto/`: BiliBili interaction event protobuf definitions.
- `tests/`: Vitest tests.

## Runtime Data

Runtime data lives under the user home directory:

- `~/.config/mcbbsmis/`: profile configuration (`profiles.json`, `profiles/`), cookies, `plugins.json`, `blacklist.json`, `keywords.json` and `aliases.json`.
- `~/.local/share/mcbbsmis/plugins/`: runtime plugin directory; see [`apps/plugin-sdk/example/README.md`](../plugin-sdk/example/README.md) for the plugin authoring reference.
- `~/.local/state/mcbbsmis/logs/`: core log files (`LOG_DIR` overrides this location). The active file is `mcbbsmis.core-active.log`; rotated archives are named `mcbbsmis.core-<timestamp>.log` (default 10 MiB per file, up to 5 archives).

## Scripts

Run these from the repository root:

- `npm run init --workspace apps/core`: initialize and start the core (`node .`).
- `npm run start --workspace apps/core`: start the core (`node .`).
- `npm run config --workspace apps/core`: start in configuration panel mode (`node . --configure-panel`).
- `npm run dev --workspace apps/core`: alias for `config`.
- `npm run build --workspace apps/core`: compile TypeScript to `build/`.
- `npm run test --workspace apps/core`: run Vitest tests.
- `npm run typecheck --workspace apps/core`: run the TypeScript type checker.
- `npm run lint --workspace apps/core`: run ESLint.
- `npm run lint-fix --workspace apps/core`: run ESLint with automatic fixes.
- `npm run typedoc --workspace apps/core`: generate TypeDoc documentation.
- `npm run install:china --workspace apps/core` / `npm run update:china --workspace apps/core`: install or update dependencies through the npmmirror registry.

## Environment Variables

- `MCBBSMIS_PANEL_URL`: override the configuration panel URL opened automatically in `--configure-panel` mode. By default the auto-open URL follows the configured host (`MCBBSMIS_WEB_HOST` or the profile `global.host`): `0.0.0.0`, `::`, `127.0.0.1`, `::1`, `localhost` and empty values open `http://127.0.0.1:3000`, while any other IP opens `http://<that-ip>:3000`.
- `MCBBSMIS_WEB_HOST`: override the configuration panel API bind host. Only loopback hosts (`127.0.0.1`, `::1`, `localhost`) are accepted; a non-loopback value logs a warning and falls back to `127.0.0.1`.
- `LOG_DIR`: override the core log directory (default `~/.local/state/mcbbsmis/logs`).
- `LOG_LEVEL`: override the core log level (default `info`).
- `LOG_MAX_SIZE_BYTES`: override the log rotation size threshold in bytes (default `10485760`, 10 MiB).
- `LOG_MAX_FILES`: override the number of rotated log archives to keep (default `5`).

## Logging

The core logs through Pino to the console (pretty-printed) and to an asynchronous rotating file destination. When the active log reaches `LOG_MAX_SIZE_BYTES`, it is archived and up to `LOG_MAX_FILES` archives are retained. The logger redacts common credential fields (`password`, `token`, `cookie`, `authorization` and their nested variants), flushes on exit, and localizes its messages through the language keys `#100`–`#169` with `%s` placeholders expanded by `src/utils/formatMessage.ts`.

## Connection Reliability

- Inbound BiliBili socket payloads and Minecraft event results are validated before use; malformed payloads are logged and dropped, handler exceptions are caught, and socket errors are logged without crashing the service.
- BiliBili WebSocket connection attempts time out after 10 seconds (`BILIBILI_CONNECT_TIMEOUT_MS`). Failed attempts are retried with exponential backoff from 1 second to 30 seconds (`BILIBILI_RETRY_INITIAL_DELAY_MS`, `BILIBILI_RETRY_MAX_DELAY_MS`).
- BiliBili QR login polling schedules the next poll only after the current request settles, uses a 10-second request timeout and a 2-second poll interval, and stops after 5 consecutive poll failures.

## Graceful Shutdown

`src/service/shutdownService.ts` provides an idempotent shutdown coordinator. Repeated shutdown requests return the same promise; registered steps run in order within a 10-second overall timeout, then the logger is flushed (bounded to 1 second), closed, and the process exits with the requested code. `src/index.ts` wires shutdown to `SIGINT` and `SIGTERM`; uncaught exceptions are logged and trigger shutdown with exit code 1, unhandled rejections are logged, and `beforeExit` flushes the logger. Registered steps stop the WebSocket server/BiliBili connection, unload plugins, stop the login watcher, and close the configuration panel HTTP server.

## Chat Commands

- `$help`: show available commands. Built-in lines use the unified `$command <usage> - description` format (`$help - ...`, `$send <message> - ...`, `$config ... - Config command`, `$keyword ... - Keyword command`, `$plugin ... - Plugin command`), and the aliases line lists `$h=$help, $s=$send, $c=$config, $k=$keyword, $p=$plugin` with localized labels.
- `$send <message>`: send a danmaku to the live room.
- `$config <danmaku|user|alias> <add|remove|list> [value]`: manage the danmaku blacklist, user blacklist, and command aliases.
- `$keyword <add|remove|list> [value]`: manage keyword-triggered events (keyword matches dispatch events to plugins).
- `$plugin <reload|list|disabled <name>|enabled <name>>`: manage plugins.
- Built-in aliases: `$h` = `$help`, `$s` = `$send`, `$c` = `$config`, `$k` = `$keyword`, `$p` = `$plugin`. Custom aliases are managed with `$config alias <add|remove|list>` (up to 5); for example, `$config alias add send oo` allows `$oo hello`.
- Custom plugin commands appear after the built-in lines, rendered non-bold as `$name - (plugin@version) [description]`.

## Plugins and Configuration Panel

Plugins live under the user plugin directory `~/.local/share/mcbbsmis/plugins`. The plugin SDK is published by the workspace package `@lzimul/mcbbsmis-plugin-sdk` (`apps/plugin-sdk`), which exports the `Plugin` runtime base class, the `IPlugin` interface, the `Command` and `CommandGroup` classes, and the plugin contracts. Each plugin has a `manifest.json` with required `id` (unique identifier used to detect duplicate plugins, letters, digits, `.`, `_` and `-`), `name` (unique display name and host-side identity), `description`, and `version` (non-empty number array); a plugin whose manifest repeats an existing `id` or `name` (case-insensitive), or whose manifest fails validation, is rejected during discovery and reported in the reload errors; a plugin that fails to load is recorded with `ERROR` status. Disabled plugins are stored by name in `plugins.json`, `disable`/`enable`/`has` match plugins by name (case-insensitive), and the entry defaults to `index.ts` and can be overridden with `entry`. Plugins are written in TypeScript; native type stripping loads them directly, and plugins that use non-erasable syntax such as `enum` are transformed with `jiti`. The loader accepts a default export or a named `Plugin` export of a class extending the SDK `Plugin` base class (or implementing `IPlugin` directly).

Plugins use `onLoad`, `onEnable`, `onDisable` and `onUnload` hooks; the plugin context provides `context.info` (`id`, `name`, `version`, `description`), `context.path` (`root`), `context.system` (`logger`, `config`), `context.tools`, `context.intercept` and `context.message` (`danmaku`, `chat`); the command registry is not exposed on `context`, and plugin commands are declared only with `new Command('name')` and registered with `register(context)`. Incoming danmaku delivered to `context.message.danmaku.on` has already passed the configured danmaku and user blacklists. Plugin commands are declared with `new Command('name').description(...).version([...]).option(...).execute(...)`; subcommands are declared only inside `commandGroup(name, description, (group) => { ... })` callbacks, where `group` exposes `subCommand(name, description, handler?)`, `description(...)`, `execute(...)` and nested `commandGroup(...)` — and registered with `cmd.register(context)` (removed with `cmd.unregister(context)`). Reserved command names — `help`, `send`, `config`, `keyword`, `plugin` and aliases `h`, `s`, `c`, `k`, `p` — are rejected at registration with a specific error; the loader records that plugin with `ERROR` status and logs the reason without terminating the process, and other plugins still load. Persistent plugin configuration is provided by the SDK `Config` class (`new Config(init?, { format? })`, registered with `register(context)`, exposing `get`, `set`, `has`, `delete` and `all`); without an explicit `init` name the config file `<name>.json` is stored under `~/.config/mcbbsmis/plugins/` using `context.info.name`, and the config store is not exposed directly on `context`. Plugin lifecycle operations (`reload`, `enable`, `disable`, `unloadAllPlugins`) are serialized through a FIFO queue, lifecycle hooks time out after 10 seconds (`PLUGIN_HOOK_TIMEOUT_MS`), and reloading clears CommonJS/ESM module caches for the plugin directory so edited plugin code is loaded fresh. Loaded plugins are logged at startup and after `$plugin reload`. See [`apps/plugin-sdk/example/README.md`](../plugin-sdk/example/README.md) for details.

## Configuration Panel API and Security

Configuration panel mode (`--configure-panel`) serves the HTTP API at the configured host and `port + 1` (the default profile port is `5700`, so the API listens on `5701`). The Next.js panel proxies `/api/*` to `http://127.0.0.1:5701` by default and forwards the original panel host in `x-forwarded-host`. The panel auto-open URL follows the configured host (`MCBBSMIS_WEB_HOST` or the profile `global.host`): `0.0.0.0`, `::`, `127.0.0.1`, `::1`, `localhost` and empty values open `http://127.0.0.1:3000`, while any other IP opens `http://<that-ip>:3000`; `MCBBSMIS_PANEL_URL` overrides it. The core name and version are read from the `package.json` three levels above the compiled core directory (the deployment root `productions/cli/package.json`, or the repository root `package.json` in the workspace).

- The API binds to loopback only: `MCBBSMIS_WEB_HOST` or the profile `global.host` selects the bind address, but any non-loopback value logs a warning and falls back to `127.0.0.1`.
- Middleware checks that the `Host` header is loopback and, when present, that `Origin` (or `Referer`) is same-origin over HTTP(S) with the server host or with the host forwarded in `x-forwarded-host` (the panel's original host, first entry when comma-separated), so same-origin panel requests opened via a LAN IP are accepted; requests that fail return `403`. Non-`GET`/`HEAD`/`OPTIONS` requests must be `POST` (otherwise `405`), and a `Sec-Fetch-Site` header other than `same-origin` or `none` returns `403`.
- `GET /api/config` returns the active profile; `GET /api/language` lists the supported languages; `GET /api/locale` returns UI translation strings (using `?language=<code>` when a valid language code is supplied) plus the unprefixed panel logger keys `100`–`106`; `POST /api/save` validates the payload shape and ranges, formats and re-parses the TOML with string escaping, backs up the current profile to `<profile>.<timestamp>.bak`, writes the new profile, and reloads configuration. Invalid payloads return `400`; write failures return `500`.
- If the active profile cannot be parsed on load, the core logs the error and, when no configuration has been loaded yet, backs up the unreadable file to `<profile>.<timestamp>.bak`, recreates a default profile, and retries loading.
