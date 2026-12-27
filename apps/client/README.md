# Mcbbsmis Client

`apps/client` is the configuration panel workspace for Mcbbsmis. It is built with Next.js App Router, React, and TypeScript, and reads and updates configuration through the server configuration panel API.

## Project Structure

- `src/app/`: Next.js App Router layout and page entry.
- `src/components/`: configuration panel and configuration card components.
- `src/interfaces/`, `src/types/`: interfaces and type definitions.
- `src/utils/`: internationalization (`i18nUtils.ts`), logging (`loggerUtils.ts`), and configuration panel loading/payload helpers.
- `src/scss/`: stylesheets.
- `tests/`: Vitest tests.

## Scripts

Run these from the repository root:

- `npm run dev --workspace apps/client`: start the Next.js development server.
- `npm run build --workspace apps/client`: create a production build.
- `npm run config --workspace apps/client`: start the production server (`next start`, after `build`).
- `npm run test --workspace apps/client`: run Vitest tests.
- `npm run typecheck --workspace apps/client`: run the TypeScript type checker.
- `npm run lint --workspace apps/client`: run ESLint.
- `npm run typedoc --workspace apps/client`: generate TypeDoc documentation.

The root `npm run config` starts the configuration panel together with the server in `--configure-panel` mode.

## API Proxy

The client sends requests to `/api/*` on its own origin, and `next.config.ts` rewrites them to the server API. The default server API origin is `http://127.0.0.1:5701` (the server's `--configure-panel` web service binds to loopback on the configured profile port + 1, default `5700 + 1`).

- `MCBBSMIS_API_ORIGIN`: override the server API origin.

## Internationalization

The client has no local language folder and does not depend on a client-side i18n library. All translations come from the server's `/api/locale` endpoint:

- `I18nUtils.applyLanguage(language, messages)` stores the messages returned by `/api/locale` (unprefixed keys such as `title`, `save-configuration`, and the client logger keys `100`–`106`); changing the language fetches `/api/locale?language=<code>` and applies the response.
- `I18nUtils.translate(key)` looks up a key in the active messages and returns the key itself when no message is available; there is no bundled local fallback.
- Server language files keep the `#` prefix in their JSON keys, but `/api/locale` strips it, so client call sites pass unprefixed keys.

## Logging

When running in the Node.js runtime, the client writes structured logs to the console and to `~/.local/state/mcbbsmis/logs/` by default, creating one `mcbbsmis.client-<timestamp>.log` file per process start. In the browser the logger only writes to the console. Client LOGGER messages are localized through `I18nUtils.translate` using keys `100`–`106` from `/api/locale`.

- `LOG_DIR`: override the client log directory (resolved from the current working directory when relative).
- `LOG_LEVEL`: override the client log level (default `info`).
