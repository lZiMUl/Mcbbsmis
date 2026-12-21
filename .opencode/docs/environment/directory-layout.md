<!-- split: none -->

# Directory Layout

Which directory holds what in this repository, and which of them are committed.

The repository root is the directory that holds the root `package.json` with `workspaces` and the `turbo.json` task graph.

| Path                                                      | Holds                                                                                                             | Committed                   |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `.opencode/`                                              | The OpenCode baseline: the Orchestrator files (`orchestration/`) and the project rules (`docs/`)                  | Yes                         |
| `.agents/`                                                | The shared agent baseline specification, kept at the repository root                                              | Yes                         |
| `apps/client/`                                            | The Next.js configuration-panel workspace (`@lzimul/mcbbsmis-client`): `src/`, `tests/`, its configs              | Yes                         |
| `apps/server/`                                            | The server workspace (`@lzimul/mcbbsmis-server`): `src/`, `lang/`, `proto/`, `tests/`, its configs                | Yes                         |
| `packages/typescript-config/`                             | The shared `tsconfig` presets (`@lzimul/mcbbsmis-typescript-config`)                                              | Yes                         |
| `plugins/`                                                | The plugin directory at the repository root, with `README.md` and one folder per plugin                           | Yes                         |
| `scripts/`                                                | The deployment packer (`scripts/deployment.mts`): `production/` copy and `production/deployment.tar.gz` archive   | Yes                         |
| `assets/`                                                 | Raster design source (`assets/resourcepack.zip`)                                                                  | Yes                         |
| `templates/`                                              | Production staging templates copied by the deployment packer                                                      | Yes                         |
| `apps/client/src/interfaces/`, `src/types/`               | Extracted declarations for the client, see `typescript/type-extraction.md`                                        | Yes                         |
| `apps/server/src/interfaces/`, `src/types/`, `src/enums/` | Extracted declarations for the server, see `typescript/type-extraction.md`                                        | Yes                         |
| `apps/client/tests/`, `apps/server/tests/`                | The Vitest suites of each workspace                                                                               | Yes                         |
| `logs/`                                                   | Log files written at runtime (repository-root `logs/`)                                                            | Directory only (`.gitkeep`) |
| `config/`                                                 | Runtime configuration, profiles, cookies, plugin state and blacklist                                              | No                          |
| `production/` (holds the archive), `deployment.tar.gz`    | Deployment staging: the copy plus the produced archive `deployment.tar.gz`, left in place after a successful pack | No                          |

Rules:

- The workspaces live under `apps/` and `packages/`; `.opencode/`, `.agents/`, `AGENTS.md`, `plugins/`, `config/`, `logs/`, `scripts/`, `assets/` and `templates/` stay at the repository root.
- Test suites and helper scripts of a workspace stay under that workspace (`apps/client/`, `apps/server/`).
- Create a missing directory from this table when a task needs it. Do not delete, rename or relocate any of these directories without authorization.
- Generated output (`coverage/`, `.next/`, `.turbo/`, `node_modules/`, `build/`, `lib/`) is never committed and has its own `.gitignore` entry.
