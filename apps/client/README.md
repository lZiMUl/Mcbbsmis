# Mcbbsmis Client

`apps/client` 是 Mcbbsmis 的配置面板工作区，使用 Next.js App Router、React 和 TypeScript 实现，通过服务端配置面板 API 读取和修改配置。

## 目录结构

- `src/app/`：Next.js App Router 页面入口与布局。
- `src/components/`：配置面板与各配置卡片组件。
- `src/interfaces/`、`src/types/`：接口与类型定义。
- `src/utils/`：国际化与日志工具。
- `src/scss/`：样式文件。
- `tests/`：Vitest 测试。

## 脚本

在项目根目录执行：

- `npm run dev --workspace apps/client`：启动 Next.js 开发服务器。
- `npm run config --workspace apps/client`：启动配置面板开发模式。
- `npm run build --workspace apps/client`：创建生产构建。
- `npm run start --workspace apps/client`：启动生产服务器。
- `npm run test --workspace apps/client`：运行 Vitest 测试。
- `npm run typecheck --workspace apps/client`：执行 TypeScript 检查。
- `npm run lint --workspace apps/client`：执行 ESLint。
- `npm run typedoc --workspace apps/client`：生成 TypeDoc 文档。

## API 代理

客户端向自身源下的 `/api/*` 发起请求，并通过 `next.config.ts` 的 rewrites 代理到服务端 API。默认服务端 API 地址为 `http://127.0.0.1:5701`（服务端 `--configure-panel` 的 Web 服务端口）。

- `MCBBSMIS_API_ORIGIN`：覆盖服务端 API 地址。
- `MCBBSMIS_CLIENT_URL`：启动服务端 `--configure-panel` 时覆盖自动打开的面板地址（默认 `http://127.0.0.1:3000`）。
