<!-- split: none -->

# Configuration Index

Entry point for `.agents/`: each top-level folder is one independent configuration tree, and this file only registers which trees exist and that each one is entered through its own `README.md`.

`.agents/` holds shared, project-agnostic configuration. A tree is one vendor's or one source's complete rule set: it describes itself, it is self-contained, and reading one tree never requires reading another. The one exception is the Orchestrator workflow files of `lZiMUl/`, which live in `.opencode/orchestration/`. `.opencode/README.md` is the second baseline, and `AGENTS.md` reads both; where they conflict, `.opencode/` wins.

## Reading rule

Read the `README.md` of every folder listed below before opening any other file in that folder, then follow that `README.md` down to the files it points at. Nothing in a tree is opened by path-guessing: the tree's own index decides what to read and in what order.

## Trees

| Tree | Source | Contents |
| --- | --- | --- |
| `lZiMUl/` | shared agent baseline specification | 17 topic folders, 27 specification files (listed in `lZiMUl/docs/index.md`); the 9 Orchestrator files live in `.opencode/orchestration/` |

## Conventions

- One top-level folder equals one tree. No loose files at this level, and no tree nested inside another tree.
- Register a new tree as one row in the table above. Topic, file and rule detail belongs in the tree, not here.
- A tree's own `README.md` owns that tree's internal structure. If this file ever disagrees with a tree's `README.md` about that tree's contents, the tree's `README.md` wins.
