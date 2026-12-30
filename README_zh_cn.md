# Mcbbsmis

Minecraft 与 BiliBili 直播间消息同步与互动服务：将直播间事件转发到 Minecraft，并通过聊天命令发送弹幕、管理配置、关键词和插件。

专为 Minecraft 基岩版客户端打造，不支持 Minecraft Java 版客户端。

[English](README.md) | 简体中文

## 项目状态

[![BiliBili](https://img.shields.io/badge/BiliBili-lZiMUl-red?logo=bilibili)](https://space.bilibili.com/291883246)
[![Npm](https://img.shields.io/npm/v/mcbbsmis.svg?label=Npm&logo=npm)](https://www.npmjs.com/package/mcbbsmis)
[![Snyk](https://snyk.io/advisor/npm-package/mcbbsmis/badge.svg?label=Package%20Health)](https://snyk.io/advisor/npm-package/mcbbsmis)
[![Github Issues](https://img.shields.io/github/issues/lZiMUl/Mcbbsmis?label=Issues&logo=github)](https://github.com/lZiMUl/Mcbbsmis/issues)
[![Github Forks](https://img.shields.io/github/forks/lZiMUl/Mcbbsmis?label=Forks&logo=github)](https://github.com/lZiMUl/Mcbbsmis/network/members)
[![Github Stars](https://img.shields.io/github/stars/lZiMUl/Mcbbsmis?label=Stars&logo=github)](https://github.com/lZiMUl/Mcbbsmis/stargazers)
[![Github License](https://img.shields.io/github/license/lZiMUl/Mcbbsmis?label=License&logo=github)](https://github.com/lZiMUl/Mcbbsmis/blob/main/LICENSE)

## 特别鸣谢所有测试人员

- [![BiliBili](https://img.shields.io/badge/BiliBili-七年粉少的骥骥-FF8C00?logo=bilibili)](https://space.bilibili.com/346687561)
- [![BiliBili](https://img.shields.io/badge/BiliBili-教科书式帕琪-FF8C00?logo=bilibili)](https://space.bilibili.com/30937919)
- [![BiliBili](https://img.shields.io/badge/BiliBili-F小冷-FF8C00?logo=bilibili)](https://space.bilibili.com/327286261)
- [![BiliBili](https://img.shields.io/badge/BiliBili---艾尔文---FF8C00?logo=bilibili)](https://space.bilibili.com/1236000825)

## 环境要求

- Node.js 26 或更高版本
- npm 11 或更高版本

## 使用教程

1. 选择以下任一方式安装并启动 Mcbbsmis：
   - 全局安装：执行 `npm install -g mcbbsmis`，然后使用 `mcbbsmis` 启动服务，或使用 `mcbbsmis config` 启动配置面板。
   - 源码运行：执行 `npm install`，然后使用 `npm run start` 启动服务，或使用 `npm run config` 启动配置面板（核心 API 与 Next.js 面板）。
2. 进入 Minecraft 存档（需开启作弊），打开聊天栏，粘贴连接命令并回车。
3. 输入 `$send <消息>` 发送弹幕。
4. 打开 BiliBili 并进入你的直播间查看弹幕。
5. 如遇错误，请在 GitHub 提交问题：[报告问题](https://github.com/lZiMUl/Mcbbsmis/issues)。

## 工作区结构

本仓库是使用 npm workspaces 与 Turborepo 管理的 monorepo：

- `apps/core`：核心运行时，负责 Minecraft 与 BiliBili 消息同步、聊天命令、配置面板 API 以及插件加载与运行。
- `apps/panel`：Next.js 配置面板（React + TypeScript）。
- `apps/plugin-sdk`：插件 SDK（`@lzimul/mcbbsmis-plugin-sdk`），完整插件示例位于 `apps/plugin-sdk/example`。
- `packages/typescript-config`：共享 TypeScript 配置。

可在仓库根目录运行工作区级脚本：`npm run dev`、`npm run config`、`npm run build`、`npm run start`、`npm run lint`、`npm run typecheck`、`npm run test`、`npm run typedoc`、`npm run deployment`。各工作区的专用脚本见对应 README。

## 文档

- [核心](apps/core/README.md)
- [配置面板](apps/panel/README.md)
- [插件 SDK](apps/plugin-sdk/README.md)
- [插件开发指南与示例](apps/plugin-sdk/example/README.md)

## 基本命令

- `$help`：显示可用命令。
- `$send <消息>`：发送弹幕。
- `$config <danmaku|user|alias> <add|remove|list> [内容]`：管理弹幕黑名单、用户黑名单和命令别名。
- `$keyword <add|remove|list> [内容]`：管理关键词触发事件。
- `$plugin <reload|list|disabled <name>|enabled <name>>`：管理插件。
- 内置别名：`$h` = `$help`、`$s` = `$send`、`$c` = `$config`、`$k` = `$keyword`、`$p` = `$plugin`；自定义别名通过 `$config alias <add|remove|list>` 管理（最多 5 个）。

游戏内 `$help` 的内置命令使用统一的 `$命令 <用法> - 描述` 格式，例如：

```text
$help - 显示帮助
$send <内容> - 发送弹幕
$config <danmaku | user | alias> <add | remove | list> [内容] - 配置命令
$keyword <add | remove | list> [内容] - 关键词命令
$plugin <reload | list | disabled <name> | enabled <name>> - 插件命令
内置别名：$h=$help, $s=$send, $c=$config, $k=$keyword, $p=$plugin
```

插件注册的自定义命令排列在内置命令之后，以非粗体显示为 `$命令 - (插件@版本) [描述]`。

## 插件

插件放在用户插件目录 `~/.local/share/mcbbsmis/plugins` 下（Windows：`%USERPROFILE%\.local\share\mcbbsmis\plugins`；支持嵌套目录），加载器会递归查找每个插件目录中的 `manifest.json`。`manifest.json` 需要包含 `id`（唯一标识，仅用于检测重复插件，允许字母、数字、`.`、`_`、`-`）、`name`（唯一展示名，同时是宿主侧标识）、`description`（string）、`version`（非空 number 数组）；`id` 与 `name` 分别按忽略大小写去重；入口默认 `index.ts`，可通过 `entry` 覆盖。插件使用 TypeScript 编写，无需构建步骤即可直接加载；使用 `enum` 等不可擦除 TypeScript 语法的插件会通过 `jiti` 转换。

插件开发使用 `@lzimul/mcbbsmis-plugin-sdk` SDK：`Plugin` 是运行时基类，`IPlugin` 是插件契约接口。完整示例见 [`apps/plugin-sdk/example`](apps/plugin-sdk/example)。插件可使用 `onLoad`、`onEnable`、`onDisable`、`onUnload` 生命周期，并通过 `context.info`、`context.path`、`context.system`（`logger`、`config`）、`context.tools`、`context.intercept`、`context.message`（`danmaku`、`chat`）、`context.command` 扩展能力。插件命令通过 `new Command('name').description(...).version([...]).option(...).execute(...)` 声明；子命令只能写在 `commandGroup(name, description, (group) => { ... })` 回调中，回调里的 `group` 提供 `subCommand(name, description, handler?)`、`description(...)`、`execute(...)` 及嵌套 `commandGroup(...)` 方法，并通过 `register(context)` 注册、`unregister(context)` 注销；保留命令名（`help`、`send`、`config`、`keyword`、`plugin` 以及别名 `h`、`s`、`c`、`k`、`p`）会被拒绝，仅该插件加载失败，不会终止服务。`context.message.danmaku.on` 收到的弹幕已通过配置的弹幕黑名单和用户黑名单；插件生命周期操作按顺序串行执行，生命周期钩子超时时间为 10 秒，重载插件时会清理模块缓存；服务启动时和 `$plugin reload` 后都会记录已加载的插件。详见 [`apps/plugin-sdk/example/README.md`](apps/plugin-sdk/example/README.md)。

## 本地化

核心消息和配置面板支持七种语言（`de_DE`、`en_US`、`fr_FR`、`ja_JP`、`ru_RU`、`zh_CN`、`zh_TW`）。翻译文件位于 `apps/core/lang/`，其 JSON 键保留 `#` 前缀（`#-1`、`#0`–`#80`（存在空缺）、`#100`–`#169`、`#30000`–`#30024`）；调用处传入不带 `#` 的键（例如 `Config.LANGUAGE.translate('30000')`），由语言加载器统一补上前缀。配置面板没有本地语言文件夹，也不引入客户端 i18n 依赖，其界面文案和面板 LOGGER 消息（`100`–`106`）均从核心 `/api/locale` 接口获取。

## 配置与数据

运行时数据位于用户主目录下：

- `~/.config/mcbbsmis/`：配置档案（`profiles.json`、`profiles/`）、cookies、`plugins.json`、`blacklist.json`、`keywords.json` 和 `aliases.json`。
- `~/.local/share/mcbbsmis/plugins/`：运行时插件目录。
- `~/.local/state/mcbbsmis/logs/`：核心与面板日志文件。核心日志异步写入并按大小轮转（默认每文件 10 MiB，最多保留 5 个归档）；面板每次启动写入一个日志文件。

`LOG_DIR`、`LOG_LEVEL`、`LOG_MAX_SIZE_BYTES`、`LOG_MAX_FILES`、`MCBBSMIS_PANEL_URL`、`MCBBSMIS_WEB_HOST`、`MCBBSMIS_API_ORIGIN` 可覆盖日志、面板 URL、配置面板 API 监听与代理相关设置。配置面板模式下，面板自动打开 URL 跟随所配置的主机（`0.0.0.0` 与回环地址打开 `http://127.0.0.1:3000`，其他 IP 打开 `http://<ip>:3000`），除非设置了 `MCBBSMIS_PANEL_URL`；核心 API 仅监听回环地址，非回环主机配置会发出警告并回退到 `127.0.0.1`。详见[核心](apps/core/README.md)与[配置面板](apps/panel/README.md) README。
