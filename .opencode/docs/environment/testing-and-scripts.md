<!-- split: none -->

# Tests and Scripts

The `tests/` and `scripts/` directories, the Vitest test runner, how tests are run and reported, and the rules every script follows.

## Tests

- Vitest is the test runner for every workspace. Do not add Jest, Mocha or another runner; mock with Vitest's own utilities (`vi`).
- Each workspace keeps its own `vitest.config.ts`, with an environment that matches the code it tests (`node` for server code, `jsdom` for code that needs a DOM).
- Use `vitest run` for one-shot runs (reports and CI); watch mode is for local development only.
- Unit tests stay in the workspace they cover and run with that workspace's `test` script.
- The functional suite lives in `apps/client/tests`, beside the app it covers, with shared helpers under `apps/client/tests/helpers/`.
- Test files are named `*.test.mts`.
- The root `package.json` exposes a `test` script that runs `turbo run test`, so every workspace's `test` script runs once. Tests are run through npm scripts, not ad-hoc commands.
- A test depends on neither an external network service nor state left by an earlier run, and uses no real credentials.
- Coverage output goes to `coverage/`, which is git-ignored. Test runs follow the log rules in `logging.md`.
- Report a test as passed only when it was executed in this task: give the command and its result counts.

## Scripts

- `scripts/` belongs to the deployment packer and the repository root, not to the workspace it serves (for example the deployment packer at `scripts/deployment.mts`).
- A script is invoked through an npm script in the root `package.json` (`npm run deployment` forwards to `scripts/deployment.mts`).
- Prefer Node.js (`.mjs`) or TypeScript run with `tsx`, so a script runs unchanged on Windows and Linux.
- Script names are kebab-case and say what they do.
- A script prints what it did, exits non-zero on failure, and reads configuration from the environment.
- A script never contains secrets, never touches `.env` files, never runs destructive git commands, and never deletes files outside a temporary directory it created.
