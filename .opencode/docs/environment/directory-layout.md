<!-- split: none -->

# Directory Layout

Which directory holds what in this repository, and which of them are committed.

The repository root is the directory that holds the root `package.json` with `workspaces` and the `turbo.jsonc` task graph.

| Path                                                   | Holds                                                                                                             | Committed                   |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `.opencode/`                                           | The OpenCode baseline: the Orchestrator files (`orchestration/`) and the project rules (`docs/`)                  | Yes                         |
| `.agents/`                                             | The shared agent baseline specification, kept at the repository root                                              | Yes                         |
| `assets/`                                              | Raster design source (`assets/icons/logo.png`), never served — design source for the mark                         | Yes                         |
| `scripts/`                                             | The deployment packer (`scripts/deployment.mts`): `production/` copy and `production/deployment.tar.gz` archive   | Yes                         |
| `apps/client/`                                            | The Next.js application workspace (`@axon/client`): `src/`, `public/`, `tests/`, its configs                         | Yes                         |
| `packages/ui/`                                         | The vendored shadcn/ui primitives (`@axon/ui`), imported as `@axon/ui/<name>`                                     | Yes                         |
| `packages/typescript-config/`                          | The shared `tsconfig` presets (`@axon/typescript-config`)                                                         | Yes                         |
| `apps/client/src/interfaces/`, `src/types/`, `src/enums/` | Extracted declarations, see `typescript/type-extraction.md`                                                       | Yes                         |
| `apps/client/logs/`                                       | Log files written at runtime                                                                                      | Directory only (`.gitkeep`) |
| `apps/client/tests/`                                      | The functional suite and its helpers                                                                              | Yes                         |
| `production/` (holds the archive), `deployment.tar.gz` | Deployment staging: the copy plus the produced archive `deployment.tar.gz`, left in place after a successful pack | No                          |

Rules:

- The workspaces live under `apps/` and `packages/`; `.opencode/`, `.agents/`, `AGENTS.md` stay at the repository root.
- `scripts/` and `assets/` live at the repository root; `tests/` and helper scripts of the workspace stay under `apps/client/`.
- Create a missing directory from this table when a task needs it. Do not delete, rename or relocate any of these directories without authorization.
- Generated output (`coverage/`, `.next/`, `.turbo/`, `node_modules/`) is never committed and has its own `.gitignore` entry.
