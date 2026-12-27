# Contributing to Mcbbsmis

Mcbbsmis is a message synchronization and interaction service between Minecraft Bedrock Edition and BiliBili live rooms. It is built exclusively for Minecraft Bedrock Edition clients; Minecraft Java Edition clients are not supported.

Thank you for considering a contribution. This guide explains how to set up the project, the conventions used in this repository and how to submit changes.

## Requirements

- Node.js 26 or newer
- npm 11 or newer

## Setup

Install dependencies from the repository root:

```bash
npm install
```

The root workspace provides these scripts:

| Script               | Description                                     |
| -------------------- | ----------------------------------------------- |
| `npm run dev`        | Start the server and client in development mode |
| `npm run config`     | Start the configuration panel                   |
| `npm run build`      | Build all workspaces                            |
| `npm run start`      | Start the built application                     |
| `npm run lint`       | Run ESLint across the repository                |
| `npm run typecheck`  | Run TypeScript type checking                    |
| `npm run test`       | Run the Vitest test suites                      |
| `npm run typedoc`    | Generate TypeDoc documentation                  |
| `npm run deployment` | Build the production deployment package         |
| `npm run clean`      | Clean generated build outputs                   |

## Monorepo Layout

- `apps/server` — server, plugin loader, Minecraft/BiliBili integrations and configuration API
- `apps/client` — configuration panel web client
- `apps/plugin-sdk` — plugin SDK package and example plugin
- `packages/typescript-config` — shared TypeScript configuration presets

## Contribution Workflow

1. Fork the repository.
2. Create a branch from `develop`, which is the default branch.
3. Make focused changes that address one concern.
4. Add or update tests for your change.
5. Run the checks from the repository root:

   ```bash
   npm run lint
   npm run typecheck
   npm run test
   ```

6. Open a pull request against `develop` with a clear description of the change and how it was verified.

## Coding Conventions

- Use TypeScript for all source and test files.
- Prefer top-level `function` declarations; use arrow functions only as callbacks.
- Do not use `eslint-disable` comments.
- Do not use runtime `undefined` literals; use `void 0` instead. Type annotations may still use `undefined`.
- Localize `LOGGER` messages through language keys instead of hardcoding strings. Server logging keys start at `#100`; language JSON files keep the `#NNN` key form, while call sites pass unprefixed keys to `translate`.
- Keep `tiny-bilibili-ws` pinned to the exact version `1.0.2`.
- Do not commit generated caches or build outputs such as `build/`, `lib/`, `.next/` and `.vitest/`.

## Security

Please do not report security vulnerabilities through public issues. See [SECURITY.md](SECURITY.md) and use GitHub private vulnerability reporting through [Report a vulnerability](https://github.com/lZiMUl/Mcbbsmis/security/advisories/new).
