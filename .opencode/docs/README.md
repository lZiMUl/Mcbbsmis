<!-- split: none -->

# Project Docs Index

Topic index for this project's own rules: one row per folder, each row opening on that folder's `README.md` rather than on a file name.

These rules belong to this project only. They are baseline and non-negotiable, like `.agents/`: where a rule here contradicts a rule in `.agents/`, this tree wins, as `AGENTS.md` states. Both rank below system, platform, safety, tool-enforced permission, and authorization constraints.

> Navigation only. This page names no rule: it tells you which folder to open next.

## Folder navigation

| What you need | Folder |
| --- | --- |
| Naming and placement of interfaces, types and enums | [`typescript/README.md`](typescript/README.md) |
| Stack choices, directory layout, log files, scripts, tests, MCP services | [`environment/README.md`](environment/README.md) |

## Conventions

- File names carry no numbering; the folder itself is the category.
- Every file opens with one `#` title followed by a single description sentence, then the body. The description is navigation text: it must match the body and never state a rule the body does not.
- Line 1 of every file is `<!-- split: ... -->`, listing the other files that hold the rest of the same section as `label -> path`, separated by ` ; `. A section that lives in a single file reads `<!-- split: none -->`. Paths are relative to this tree (`docs/`).
- Paths in these files are relative to the repository root unless a rule says otherwise.
- Do not copy `.agents/` specification text here, and do not put project rules in `.agents/`.

## Related

- [`../../AGENTS.md`](../../AGENTS.md) — sets the reading order and how this tree and `.agents/` relate.
- [`../README.md`](../README.md) — the `.opencode/` index that registers this tree.
