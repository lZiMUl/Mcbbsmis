<!-- split: none -->

# Category Index

Topic index for this tree: one row per folder, each row opening on that folder's `README.md` rather than on a file name.

This tree is the shared baseline specification; its Orchestrator workflow files live in `.opencode/orchestration/` and are indexed by `orchestration/README.md`. `AGENTS.md` sets the reading order and how this tree and `.opencode/` relate (on a conflict, `.opencode/` wins); `.agents/README.md` registers the trees that exist; this file says which folder holds which topic; each folder's `README.md` then lists its files and the order to read them in.

> Navigation only. This page names no rule: it tells you which folder to open next.

## Folder navigation

| What you need | Folder |
| --- | --- |
| Orchestrator duties and workflow | [`orchestration/README.md`](orchestration/README.md) |
| Agent roles, assignment, permissions, responsibility boundaries | [`roles/README.md`](roles/README.md) |
| Agent permission profiles (configuration baseline) | [`configuration/README.md`](configuration/README.md) |
| Tool allow/deny lists for read-only roles | [`tools/README.md`](tools/README.md) |
| Mandatory policies: git snapshots, security, fundamental rules | [`policies/README.md`](policies/README.md) |
| Code quality, testing, context optimization | [`guidelines/README.md`](guidelines/README.md) |
| File ownership, task status, review and acceptance | [`workflow/README.md`](workflow/README.md) |
| Communication and reporting rules | [`instructions/README.md`](instructions/README.md) |
| Report and delivery skeletons | [`templates/README.md`](templates/README.md) |
| Reserved: no specification file | [`knowledge/README.md`](knowledge/README.md) |
| Reserved: no specification file | [`prompts/README.md`](prompts/README.md) |
| Source-section to file mapping | [`references/README.md`](references/README.md) |
| External resource pointers | [`resources/README.md`](resources/README.md) |
| Script pointers | [`scripts/README.md`](scripts/README.md) |
| Skill notes | [`skills/README.md`](skills/README.md) |
| Mandatory vocabulary: the terms the specification uses, defined once | [`glossary/README.md`](glossary/README.md) |
| Full file list and reading order | [`docs/README.md`](docs/README.md) |

## Conventions

- File names carry no numbering; the folder itself is the category.
- Everything in this tree is project-agnostic and reusable by other projects. **Do not put repository-specific rules here**; a consuming project keeps those in `.opencode/`, outside `.agents/`. The one declared exception to host independence is `configuration/` and `tools/`, plus the Orchestrator workflow files in `.opencode/orchestration/`: they describe the oh-my-opencode-slim and OpenCode host that the role names come from, name the versions they were written against, and yield to the permissions actually enforced.
- Section ownership and baseline line ranges are recorded only in [`references/source-map.md`](references/source-map.md) and the inventory in [`docs/index.md`](docs/index.md); content files carry no source-line comment, and no `README.md` repeats a line range.
- Every file opens with one `#` title followed by a single description sentence, then the body. The description is navigation text: it must match the body and never state a rule the body does not.
- Line 1 of every file is `<!-- split: ... -->`, listing the other files that hold the rest of the same original section as `label -> path`, separated by ` ; `. A section that lives in a single file reads `<!-- split: none -->`. Paths are relative to this tree (`.agents/lZiMUl/`), not to the file's own folder. Nine Orchestrator files physically live in `.opencode/orchestration/`: the seven files of `orchestration/` (everything except its `README.md`, which stays here as a pointer), `roles/capability-verification.md` and `templates/final-delivery.md`. Their tree-relative paths still name them, and relative Markdown links point to where they are.
- This tree is the single source of truth: edit files here (the Orchestrator files that moved to `.opencode/orchestration/` are edited there), and do not write the specification back into `AGENTS.md`.
