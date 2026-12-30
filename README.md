# Mcbbsmis

A message synchronization and interaction service between Minecraft and BiliBili live rooms: it forwards live room events to Minecraft and lets you send danmaku and manage configuration, keywords and plugins through chat commands.

Built exclusively for Minecraft Bedrock Edition clients; Minecraft Java Edition clients are not supported.

English | [简体中文](README_zh_cn.md)

## Project Status

[![BiliBili](https://img.shields.io/badge/BiliBili-lZiMUl-red?logo=bilibili)](https://space.bilibili.com/291883246)
[![Npm](https://img.shields.io/npm/v/mcbbsmis.svg?label=Npm&logo=npm)](https://www.npmjs.com/package/mcbbsmis)
[![Snyk](https://snyk.io/advisor/npm-package/mcbbsmis/badge.svg?label=Package%20Health)](https://snyk.io/advisor/npm-package/mcbbsmis)
[![Github Issues](https://img.shields.io/github/issues/lZiMUl/Mcbbsmis?label=Issues&logo=github)](https://github.com/lZiMUl/Mcbbsmis/issues)
[![Github Forks](https://img.shields.io/github/forks/lZiMUl/Mcbbsmis?label=Forks&logo=github)](https://github.com/lZiMUl/Mcbbsmis/network/members)
[![Github Stars](https://img.shields.io/github/stars/lZiMUl/Mcbbsmis?label=Stars&logo=github)](https://github.com/lZiMUl/Mcbbsmis/stargazers)
[![Github License](https://img.shields.io/github/license/lZiMUl/Mcbbsmis?label=License&logo=github)](https://github.com/lZiMUl/Mcbbsmis/blob/main/LICENSE)

## Special Thanks to All Testers

- [![BiliBili](https://img.shields.io/badge/BiliBili-七年粉少的骥骥-FF8C00?logo=bilibili)](https://space.bilibili.com/346687561)
- [![BiliBili](https://img.shields.io/badge/BiliBili-教科书式帕琪-FF8C00?logo=bilibili)](https://space.bilibili.com/30937919)
- [![BiliBili](https://img.shields.io/badge/BiliBili-F小冷-FF8C00?logo=bilibili)](https://space.bilibili.com/327286261)
- [![BiliBili](https://img.shields.io/badge/BiliBili---艾尔文---FF8C00?logo=bilibili)](https://space.bilibili.com/1236000825)

## Requirements

- Node.js 26 or newer
- npm 11 or newer

## Getting Started

1. Install and start Mcbbsmis with one of the following methods:
   - Global install: run `npm install -g mcbbsmis`, then use `mcbbsmis` to start the service or `mcbbsmis config` to start the configuration panel.
   - From source: run `npm install`, then use `npm run start` to start the service or `npm run config` to start the configuration panel (core API and Next.js panel).
2. Enter a Minecraft world (cheats must be enabled), open chat, paste the connection command and press Enter.
3. Type `$send <message>` to send a danmaku.
4. Open BiliBili and enter your live room to view the danmaku.
5. If you encounter an error, report it on GitHub: [Report an issue](https://github.com/lZiMUl/Mcbbsmis/issues).

## Workspace Layout

This repository is an npm workspaces monorepo driven by Turborepo:

- `apps/core`: core runtime for Minecraft/BiliBili synchronization, chat commands, the configuration panel API, and plugin loading/runtime.
- `apps/panel`: Next.js configuration panel (React + TypeScript).
- `apps/plugin-sdk`: plugin SDK (`@lzimul/mcbbsmis-plugin-sdk`) and a complete plugin example in `apps/plugin-sdk/example`.
- `packages/typescript-config`: shared TypeScript configuration.

Run workspace-wide scripts from the repository root: `npm run dev`, `npm run config`, `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run typedoc` and `npm run deployment`. Workspace-specific scripts are documented in each workspace README.

## Documentation

- [Core](apps/core/README.md)
- [Configuration panel](apps/panel/README.md)
- [Plugin SDK](apps/plugin-sdk/README.md)
- [Plugin authoring guide and example](apps/plugin-sdk/example/README.md)

## Basic Commands

- `$help`: show available commands.
- `$send <message>`: send a danmaku.
- `$config <danmaku|user|alias> <add|remove|list> [value]`: manage the danmaku blacklist, user blacklist and command aliases.
- `$keyword <add|remove|list> [value]`: manage keyword-triggered events.
- `$plugin <reload|list|disabled <name>|enabled <name>>`: manage plugins.
- Built-in aliases: `$h` = `$help`, `$s` = `$send`, `$c` = `$config`, `$k` = `$keyword`, `$p` = `$plugin`. Custom aliases are managed with `$config alias <add|remove|list>` (up to 5).

In-game `$help` uses a unified `$command <usage> - description` format for built-in commands, for example:

```text
$help - show available commands
$send <message> - send a danmaku
$config <danmaku | user | alias> <add | remove | list> [value] - Config command
$keyword <add | remove | list> [value] - Keyword command
$plugin <reload | list | disabled <name> | enabled <name>> - Plugin command
Built-in aliases: $h=$help, $s=$send, $c=$config, $k=$keyword, $p=$plugin
```

Custom plugin commands are listed after the built-ins without bold as `$name - (plugin@version) [description]`.

## Plugins

Plugins live in the user plugin directory `~/.local/share/mcbbsmis/plugins` (Windows: `%USERPROFILE%\.local\share\mcbbsmis\plugins`; nested directories are supported), and the loader recursively discovers each plugin's `manifest.json`. `manifest.json` requires `id` (unique identifier used to detect duplicate plugins, letters, digits, `.`, `_` and `-`), `name` (unique display name and host-side identity), `description` (string) and `version` (non-empty number array); `id` and `name` are each deduplicated case-insensitively; the entry defaults to `index.ts` and can be overridden with `entry`. Plugins are written in TypeScript and loaded directly without a build step; plugins that use non-erasable TypeScript syntax such as `enum` are transformed with `jiti`.

Plugin authoring uses the `@lzimul/mcbbsmis-plugin-sdk` SDK: `Plugin` is a runtime base class and `IPlugin` is the plugin contract interface. A complete example lives in [`apps/plugin-sdk/example`](apps/plugin-sdk/example). Plugins can use the `onLoad`, `onEnable`, `onDisable` and `onUnload` lifecycle hooks and extend capabilities through `context.info`, `context.path`, `context.system` (`logger`, `config`), `context.tools`, `context.intercept`, `context.message` (`danmaku`, `chat`) and `context.command`. Plugin commands are declared with `new Command('name').description(...).version([...]).option(...).execute(...)`; subcommands are declared only inside `commandGroup(name, description, (group) => { ... })` callbacks, where `group` exposes `subCommand(name, description, handler?)`, `description(...)`, `execute(...)` and nested `commandGroup(...)` — and registered with `register(context)` (removed with `unregister(context)`); reserved command names (`help`, `send`, `config`, `keyword`, `plugin` and aliases `h`, `s`, `c`, `k`, `p`) are rejected, which marks only that plugin as failed without terminating the server. Incoming danmaku delivered to `context.message.danmaku.on` has already passed the configured danmaku and user blacklists. Plugin lifecycle operations are serialized, lifecycle hooks time out after 10 seconds, and plugin reloading clears module caches. Loaded plugins are logged at startup and after `$plugin reload`. See [`apps/plugin-sdk/example/README.md`](apps/plugin-sdk/example/README.md) for details.

## Localization

Core messages and the configuration panel support seven languages (`de_DE`, `en_US`, `fr_FR`, `ja_JP`, `ru_RU`, `zh_CN`, `zh_TW`). Translation files live in `apps/core/lang/`; their JSON keys keep the `#` prefix (`#-1`, `#0`–`#80` with gaps, `#100`–`#169`, `#30000`–`#30024`), while call sites pass keys without `#` (for example `Config.LANGUAGE.translate('30000')`) and the language loader adds the prefix. The configuration panel has no local language folder and no client-side i18n dependency; it loads UI strings and panel logger messages (`100`–`106`) from the core's `/api/locale` endpoint.

## Configuration and Data

Runtime data lives under the user home directory:

- `~/.config/mcbbsmis/`: profile configuration (`profiles.json`, `profiles/`), cookies, `plugins.json`, `blacklist.json`, `keywords.json` and `aliases.json`.
- `~/.local/share/mcbbsmis/plugins/`: runtime plugin directory.
- `~/.local/state/mcbbsmis/logs/`: core and panel log files. Core logs are written asynchronously and rotate (default 10 MiB per file, up to 5 archives); the panel writes one log file per start.

`LOG_DIR`, `LOG_LEVEL`, `LOG_MAX_SIZE_BYTES`, `LOG_MAX_FILES`, `MCBBSMIS_PANEL_URL`, `MCBBSMIS_WEB_HOST` and `MCBBSMIS_API_ORIGIN` override logging, panel URL, configuration panel API binding and proxy settings. In configuration panel mode the panel auto-open URL follows the configured host (`0.0.0.0` and loopback addresses open `http://127.0.0.1:3000`, any other IP opens `http://<ip>:3000`) unless `MCBBSMIS_PANEL_URL` is set, while the core API binds to loopback only; a non-loopback host falls back to `127.0.0.1` with a warning. See the [core](apps/core/README.md) and [panel](apps/panel/README.md) READMEs for details.
