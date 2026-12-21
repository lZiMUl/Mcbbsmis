# Mcbbsmis Server

`apps/server` 是 Mcbbsmis 的服务端工作区，负责 Minecraft 与 Bilibili 直播间的消息同步、配置面板 API、聊天命令和插件运行时。

## 目录结构

- `src/index.ts`：服务端入口，解析启动参数并启动 WebSocket 服务或配置面板 Web 服务。
- `src/service/`：核心服务，包括 Minecraft、Bilibili、WebSocket、配置面板、插件加载和黑名单服务。
- `src/service/minecraft/`：Minecraft 聊天命令解析与命令处理器（`help`、`send`、`config`、`keyword`、`plugin`）。
- `src/service/plugin/`：插件发现、manifest 解析、模块加载、状态存储与插件配置 API。
- `src/router/api/`：配置面板使用的 HTTP API 路由。
- `src/interfaces/`、`src/types/`、`src/enums/`：接口、类型和枚举定义。
- `lang/`：服务端多语言文案。
- `proto/`：Bilibili 互动事件 protobuf 定义。
- `tests/`：Vitest 测试。

运行时目录位于项目根目录：

- `config/`：配置档案、cookies、`plugins.json`、`blacklist.json` 等运行时配置。
- `plugins/`：插件目录，详见项目根目录 `plugins/README.md`。

## 脚本

在项目根目录执行：

- `npm run dev --workspace apps/server`：启动配置面板模式（等价于 `config`）。
- `npm run config --workspace apps/server`：启动配置面板模式。
- `npm run build --workspace apps/server`：编译 TypeScript 到 `build/`。
- `npm run start --workspace apps/server`：启动服务端（`node .`）。
- `npm run test --workspace apps/server`：运行 Vitest 测试。
- `npm run typecheck --workspace apps/server`：执行类型检查。
- `npm run lint --workspace apps/server`：执行 ESLint。
- `npm run typedoc --workspace apps/server`：生成 TypeDoc 文档。

## 聊天命令

- `$help`：显示可用命令。
- `$send <消息>`：发送弹幕到直播间。
- `$config <danmaku|user|alias> <add|remove|list> [内容]`：管理弹幕黑名单、用户黑名单和命令别名。
- `$keyword <add|remove|list> [内容]`：管理关键词触发事件（关键词匹配弹幕时向插件派发事件）。
- `$plugin <reload|list|disabled <name>|enabled <name>>`：管理插件。
- 内置别名：`$h`=`$help`、`$s`=`$send`、`$c`=`$config`、`$k`=`$keyword`、`$p`=`$plugin`；自定义别名通过 `$config alias <add|remove|list>` 管理（最多 5 个），例如 `$config alias add send oo` 后可使用 `$oo 你好`。

## 插件与配置面板

插件放在项目根目录 `plugins/` 下，每个插件使用 `manifest.json`（必填 `name`、`description`、`version`，入口默认 `index.ts`，可用 `entry` 覆盖）。插件使用 TypeScript 编写，由 Node 原生类型剥离直接加载。插件上下文提供 `context.tools`、`context.intercept`、`context.danmaku` 和 `context.configs`，详见项目根目录 `plugins/README.md`。

配置面板客户端位于 `apps/client` 工作区，通过服务端配置面板模式提供的 API 读取和修改配置。
