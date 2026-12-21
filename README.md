# Mcbbsmis

A message synchronization and interaction service between Minecraft and BiliBili live rooms: it forwards live room events to Minecraft and lets you send danmaku and manage configuration, keywords and plugins through chat commands.

English | [简体中文](README_zh_cn.md)

## Project Status

[![BiliBili](https://img.shields.io/badge/BiliBili-lZiMUl-red?logo=bilibili)](https://space.bilibili.com/291883246)
[![Npm](https://img.shields.io/npm/v/mcbbsmis.svg?label=Npm&logo=npm)](https://www.npmjs.com/package/mcbbsmis)
[![Snyk](https://snyk.io/advisor/npm-package/mcbbsmis/badge.svg?label=Package%20Health)](https://snyk.io/advisor/npm-package/mcbbsmis)
[![Github Issues](https://img.shields.io/github/issues/lZiMUl/Mcbbsmis?label=Issues&logo=github)](https://github.com/lZiMUl/Mcbbsmis/issues)
[![Github Forks](https://img.shields.io/github/forks/lZiMUl/Mcbbsmis?label=Forks&logo=github)](https://github.com/lZiMUl/Mcbbsmis/network/members)
[![Github Stars](https://img.shields.io/github/stars/lZiMUl/Mcbbsmis?label=Stars&logo=github)](https://github.com/lZiMUl/Mcbbsmis/stargazers)
[![Github License](https://img.shields.io/github/license/lZiMUl/Mcbbsmis?label=License&logo=github)](https://github.com/lZiMUl/Mcbbsmis/blob/main/License)

## Special Thanks to All Testers

- [![BiliBili](https://img.shields.io/badge/BiliBili-七年粉少的骥骥-FF8C00?logo=bilibili)](https://space.bilibili.com/346687561)
- [![BiliBili](https://img.shields.io/badge/BiliBili-教科书式帕琪-FF8C00?logo=bilibili)](https://space.bilibili.com/30937919)
- [![BiliBili](https://img.shields.io/badge/BiliBili-F小冷-FF8C00?logo=bilibili)](https://space.bilibili.com/327286261)
- [![BiliBili](https://img.shields.io/badge/BiliBili---艾尔文---FF8C00?logo=bilibili)](https://space.bilibili.com/1236000825)

### Join us in testing

## Requirements

- Node.js 26 or newer
- npm 11 or newer

## Getting Started

1. Install and start Mcbbsmis with one of the following methods:
   - Global install: run `npm install -g mcbbsmis`, then use `mcbbsmis` to start the service or `mcbbsmis config` to start the configuration panel.
   - From source: run `npm install`, then use `npm run start` to start the service or `npm run config` to start the configuration panel.
2. Enter a Minecraft world (cheats must be enabled), open chat, paste the connection command and press Enter.
3. Type `$send <message>` to send a danmaku.
4. Open BiliBili and enter your live room to view the danmaku.
5. If you encounter an error, report it on GitHub: [Report an issue](https://github.com/lZiMUl/Mcbbsmis/issues).
6. You're all set.

## Basic Commands

- `$help`: show help.
- `$send <message>`: send a danmaku.
- `$config <danmaku|user|alias> <add|remove|list> [value]`: manage the danmaku blacklist, user blacklist and command aliases.
- `$keyword <add|remove|list> [value]`: manage keyword-triggered events.
- `$plugin <reload|list|disabled <name>|enabled <name>>`: manage plugins.
- Built-in aliases: `$h`/`$s`/`$c`/`$k`/`$p`; custom aliases are managed with `$config alias <add|remove|list>` (up to 5).

## Plugins

Plugins live in the user plugin directory `~/.local/share/mcbbsmis/plugins` (Windows: `%USERPROFILE%\.local\share\mcbbsmis\plugins`; nested directories are supported), and the loader recursively discovers each plugin's `manifest.json`. `manifest.json` requires `name` (string), `description` (string) and `version` (number[]); the entry defaults to `index.ts` and can be overridden with `entry`. Plugins are written in TypeScript and loaded directly without a build step; plugins that use non-erasable TypeScript syntax such as `enum` are transformed with `jiti`. Plugin authoring uses the `@lzimul/mcbbsmis-plugin-sdk` SDK, which provides the `Plugin` base class and plugin contracts; a complete example lives in [`apps/plugin-sdk/example`](apps/plugin-sdk/example). Plugins can use the `onLoad`, `onEnable`, `onDisable` and `onUnload` lifecycle hooks and extend capabilities through `context.tools`, `context.intercept`, `context.danmaku` and `context.configs`. Incoming danmaku delivered to `context.danmaku.on` has already passed the configured danmaku and user blacklists, and loaded plugins are logged at startup and after `$plugin reload`. See [`apps/plugin-sdk/example/README.md`](apps/plugin-sdk/example/README.md) for details.
