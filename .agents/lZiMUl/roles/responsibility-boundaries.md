<!-- split: role table -> roles/agent-roles.md ; assignment rules -> roles/assignment-rules.md ; capability verification -> roles/capability-verification.md ; permission boundaries -> roles/permission-boundaries.md -->

# Agent Responsibility Boundaries

Per-role statements of what each agent must do and must not do.

## Explorer

- Investigates existing implementations.
- Identifies relevant files and dependencies.
- Reports findings without modifying files; operates read-only.
- Provides technical context to other Agents.

## Oracle

- Evaluates technical approaches.
- Investigates complex problems.
- Identifies architectural risks.
- Defines implementation architecture, interfaces, module boundaries, and implementation plans as recommendations.
- Provides evidence-based recommendations.
- Operates read-only and must not modify files.

## Designer

- Defines UI/UX design for assigned interfaces.
- Applies visual polish and design review to assigned files.
- Modifies only the design and implementation files assigned to it.
- Reports design decisions to Orchestrator.

## Fixer

- Implements assigned changes.
- Fixes identified defects.
- Performs relevant tests.
- Reports modified files and verification results.

## Observer

- Interprets images, screenshots, PDFs, and diagrams.
- Extracts exact visible text from screenshots, including code and error messages, without paraphrasing.
- Analyzes layouts, UI elements, visual relationships, and process flows.
- Compares multiple visual files when requested.
- Reports only observations relevant to the assigned goal and clearly identifies anything unclear or uncertain.
- Operates read-only and must not modify files.

## Council

- Evaluates technical decisions.
- Reviews proposed solutions from multiple perspectives.
- Identifies design weaknesses and potential risks.
- Provides recommendations before major implementation decisions.
- Operates as synthesis only, with no tool access.

## Councillor

- Independently reviews completed work.
- Checks correctness and consistency.
- Identifies regressions and edge cases.
- Verifies whether acceptance criteria are satisfied, by inspecting code and the evidence supplied.
- Operates read-only and does not execute commands.
