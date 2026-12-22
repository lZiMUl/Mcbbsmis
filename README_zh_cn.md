# Mcbbsmis

Minecraft 与 BiliBili 直播间消息同步与互动服务：将直播间事件转发到 Minecraft，并通过聊天命令发送弹幕、管理配置、关键词和插件。

[English](README.md) | 简体中文

## 项目状态

[![BiliBili](https://img.shields.io/badge/BiliBili-lZiMUl-red?logo=bilibili)](https://space.bilibili.com/291883246)
[![Npm](https://img.shields.io/npm/v/mcbbsmis.svg?label=Npm&logo=npm)](https://www.npmjs.com/package/mcbbsmis)
[![Snyk](https://snyk.io/advisor/npm-package/mcbbsmis/badge.svg?label=Package%20Health)](https://snyk.io/advisor/npm-package/mcbbsmis)
[![Github Issues](https://img.shields.io/github/issues/lZiMUl/Mcbbsmis?label=Issues&logo=github)](https://github.com/lZiMUl/Mcbbsmis/issues)
[![Github Forks](https://img.shields.io/github/forks/lZiMUl/Mcbbsmis?label=Forks&logo=github)](https://github.com/lZiMUl/Mcbbsmis/network/members)
[![Github Stars](https://img.shields.io/github/stars/lZiMUl/Mcbbsmis?label=Stars&logo=github)](https://github.com/lZiMUl/Mcbbsmis/stargazers)
[![Github License](https://img.shields.io/github/license/lZiMUl/Mcbbsmis?label=License&logo=github)](https://github.com/lZiMUl/Mcbbsmis/blob/main/License)

## 特别鸣谢所有测试人员

- [![BiliBili](https://img.shields.io/badge/BiliBili-七年粉少的骥骥-FF8C00?logo=bilibili)](https://space.bilibili.com/346687561)
- [![BiliBili](https://img.shields.io/badge/BiliBili-教科书式帕琪-FF8C00?logo=bilibili)](https://space.bilibili.com/30937919)
- [![BiliBili](https://img.shields.io/badge/BiliBili-F小冷-FF8C00?logo=bilibili)](https://space.bilibili.com/327286261)
- [![BiliBili](https://img.shields.io/badge/BiliBili---艾尔文---FF8C00?logo=bilibili)](https://space.bilibili.com/1236000825)

### 期待您的加入测试

## 环境要求

- Node.js 26 或更高版本
- npm 11 或更高版本

## 使用教程

1. 选择以下任一方式安装并启动 Mcbbsmis：
   - 全局安装：执行 `npm install -g mcbbsmis`，然后使用 `mcbbsmis` 启动服务，或使用 `mcbbsmis config` 启动配置面板。
   - 源码运行：执行 `npm install`，然后使用 `npm run start` 启动服务，或使用 `npm run config` 启动配置面板。
2. 进入 Minecraft 存档（需开启作弊），打开聊天栏，粘贴连接命令并回车。
3. 输入 `$send 消息` 发送弹幕。
4. 打开 BiliBili 并进入你的直播间查看弹幕。
5. 如遇错误，请在 GitHub 提交问题：[报告问题](https://github.com/lZiMUl/Mcbbsmis/issues)。
6. 教程完毕。

## 基本命令

- `$help`：显示帮助。
- `$send 消息`：发送弹幕。
- `$config <danmaku|user|alias> <add|remove|list> [内容]`：管理弹幕黑名单、用户黑名单和命令别名。
- `$keyword <add|remove|list> [内容]`：管理关键词触发事件。
- `$plugin <reload|list|disabled <name>|enabled <name>>`：管理插件。
- 内置别名：`$h`/`$s`/`$c`/`$k`/`$p`；自定义别名通过 `$config alias <add|remove|list>` 管理（最多 5 个）。

## 插件

插件放在用户插件目录 `~/.local/share/mcbbsmis/plugins` 下（Windows：`%USERPROFILE%\.local\share\mcbbsmis\plugins`；支持嵌套目录），加载器会递归查找每个插件目录中的 `manifest.json`。`manifest.json` 需要包含 `name`（string）、`description`（string）、`version`（number[]），入口默认 `index.ts`，可通过 `entry` 覆盖。插件使用 TypeScript 编写，无需构建步骤即可直接加载；使用 `enum` 等不可擦除 TypeScript 语法的插件会通过 `jiti` 转换。插件开发使用 `@lzimul/mcbbsmis-plugin-sdk` SDK（提供 `Plugin` 基类与插件类型契约），完整示例见 [`apps/plugin-sdk/example`](apps/plugin-sdk/example)。插件可使用 `onLoad`、`onEnable`、`onDisable`、`onUnload` 生命周期，并通过 `context.tools`、`context.intercept`、`context.danmaku`、`context.configs` 扩展能力。`context.danmaku.on` 收到的弹幕已通过配置的弹幕黑名单和用户黑名单，服务启动时和 `$plugin reload` 后都会记录已加载的插件，详见 [`apps/plugin-sdk/example/README.md`](apps/plugin-sdk/example/README.md)。
