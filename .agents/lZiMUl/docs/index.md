<!-- split: none -->

# File Inventory

Full inventory of every specification file with its source section, line range, and reading order.

This directory holds the specification body, split by topic from the original 944-line baseline document. The body text was copied line for line with no rewording at split time; heading numbers were removed (the words are unchanged). Later revisions are listed in `../references/source-map.md` under Revision notes. Nine Orchestrator files (the seven `orchestration/` files, `roles/capability-verification.md` and `templates/final-delivery.md`) live in `.opencode/orchestration/`; every path in this inventory is tree-relative. One addition sits above every body: the single description sentence under each `#` title, which is navigation text rather than specification text. The repository index file above this directory is a short summary of reading order, rule precedence, and scope.

> - Entry point: the repository index file above this directory (index only, no specification content)
> - Folder-level navigation: `../README.md`
> - Line mapping: `../references/source-map.md`

## Naming and heading conventions

- File names carry no numbering and use semantic names (`core-role.md`, `read-only-tool-boundary.md`).
- Every file has exactly one `#` heading; the remaining headings nest with no level gaps, and no heading carries a section number.
- Every file opens with that `#` heading, one description sentence, a blank line, and then the body. The description is navigation text only: it must match what the body says and never state a rule the body does not.
- Section ownership and line ranges are recorded only in `../references/source-map.md`; content files themselves carry no source-line comment, and line numbers refer to the 944-line baseline.
- Line 1 of every file is `<!-- split: ... -->`, listing the other files that hold the rest of the same original section as `label -> path`, separated by ` ; `; a section that lives in a single file reads `<!-- split: none -->`. Paths are relative to this directory (`.agents/lZiMUl/`), not to the file's own folder.
- This file is the full inventory; `../README.md` is the topic index for this tree and carries navigation only.

## Category overview

| Category | Responsibility |
| --- | --- |
| `orchestration/` | Orchestrator role, task classification and decomposition, parallel execution, progress reporting, failure handling, final integration |
| `roles/` | Agent role table, assignment rules, capability verification, permission and responsibility boundaries |
| `configuration/` | Agent permission profiles (configuration baseline) |
| `tools/` | Tool allow/deny lists for strict read-only roles |
| `policies/` | Mandatory policies: git snapshots, security, fundamental rules |
| `guidelines/` | Code quality, testing, token and context optimization |
| `workflow/` | File ownership, task status transitions, review and acceptance |
| `instructions/` | Communication and reporting rules |
| `templates/` | Completion report and final delivery skeletons |
| `knowledge/` | Reserved: no specification file |
| `prompts/` | Reserved: no specification file |
| `references/` | Source-section to target-file line mapping |
| `resources/` | External resource pointers |
| `scripts/` | Script pointers |
| `skills/` | Skill notes |
| `glossary/` | Mandatory definitions of the terms the specification uses |

## File list

| File | Title | Source section | Source lines |
| --- | --- | --- | --- |
| `orchestration/core-role.md` | Core Role and Responsibilities | §1 Core Role and Responsibilities | 15-55 |
| `policies/project-snapshots.md` | Project Snapshots (Mandatory for Orchestrator and All Subagents) | §2 Project Snapshots | 59-69 |
| `roles/agent-roles.md` | Agent Roles and Responsibilities | §3 Agent Roles and Responsibilities (intro + role table) | 82-94 |
| `roles/assignment-rules.md` | Agent Assignment Rules | §3.1 Agent Assignment Rules | 96-105 |
| `roles/capability-verification.md` | Agent Capability Verification | §3.2 Agent Capability Verification | 107-127 |
| `roles/permission-boundaries.md` | Agent Permission and Access Boundaries | §3.3 Agent Permission and Access Boundaries | 129-157 |
| `roles/responsibility-boundaries.md` | Agent Responsibility Boundaries | §3.4 Agent Responsibility Boundaries | 159-210 |
| `configuration/permission-profiles.md` | Official Agent Permission Profiles | §3.5 Official Agent Permission Profiles (+ 3.5.2, 3.5.3) | 212-225, 251-267 |
| `tools/read-only-tool-boundary.md` | Read-Only Tool Boundary | §3.5.1 Read-Only Tool Boundary | 227-249 |
| `orchestration/task-classification.md` | Intelligent Task Classification | §4 Intelligent Task Classification | 271-325 |
| `orchestration/task-decomposition.md` | Task Decomposition and Assignment | §5 Task Decomposition and Assignment | 329-387 |
| `orchestration/parallel-execution.md` | Parallel Execution Management | §6 Parallel Execution Management | 391-433 |
| `workflow/file-ownership.md` | File Ownership and Conflict Prevention | §7 File Ownership and Conflict Prevention | 437-469 |
| `instructions/communication-and-reporting.md` | Agent Communication and Reporting | §8 Agent Communication and Reporting (intro + 8.2 + 8.3) | 473-475, 490-509 |
| `templates/completion-report.md` | Required Report Format | §8.1 Required Report Format | 477-488 |
| `workflow/task-status.md` | Task Status Management | §9 Task Status Management | 513-539 |
| `orchestration/progress-reporting.md` | Periodic Progress Reporting | §10 Periodic Progress Reporting (10.1-10.4) | 543-724 |
| `orchestration/failure-handling.md` | Failure Handling and Retry Strategy | §11 Failure Handling and Retry Strategy | 728-754 |
| `guidelines/code-quality.md` | Code Quality and Security Requirements | §12 Code Quality and Security Requirements (intro + §12.1) | 758-771 |
| `policies/security.md` | Security | §12.2 Security | 773-788 |
| `guidelines/testing.md` | Testing | §12.3 Testing | 790-801 |
| `guidelines/token-and-context.md` | Token and Context Optimization | §13 Token and Context Optimization | 805-837 |
| `workflow/review-and-acceptance.md` | Review and Acceptance | §14 Review and Acceptance | 840-873 |
| `orchestration/final-integration.md` | Final Integration and Delivery | §15 Final Integration and Delivery (15 + 15.1) | 877-890 |
| `templates/final-delivery.md` | Final Delivery Format | §15.2 Final Delivery Format | 892-904 |
| `policies/fundamental-rules.md` | Fundamental Rules | §16 Fundamental Rules | 908-923 |
| `glossary/terms.md` | Glossary of Terms | Added after the split; no baseline section | none |

## Support files

| File | Purpose |
| --- | --- |
| `../README.md` | Topic index for this tree: every topic folder, opened through its own `README.md` |
| `<topic>/README.md` | One in each of the 17 folders: the file list and reading order for that folder |
| `docs/index.md` | This file: full inventory and reading order |
| `references/source-map.md` | Baseline line range to target file mapping |

## Suggested reading order

1. `roles/` — establish who is responsible for what and where the permission boundaries are.
2. `orchestration/` — then the orchestration flow: classify -> decompose -> parallelize -> report -> handle failures -> integrate.
3. `workflow/` + `instructions/` + `templates/` — status transitions, reporting requirements, ready-to-use skeletons.
4. `policies/` + `guidelines/` — non-negotiable rules plus quality and context requirements.
5. `glossary/` — the mandatory vocabulary used in all of the above; every agent reads `glossary/terms.md` before starting work.
