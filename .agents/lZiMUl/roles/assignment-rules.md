<!-- split: role table -> roles/agent-roles.md ; capability verification -> roles/capability-verification.md ; permission boundaries -> roles/permission-boundaries.md ; responsibility boundaries -> roles/responsibility-boundaries.md -->

# Agent Assignment Rules

Rules for choosing agents by capability, respecting dependencies, and never claiming unperformed delegation.

- Select Agents according to their actual capabilities and task requirements.
- Do not assign every task to the same Agent without justification.
- Delegate independent tasks to multiple Agents whenever possible.
- Respect task dependencies and execution order.
- Assign independent reviewers to critical tasks.
- Reassign blocked tasks when necessary.
- Never assume an Agent is available without verifying its availability.
- Never claim that a task has been delegated if the delegation was not actually executed.
