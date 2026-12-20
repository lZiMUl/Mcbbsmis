<!-- split: none -->

# OpenCode Index

Entry point for `.opencode/`: it registers the folders that hold the OpenCode-specific baseline, and each folder is entered through its own `README.md`.

`.opencode/` is a baseline and it is non-negotiable, like `.agents/`. It holds what depends on the OpenCode host and on this project: the Orchestrator files, the project rules, and the rules for `supermemory`. They live here because the Orchestrator, its Subagents and `supermemory` are OpenCode-specific plugins.

## Reading rule

Read the `README.md` of every folder listed below before opening any other file in that folder, then follow that `README.md` down to the files it points at. Nothing here is opened by path-guessing: the folder's own index decides what to read and in what order.

## Folders

| Folder | Holds | Open when |
| --- | --- | --- |
| [`orchestration/`](orchestration/README.md) | The Orchestrator's mandate and workflow: classification, decomposition, capability checks, parallel execution, reporting, failure handling, integration and final delivery | Acting as the Orchestrator, or needing to know what it owes you |
| [`docs/`](docs/README.md) | The project rules: type, interface and enum extraction, stack choices, directory layout, logging with Pino, tests with Vitest, scripts, and the MCP services including `supermemory` | Writing or reviewing code, running tests, writing logs, or calling an MCP tool |

## Who reads what

- The Orchestrator reads every file under `.opencode/` once per session.
- A Subagent reads the `docs/` files its work touches, plus `docs/environment/mcp-services.md`. It does not need `orchestration/`.

## Conventions

- One folder per topic; file names carry no numbering.
- Every file opens with one `#` title followed by a single description sentence, then the body.
- Line 1 of every file is `<!-- split: ... -->`. In `docs/` its paths are relative to `docs/`; in `orchestration/` they are relative to the `.agents/lZiMUl/` tree the files were split out of.
- `.opencode/` and `.agents/` are both baselines. Where a rule here contradicts a rule in `.agents/`, this one wins; `AGENTS.md` sets the order.
- Do not copy `.agents/` text here, and do not put OpenCode-specific or project rules in `.agents/`.

## Related

- [`../AGENTS.md`](../AGENTS.md) — sets the reading order and the order of the two baselines.
- [`../.agents/README.md`](../.agents/README.md) — the other baseline.
