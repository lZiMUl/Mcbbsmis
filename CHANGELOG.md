## [1.7.0] - 2026-12-30

feat(plugin): rework plugin context, manifest identity and persistent plugin configuration

- Unify `intercept.listen` cancel semantics: `IInterceptedListen` exposes `suppressed` and `data`, a listener may return `{ cancel: true, data: '<non-empty string>' }` to replace the core default output (with `data` optional), every interceptor keeps seeing the original event data, cancelling action-bar events suppresses the ticker output (`actionBar`, `tickerService`), and Bilibili gift events with suppressed or overridden output are debounced through `giftDebouncer`
- Plugin commands can only be registered through the SDK `Command`/`CommandGroup` builder's `register(context)` backed by a hidden symbol-keyed command registry; the plugin context no longer exposes `command`
- Add persistent plugin configuration through the SDK `Config` class (`new Config(init?, { format? })`, `register(context)`, `get`/`set`/`has`/`delete`/`all`); core stores files atomically under `~/.config/mcbbsmis/plugins/<name>.json` via `pluginConfigStore` (default name `context.info.name`, `json` format only) and adds language key `#170` for unreadable config files
- Regroup the plugin runtime context: `context.info` (`id`, `name`, `version`, `description`), `context.path` (`root`), `context.system` (`logger`, `config`), `context.tools`, `context.intercept` and `context.message` (`danmaku`, `chat`); rename `IPluginConfigs` to `IPluginConfig` (now `context.system.config`)
- Require a `manifest.json` `id` (non-empty string containing only letters, digits, `.`, `_` and `-`) and deduplicate discovered plugins by both `id` and `name` (case-insensitive), rejecting the later plugin with `Duplicate plugin id` or `Duplicate plugin name`; `id` is used only for duplicate detection and `context.info.id`, while `name` remains the host-side identity (records, `disable`/`enable`, tool/command/intercept ownership, `[plugin:<name>]` log prefix, `plugins.json` disabled entries and the default `Config` file name)
- Update the root `README.md`/`README_zh_cn.md`, `apps/core/README.md`, `apps/plugin-sdk/README.md`, `apps/plugin-sdk/example/README.md` and `templates/productions/plugin-sdk/README.md` for the new plugin context, manifest, command and `Config` APIs
- Bump production CLI template version to `1.7.0` and production plugin SDK template version to `1.2.0`

## [1.6.3] - 2026-12-29

fix(deploy): workspace panel/core layout, plugin APIs and production CLI launcher

- Rename the `client`/`server` workspaces to `panel`/`core` (`apps/panel`, `apps/core`, `@lzimul/mcbbsmis-panel`, `@lzimul/mcbbsmis-core`), stage them as `packages/core` and `packages/panel` in the production template, skip copying the client `.next` `node_modules` and drop the normalized alias deployment log, and remove `packageManager` from the production template
- Plugin runtime context gains `chat.send(message)` (`IPluginChat`, `IMinecraftSender`), which sends `Plugin <name>: <message>` through the send interceptors with the Mcbbsmis prefix and resolves to `false` when cancelled, the plugin owner is inactive, or no Minecraft connection is available; add the matching language keys and SDK interface exports
- Redesign the plugin command group and subcommand API: add `CommandGroup` (`IPluginCommandGroup`, `TPluginCommandGroupCallback`), rework `Command` subcommand registration and the command parser, and update the SDK example, tests and documentation
- Normalize plugin SDK examples and core identifiers: function names use lower camel case (`initUtils`, `profileUtils`, `optionsUtils`, `updateUtils`, `actionBar`), SDK source files are renamed to lower camel case (`command.ts`, `commandGroup.ts`, `plugin.ts`), and the SDK examples inline their types without helper types or helper functions
- Refresh the root and workspace READMEs plus the plugin SDK READMEs for the `panel`/`core` layout, `context.chat.send`, command groups and example behavior, and update the supported versions table in `SECURITY.md`
- Production CLI: remove `concurrently` from `templates/productions/cli`, run `start` directly on the core workspace, and replace the `config` script with `bin/configPanelLauncher.mjs` (panel via `next start` with suppressed stdout, core config prompt with inherited TTY stdio), fixing the misaligned ASCII logo animation and the `@inquirer/prompts` prompts that could not be selected; rename the CLI entry to `bin/coreLauncher.mjs`
- Console log timestamps use `[mm/dd/yyyy HH:MM:ss]` (for example `[12/29/2026 11:18:36]`) instead of pino-pretty's `SYS:standard` format
- Core and panel log files now contain the same readable text format as the console (core `[mm/dd/yyyy HH:MM:ss] LEVEL: message`, panel `[yyyy-mm-dd HH:MM:ss] LEVEL [mcbbsmis-panel] message`) instead of raw JSON lines, without ANSI colors
- Minecraft invalid event body warnings now log only the interception message (`#124`) instead of dumping the raw event body
- Default configuration host changed from `0.0.0.0` to `127.0.0.1` so a fresh profile listens on loopback only (`0.0.0.0` still binds all interfaces when set explicitly)
- Configuration panel auto-open URL now follows the configured host: `0.0.0.0` and loopback addresses open `http://127.0.0.1:3000`, any other bound IP opens `http://<ip>:3000`
- Bump production CLI template version to `1.6.3` and production plugin SDK template version to `1.1.0`

## [1.6.2] - 2026-12-27

fix(logging): client console logger and deployment pino alias normalization

- Client frontend now uses a console logger (`apps/client/src/utils/consoleLoggerUtils.ts`, `IConsoleLogger`, `TConsoleMethod`, config panel import and tests) instead of pino, while the client backend (`instrumentation.ts`, `loggerUtils.ts`) keeps pino
- `scripts/deployment.mts` adds `normalizeClientExternals(stagingDirectory)` to normalize Next/Turbopack external module alias links (such as `pino-28069d5257187539` -> `pino`) during deployment, fixing `Cannot find module 'pino-28069d5257187539'` after install
- Bump production CLI template version to `1.6.2` (plugin SDK stays `1.0.5`)

## [1.6.1] - 2026-12-26

fix(deploy): production deployment packaging and version metadata

- `scripts/deployment.mts` copies the workspace `apps/server/package.json` and `apps/client/package.json` verbatim instead of generating trimmed manifests, then removes only `devDependencies` from the deployed copies
- Deployment copies `apps/client/next.config.ts` from the workspace and the template no longer ships `templates/productions/cli/apps/client/next.config.mjs`
- Server name and version are read from the `package.json` three levels above the compiled server directory (the deployment root `productions/cli/package.json`, or the repository root `package.json` in the workspace)
- Rotating file logger reopens the sonic-boom destination after archiving instead of holding its own file descriptor, fixing `EBADF` during log rotation
- Bump production CLI template version to `1.6.1` (plugin SDK stays `1.0.5`)

## [1.6.0] - 2026-12-26

feat(app): startup hardening, config panel reliability and cleanup

- WebSocket service: accept only a single Minecraft client connection and reject non-local/non-LAN addresses (`isLocalOrLanAddress`, close code `1008`), clearing the client when its socket closes
- Start the action bar ticker when a Minecraft client connects and stop it on disconnect so it restarts on reconnect
- Harden `DANMU_MSG` parsing with array/type guards so malformed events do not throw
- Fail plugin loading with an explicit error when the manifest entry file is missing instead of silently succeeding
- Wire `bilibili.userid` through the config template (`[bilibili] userid`), the options generator, `GET /api/config` / `POST /api/save` (validated as an integer with a `0` fallback when missing), locale, and add a controlled BiliBili User ID input to the client config panel
- Config panel: make `/api/locale` failures non-fatal with a built-in English fallback so the page never renders blank; support `?language=<code>` on `/api/locale` and switch language immediately when the language dropdown changes; replace the native form POST with a controlled `onSubmit` that validates inputs client-side and submits a JSON payload via `fetch`, showing a visible error on failure
- Handle `$send` with `null` content safely without an `as string` cast (skip sending)
- Profile manager: load faker from `@faker-js/faker`, rename `DataSever` to `DataServer`, and unify the profiles directory root so load and save resolve the same `profiles.json`
- Add a distinct `#30024` Xbox Username locale key across all seven languages and remove unused locale keys and dead config statics (`STARTUP_TIMESTAMP`, `PROJECT_ROOT_PATH`)
- Fix Turbo test cache inputs (`vitest.config.mts`) and correct the deployment directory layout documentation
- Bump production template versions: `templates/productions/cli` to `1.6.0` and `templates/productions/plugin-sdk` to `1.0.5`
- Reserved plugin command name error now lists the built-in aliases `h`, `s`, `c`, `k`, `p` alongside the long reserved names
- `MinecraftService` no longer mutates `this.player` after the first send; the effective player name (`.`-prefixed for geyser+floodgate Bedrock players) is derived once at construction and used consistently for command targets, `§`→`&` conversion and sender identity matching
- Plugin interceptors accept an optional numeric priority (higher first, stable ties); thenable/async interceptor results are ignored with a warning and their rejections are caught; `sendDanmaku` passes the owner, rejects unknown/unregistered owners, enforces a per-owner rate limit (5 sends / 10 s) and drops re-entrant danmaku sends with a warning
- Extract client config and callback types to match the TypeScript extraction rules: `IBilibiliConfig`/`IXboxConfig`, `TTranslate`/`TUpdateConfig`/`TPadNumber`, `IErrorResponse` and typed card props, and remove inline literal assertions in `configPanel.tsx` and `loggerUtils.ts`
- Type the plugin runtime context explicitly: `IPluginContext` extends the base `IPluginRuntimeContext` and declares `command: IPluginCommandRegistry`; `Command.register`/`unregister` and `TPluginHook` receive `IPluginContext` instead of `Reflect.get` and type casts, a missing registry throws a clear error, and the server mirrors the same typed context
- Publish workflows (`npm-publish.yml` and `plugin-sdk-publish.yml`) now check whether the target version is already published on npm and skip `npm publish` with exit 0 when it is, with a concurrency group to avoid overlapping publishes
- `release.yml` uses `templates/productions/cli/package.json` as the single version source, validates that the `release/*` branch name and the `CHANGELOG.md` `## [$VERSION]` section match (failing instead of silently falling back), and guards against an existing `v$VERSION` tag
- Align `apps/plugin-sdk/package.json` with the publish template (`types`/`exports`, version `1.0.5`), sync `package-lock.json`, and add an example typecheck config and script so `example/` is typechecked
- Server hardening: validate inbound Minecraft and Bilibili messages (guarded parsing and socket error handling) so malformed payloads cannot crash handlers; add a 10 s Bilibili connection timeout with capped exponential backoff retry (1 s to 30 s); switch QR login polling to recursive `setTimeout` with a max failure count and request timeouts
- Silently ignore expected non-chat inbound Minecraft event and response payloads (such as `title` events and `{"statusCode":0,...}` command responses) without logging, while still warning on malformed JSON, non-object payloads, invalid event bodies and invalid intercepted plugin results
- Async rotating file logging (10 MB × 5 files by default, configurable via `LOG_MAX_SIZE_BYTES`/`LOG_MAX_FILES`) with file-stream error handling
- Serialize plugin lifecycle operations through a FIFO queue, time out plugin hooks after 10 s, and clear ESM reload cache entries so changed plugin modules are reloaded
- Add an idempotent graceful shutdown coordinator (10 s timeout) that stops the WebSocket/Bilibili connections, HTTP servers, plugins and logger in order, wired to `SIGINT`, `SIGTERM`, `unhandledRejection` and `uncaughtException`
- Harden the config panel server: bind to loopback only, enforce Origin and CSRF checks, validate and back up saves, escape TOML strings, back up unreadable configs and fall back to defaults, and read the app version from `templates/productions/cli/package.json`
- Localize all server and client `LOGGER` messages through language keys `#100`–`#168` across the seven language files (`#100`–`#106` for client logs) using a new `formatMessage` `%s` helper
- Use unprefixed translation keys at all server and client call sites while language files keep `#NNN` keys; `LanguageUtils.translate`/`translateIn` prepend `#` centrally (still accepting `#`-prefixed keys), and `/api/locale` exposes the `100`–`106` keys unprefixed
- Client i18n: remove `i18next`/`react-i18next` and the local `apps/client/lang` fallback folder; translations now come exclusively from the server `/api/locale` store, and `I18nUtils.t` is renamed to `I18nUtils.translate`
- Tooling: extend `no-undefined`/`no-undef-init` coverage to tests, scripts, templates and JavaScript files, replace remaining `undefined` identifiers with `void 0`, bump `@lzimul/mcbbsmis-typescript-config` to `1.0.0`, and continue nested/inline type extraction cleanup with matching test updates
- Make console logging synchronous/blocking (pretty-colored, no worker-thread transport) and run startup sequentially around the interactive prompts — logo → awaited startup/update check → server start → awaited main menu → plugin loading → connection — so log lines no longer interleave with the inquirer menu
- Refresh the root English and Chinese READMEs plus the server and client READMEs for the 1.6.0 architecture, documenting the localization convention, server-supplied `/api/locale`, async rotating logging, connection timeout/backoff, graceful shutdown, config panel security and plugin lifecycle queue/hook timeouts

## [1.5.5] - 2026-12-24

feat(app): plugin base class, reserved commands and unified help output

- Export `Plugin` as a runtime base class again and move the plugin contract to the `IPlugin` interface; update the SDK tests, plugin examples and documentation
- Remove the obsolete raw `context.command` registry from the public `IPluginContext`; plugin commands use `new Command(...).register(context)` and the runtime registry stays server-internal
- Reject reserved plugin command names (`help`, `send`, `config`, `keyword`, `plugin`) and aliases (`h`, `s`, `c`, `k`, `p`) with a specific error; only that plugin fails to load with `ERROR` status while the server keeps running and other plugins still load
- Unify `$help` built-in lines to `$command <usage> - description` with `$` prefixes and `$h=$help, $s=$send, $c=$config, $k=$keyword, $p=$plugin` aliases; render custom plugin commands non-bold as `$name - (plugin@version) [description]`
- Optimize and update root, server, client, plugin SDK and example README documentation
- Bump production template versions: `templates/productions/cli` to `1.5.5` and `templates/productions/plugin-sdk` to `1.0.4`

## [1.5.4] - 2026-12-22

feat(app): plugin contract interface and command reply labels

- Change the plugin SDK contract from an exported `Plugin` class to an `export interface Plugin`; plugins now use `import type { Plugin }` with `implements Plugin`
- Add blue labels to `$config` (including user and danmaku blacklists), `$config alias`, `$plugin` and `$keyword` replies: `Config`, `Alias`, `Plugin` and `Keyword`
- Bump production template versions: `templates/productions/cli` to `1.5.4` and `templates/productions/plugin-sdk` to `1.0.3`

## [1.5.3] - 2026-12-22

fix(server): startup circular dependency crash

- Fix `TypeError: Cannot read properties of undefined (reading 'CONFIG_ROOT_PATH')` on startup caused by the circular dependency between `config.ts` and `utils/language.ts`
- Add shared runtime path constants in `apps/server/src/utils/paths.ts` and use them in `config.ts` and `language.ts`; `language.ts` no longer imports `Config`
- Extract `App` into `apps/server/src/app.ts` and statically import it from `profile.ts`, removing the `profile.ts → index.ts → config.ts` cycle
- Add regression tests for language and profile initialization
- Bump production template versions: `templates/productions/cli` to `1.5.3` and `templates/productions/plugin-sdk` to `1.0.2`

## [1.5.2] - 2026-12-22

feat(app): plugin SDK, runtime directory migration and colored commands

- Move runtime data to `~/.config/mcbbsmis` (config), `~/.local/share/mcbbsmis/plugins` (plugins) and `~/.local/state/mcbbsmis/logs` (logs)
- Add publishable `@lzimul/mcbbsmis-plugin-sdk` package with SDK workspace, example and production template
- Add `templates/productions/cli` and `templates/productions/plugin-sdk` production templates and update deployment and release workflows
- Colorize `$config`, `$keyword` and `$plugin` responses with distinct colors per subcommand, highlighting prompt text and dynamic returned values; keep usage errors red with an invalid-input-syntax suffix
- Exclude `node_modules` from the release zip
- Optimize `apps/**/README.md` documentation

## [1.5.1] - 2026-12-20

fix(server): downgrade tiny-bilibili-ws

- Revert `tiny-bilibili-ws` from `1.1.1` to `1.0.2` due to issues in `1.1.1`

## [1.5.0] - 2026-12-20

feat(app): chat command aliases, Minecraft text colors and plugin runtime upgrades

- Add built-in `$h`/`$s`/`$c`/`$k`/`$p` aliases and custom aliases managed with `$config alias <add|remove|list>` (up to 5, stored in `config/aliases.json`)
- Resolve aliases in the chat command default branch and dispatch to the matching command handler
- Add Minecraft text color and format enums plus `minecraftTemplate` with `%c` placeholder templates, defaulting to `§f`
- Add `$config` blacklist management and `$keyword` commands with plugin keyword events
- Expose plugin intercept and danmaku capabilities, load plugins from an exported `Plugin` class and use numeric manifest version arrays
- Support plugin manifest `entry` overrides, metadata-only plugins when the entry file is missing, and TypeScript `enum` plugins via `jiti`
- Log loaded plugins at startup and after `$plugin reload`
- Ensure plugin danmaku listeners only receive danmaku that pass the configured danmaku and user blacklists
- Move `config/` and `plugins/` to the project root and update deployment and documentation accordingly
- Add global `mcbbsmis` CLI entry (`mcbbsmis` starts the service, `mcbbsmis config` starts the configuration panel) and move `turbo` to production dependencies
- Add English `README.md` and Chinese `README_zh_cn.md` documentation
- Refine the root README layout and command documentation
- Update client package scripts so `turbo run start` starts only the server and `turbo run config` starts both the client and server

## [1.4.0] - 2026-12-19

feat(app): pino logging, deployment overhaul and test coverage

- Migrate server and client logging from log4js to pino and configure production log files
- Use pino-pretty for readable server console logging while keeping structured JSON log files
- Add Vitest test suites for server and client features
- Refactor server service layer and client ConfigPanel into focused modules
- Rename server utility modules to drop the redundant Utils suffix
- Generate TypeDoc through Turbo and publish client and server docs to GitHub Pages
- Rebuild production deployment template and deployment script
- Include server declaration files in the production package
- Fix release, docs and npm publish GitHub Actions workflows
- Add Minecraft `$plugin` commands, recursive `manifest.json` plugin discovery and loading, and a plugin tool service

## [1.3.7] - 2026-10-27

fix(server): module

- Update module versions

## [1.3.6] - 2026-9-29

fix(server): gift event

- Update module versions
- Add SEND_GIFT_V2 Event

## [1.3.5] - 2026-9-7

- Optimize application startup speed

## [1.3.4] - 2026-9-5

refactor(app): update module versions and reorganize project files

## [1.3.3] - 2026-9-5

refactor(app): update module versions and reorganize project files

- Update module versions
- Rename folders and files
- Optimize application startup speed

## [1.2.3] - 2026-03-14

upgrade(client): upgrade modules

fix(client): modified the regular expression
fix(logging): Illegal debug log output

- Regular expression replace `js (.)(\\S+)\\s(.*)')` with `js^(.)(\\S+)(?:\\s(.*))?$`

## [1.2.2] - 2026-01-21

fix(file): Init config file

## [1.2.1] - 2026-01-20

fix(server): Init Service

Reload Configs

- no have connect tips

## [1.2.0] - 2026-01-12

upgrade(client): upgrade modules

None

- None

## [1.1.8] - 2025-12-06

fix(client): fix emoticons not displaying correctly

Resolved an issue where certain emoticons failed to render in the client interface.

- fixed missing or broken emoticon rendering
- ensured compatibility with existing emoticon mappings

feat(client): add emoticon mapping table

Introduced a mapping table for emoticons to support proper display
across different resource packs in the client.

- added new mapping table for emoticons
- updated client to read and apply the new mappings
- improved maintainability and readability of the mapping logic

## [1.1.7] - 2025-12-05

feat(client): show resource pack emoticons

Added support for displaying emoticons from client resource packs.
This update allows custom resource pack icons to appear in the client interface,
enhancing visual feedback and user experience.

- implemented client-side resource pack emoticon rendering
- ensured compatibility with existing UI components
- optimized most of the code for better performance

## [1.1.6] - 2025-11-28

fix(cross-platform): resolve forced platform selection issue

Previously, cross-platform mode could be unintentionally enabled/forced due to
improper condition checks/config merge logic, causing the system to treat
platform options as always active. This commit corrects the flag evaluation
flow, ensuring platform selection only applies when explicitly enabled.

### Fix details

- Corrected boolean evaluation for geyser/floodgate flags
- Refined config parser to avoid default "forced enable" behavior
- Improved validation to ensure platform selection must be intentional
- Prevented automatic activation when configuration is undefined

This restores expected behavior where cross-platform support becomes active only
when users choose to enable it.

## [1.1.5] - 2025-11-26

feat(server): add support for Paper server environment

Added compatibility layer for Paper-based Minecraft servers.
This update ensures the platform runs correctly under Paper, improves API
adaptation, and aligns behavior with Bukkit/Spigot implementations.

- implemented Paper-specific environment detection
- improved compatibility with Paper event handling
- ensured configuration behaves consistently across Paper builds
- prepared foundation for future cross-platform expansion

## [1.1.4] - 2025-11-24

fix(logging): prevent rapid duplicate log file generation, normalize variable and method names

- Prevents creation of multiple log files within a short interval by using a consistent startup timestamp.
- Standardizes variable and method names: `padZero` → `padZero`, `getTimestamp` → `getCurrentTimestamp`,
  `logSeparator` → `createLogSeparator`, etc.
- Improves readability and maintainability of logging and configuration utilities.

## [1.1.3] - 2025-11-23

fix(logging): Illegal debug log output

## [1.1.2] - 2025-11-21

fix(logging): ensure log4js flushes on exit

- Handle SIGINT, SIGTERM, and beforeExit events
- Prevent log loss when process exits
- Ensure dateFile appender directory exists

refactor(app): optimize authentication polling and service startup

- Replace recursive timeout with interval
- Add flag to avoid multiple service instances
- Simplify control flow and logging
