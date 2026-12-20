<!-- split: none -->

# Stack and Framework Applicability

The fixed test runner and logger, and which framework-specific rules apply: Next.js rules only when the project actually uses Next.js.

## Fixed Choices

- Tests use Vitest in every workspace and in `tests/`; see `testing-and-scripts.md`.
- Logging uses Pino in every workspace that writes logs; see `logging.md`.
- These choices do not depend on the framework.

## Framework-Specific Rules

Framework-specific rules apply only when the project really uses that framework. Check before following one.

- A workspace uses Next.js when its `package.json` lists `next` as a dependency. Check each workspace separately: the front end may use it while the Koa back end never does.
- Re-check `package.json` when a task adds or removes the framework.

### When Next.js Is Not Used

If no workspace lists `next`, ignore every Next.js-specific item and do not add one:

- The Next.js blocks in `AGENTS.md` (`nextjs-agent-rules`, `nextjs-agent-feedback`) and the commands they ask for. Leave the blocks as they are; they are tool-generated.
- `next.config.*` settings.
- The Next.js ESLint packages and rules (`eslint-config-next`, `@next/eslint-plugin-next`).
- The `next-env.d.ts` exception in `typescript/type-extraction.md`.
- Next.js bundling settings for Pino (such as `serverExternalPackages`).

Do not report the absence of Next.js as a missing requirement.

### When Next.js Is Used

- The Next.js rules apply to the workspaces that list `next`, and to no other workspace.
- Pino runs in server-side code only (route handlers, server actions and the like), never in browser code.
- Bundling Pino may need a Next.js configuration entry that keeps it out of the bundle; check the documentation for the installed Next.js version before adding one.
