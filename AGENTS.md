<!-- BEGIN:agents-index-redirect -->
# AGENTS.md

> **This file is an index only.** It holds no workflow rules of its own: it sets the reading order, how the two baselines relate, and the scope of each. Both baselines are non-negotiable: [`.agents/`](.agents/README.md) is the shared specification, and [`.opencode/`](.opencode/README.md) holds the OpenCode-specific rules — the Orchestrator files, the project rules and the `supermemory` rules — because the Orchestrator, its Subagents and `supermemory` are OpenCode-specific plugins. The tool-generated blocks further down are written by tooling, are not part of the specification, and rank below it (see [`.agents/lZiMUl/policies/security.md`](.agents/lZiMUl/policies/security.md)). A framework block applies only if the project actually uses that framework; see [`.opencode/docs/environment/stack.md`](.opencode/docs/environment/stack.md).

## Mandatory reading order

> **Step 1 — `.agents/` (baseline, non-negotiable).**
> The shared, project-agnostic rule set: agent roles, assignment and permission boundaries, policies, workflow, guidelines. It defines the baseline and the red lines.
> The Orchestrator reads **every** file under `.agents/` once per session, then reuses what it has read. A Subagent reads only what its work needs: all of `policies/`, `glossary/terms.md`, the `roles/`, `instructions/` and `templates/` files for its own role, and any other file its assignment names. The Orchestrator names those paths in the assignment instead of resending their text.
> Start at [`.agents/README.md`](.agents/README.md), then follow each folder's own `README.md` down to the files.
>
> **Step 2 — `.opencode/` (baseline, non-negotiable).**
> Then read the OpenCode-specific rules: the Orchestrator workflow (`orchestration/`) and the project rules (`docs/`) — any hard rules, settled design decisions or architecture contract the project adds, the TypeScript constraints (type, interface and enum extraction and naming), the environment playbook (stack choices, directory layout, logging, scripts, tests) and the MCP services, including `supermemory`, which only the Orchestrator may use.
> The Orchestrator reads **every** file under `.opencode/` once per session. A Subagent reads the `.opencode/docs/` files its work touches, plus `docs/environment/mcp-services.md`, and does not need `orchestration/`.
> Start at [`.opencode/README.md`](.opencode/README.md), then follow each folder's own `README.md` down to the files.
>
> **Step 3 — how the two baselines relate.**
> Both baselines apply and both are non-negotiable. Where a rule in `.opencode/` contradicts a rule in `.agents/`, **`.opencode/` wins**: it is the OpenCode-specific and project-specific baseline, and [`.agents/lZiMUl/policies/fundamental-rules.md`](.agents/lZiMUl/policies/fundamental-rules.md) rule 12 already puts project-specific constraints ahead of these defaults. Where they do not contradict, satisfy both.
> **Citation.** Whoever invokes a conflict must cite both clauses — the `.opencode/` rule and the `.agents/` rule it displaces — and record that citation in the task report. Once cited, the `.opencode/` rule applies: no approval from `.agents/` is required.
> Full order: system and platform instructions, safety requirements, tool-enforced permissions, and authorization constraints > organizational policies and explicitly authorized user requirements > `.opencode/` > `.agents/`. [`.agents/lZiMUl/policies/security.md`](.agents/lZiMUl/policies/security.md) sets the upper tiers. A baseline rule cannot grant permissions or override safety, platform, or tool-enforced constraints.

## Scope

> - `.agents/` is the shared, project-agnostic baseline: **never** add project-specific or Orchestrator rules there — they belong in `.opencode/`.
> - `.opencode/` is the OpenCode-specific and project-specific baseline: the Orchestrator files and the project rules.
> - Edit the file that owns the rule, under `.agents/` or `.opencode/`. Never copy specification text back into `AGENTS.md`.
<!-- END:agents-index-redirect -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
