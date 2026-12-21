# Mcbbsmis

## Minecraft Connect Bind BiliBili Sync Message Interaction Service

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

#### 期待您的加入测试

### 使用教程

- 1.终端输入以下命令来启动 Mcbbsmis 服务。
  - 1.1 第一次启动
  ```bash
  npm run start
  ```
  - 1.2 启动配置面板
  ```bash
  npm run config
  ```
- 4.进入 [Minecraft] 进入存档 <前提: 必须打开作弊功能> 打开聊天栏粘贴连接命令回车。
- 5.输入发送弹幕命令 [$send 消息]。
- 6.打开BiliBili并进入您的直播间查看弹幕即可。
- 7.如有错误，请在Github上提出问题即可 [報告問題傳送門](https://github.com/lZiMUl/Mcbbsmis/issues)。
- 8.教程完毕。
  </Br>

### 基本命令

- 1.帮助助手命令: $help 帮助
- 2.发送弹幕命令: $send 消息
- 3.设置配置命令: $config <danmaku|user|alias> <add|remove|list> [内容]
- 4.关键词命令: $keyword <add|remove|list> [内容]
- 5.公开插件命令: $plugin <reload|list|disabled <name>|enabled <name>>
- 6.内置别名: $h/$s/$c/$k/$p，自定义别名: $config alias <add|remove|list>（最多 5 个）

### 插件

插件放在项目根目录的 `plugins` 目录（支持嵌套目录），加载器会自动递归查找所有 `manifest.json`。插件 `manifest.json` 需要包含 `name`（string）、`description`（string）、`version`（number[]），可通过 `onLoad`、`onEnable`、`onDisable`、`onUnload` 生命周期以及 `context.tools` 注册工具；详见 `plugins/README.md`。
