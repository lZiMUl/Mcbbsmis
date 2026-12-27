<!-- split: none -->

# Directory Layout

Which directory holds what in this repository, and which of them are committed.

The repository root is the directory that holds the root `package.json` with `workspaces` and the `turbo.json` task graph.

| Path                                                                 | Holds                                                                                                             | Committed                   |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `.opencode/`                                                         | The OpenCode baseline: the Orchestrator files (`orchestration/`) and the project rules (`docs/`)                  | Yes                         |
| `.agents/`                                                           | The shared agent baseline specification, kept at the repository root                                              | Yes                         |
| `apps/client/`                                                       | The Next.js configuration-panel workspace (`@lzimul/mcbbsmis-client`): `src/`, `tests/`, its configs              | Yes                         |
| `apps/server/`                                                       | The server workspace (`@lzimul/mcbbsmis-server`): `src/`, `lang/`, `proto/`, `tests/`, its configs                | Yes                         |
| `apps/plugin-sdk/`                                                   | The plugin SDK workspace (`@lzimul/mcbbsmis-plugin`): plugin-facing contracts, `example/` example plugin          | Yes                         |
| `packages/typescript-config/`                                        | The shared `tsconfig` presets (`@lzimul/mcbbsmis-typescript-config`)                                              | Yes                         |
| `apps/plugin-sdk/example/`                                           | The plugin authoring reference and example plugin; runtime plugins load from `~/.local/share/mcbbsmis/plugins`          | Yes                         |
| `scripts/`                                                           | The deployment packer (`scripts/deployment.mts`): stages `productions/cli` and `productions/plugin-sdk` from `templates/productions/` | Yes                         |
| `assets/`                                                            | Raster design source (`assets/resourcepack.zip`)                                                                  | Yes                         |
| `templates/`                                                         | Production staging templates (`templates/productions/{cli,plugin-sdk}`) copied by the deployment packer           | Yes                         |
| `apps/client/src/interfaces/`, `src/types/`                          | Extracted declarations for the client, see `typescript/type-extraction.md`                                        | Yes                         |
| `apps/server/src/interfaces/`, `src/types/`, `src/enums/`            | Extracted declarations for the server, see `typescript/type-extraction.md`                                        | Yes                         |
| `apps/client/tests/`, `apps/server/tests/`, `apps/plugin-sdk/tests/` | The Vitest suites of each workspace                                                                               | Yes                         |
| `logs/`                                                              | Legacy repository-root log directory (runtime logs live in `~/.local/state/mcbbsmis/logs`)                              | Directory only (`.gitkeep`) |
| `config/`                                                            | Legacy repository-root config directory (runtime config lives in `~/.config/mcbbsmis`)                            | No                          |
| `productions/cli`, `productions/plugin-sdk`                          | Deployment staging output of the deployment packer (not committed, gitignored)                                    | No                          |

Rules:

- The workspaces live under `apps/` and `packages/`; `.opencode/`, `.agents/`, `AGENTS.md`, `scripts/`, `assets/`, `templates/` and any legacy `config/`/`logs/` directories stay at the repository root. Runtime config, plugins and logs live in the user home: `~/.config/mcbbsmis`, `~/.local/share/mcbbsmis/plugins` and `~/.local/state/mcbbsmis/logs`; the plugin authoring reference lives in `apps/plugin-sdk/example/`.
- Test suites and helper scripts of a workspace stay under that workspace (`apps/client/`, `apps/server/`).
- Create a missing directory from this table when a task needs it. Do not delete, rename or relocate any of these directories without authorization.
- Generated output (`coverage/`, `.next/`, `.turbo/`, `node_modules/`, `build/`, `lib/`) is never committed and has its own `.gitignore` entry.
