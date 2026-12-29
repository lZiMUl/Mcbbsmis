# Mcbbsmis Panel

`apps/panel` is the configuration panel workspace for Mcbbsmis. It is built with Next.js App Router, React, and TypeScript, and reads and updates configuration through the core configuration panel API.

## Project Structure

- `src/app/`: Next.js App Router layout and page entry.
- `src/components/`: configuration panel and configuration card components.
- `src/interfaces/`, `src/types/`: interfaces and type definitions.
- `src/utils/`: internationalization (`i18nUtils.ts`), logging (`loggerUtils.ts`), and configuration panel loading/payload helpers.
- `src/scss/`: stylesheets.
- `tests/`: Vitest tests.

## Scripts

Run these from the repository root:

- `npm run dev --workspace apps/panel`: start the Next.js development server.
- `npm run build --workspace apps/panel`: create a production build.
- `npm run config --workspace apps/panel`: start the production server (`next start`, after `build`).
- `npm run test --workspace apps/panel`: run Vitest tests.
- `npm run typecheck --workspace apps/panel`: run the TypeScript type checker.
- `npm run lint --workspace apps/panel`: run ESLint.
- `npm run typedoc --workspace apps/panel`: generate TypeDoc documentation.

The root `npm run config` starts the configuration panel together with the core in `--configure-panel` mode.

## API Proxy

The panel sends requests to `/api/*` on its own origin, and `next.config.ts` rewrites them to the core API. The default core API origin is `http://127.0.0.1:5701` (the core's `--configure-panel` web service binds to loopback on the configured profile port + 1, default `5700 + 1`). The panel auto-open URL follows the configured host: `0.0.0.0` and loopback addresses open `http://127.0.0.1:3000`, any other IP opens `http://<ip>:3000`. The proxy forwards the original panel host in `x-forwarded-host` so the core accepts same-origin requests opened via a LAN IP.

- `MCBBSMIS_API_ORIGIN`: override the core API origin.

## Internationalization

The panel has no local language folder and does not depend on a client-side i18n library. All translations come from the core's `/api/locale` endpoint:

- `I18nUtils.applyLanguage(language, messages)` stores the messages returned by `/api/locale` (unprefixed keys such as `title`, `save-configuration`, and the panel logger keys `100`–`106`); changing the language fetches `/api/locale?language=<code>` and applies the response.
- `I18nUtils.translate(key)` looks up a key in the active messages and returns the key itself when no message is available; there is no bundled local fallback.
- Core language files keep the `#` prefix in their JSON keys, but `/api/locale` strips it, so panel call sites pass unprefixed keys.

## Logging

When running in the Node.js runtime, the panel writes logs to the console and to `~/.local/state/mcbbsmis/logs/` by default, creating one `mcbbsmis.panel-<timestamp>.log` file per process start, using the same readable text format as the console. In the browser the logger only writes to the console. Panel LOGGER messages are localized through `I18nUtils.translate` using keys `100`–`106` from `/api/locale`.

- `LOG_DIR`: override the panel log directory (resolved from the current working directory when relative).
- `LOG_LEVEL`: override the panel log level (default `info`).
