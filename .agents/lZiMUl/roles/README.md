<!-- split: none -->

# Roles

Who the agents are, how work is assigned to them, and what each may and may not do.

## Files

| File | Covers | Open when |
| --- | --- | --- |
| [`agent-roles.md`](agent-roles.md) | Role table: primary responsibility and typical tasks per agent | Choosing which agent a task belongs to |
| [`assignment-rules.md`](assignment-rules.md) | Assignment by capability, dependency handling, and the ban on claiming unperformed delegation | Splitting work across agents |
| [`capability-verification.md`](../../../.opencode/orchestration/capability-verification.md) | Checks that confirm an agent can actually handle a task | Before relying on a specialist |
| [`permission-boundaries.md`](permission-boundaries.md) | Which agents may read, write or execute, and the limits per role | Granting access or scoping a write |
| [`responsibility-boundaries.md`](responsibility-boundaries.md) | Per-role must-do and must-not-do statements | Reviewing whether an agent overstepped |

## Reading order

1. [`agent-roles.md`](agent-roles.md)
2. [`assignment-rules.md`](assignment-rules.md)
3. [`capability-verification.md`](../../../.opencode/orchestration/capability-verification.md)
4. [`permission-boundaries.md`](permission-boundaries.md)
5. [`responsibility-boundaries.md`](responsibility-boundaries.md)

Each file assumes the role names introduced by the one before it.

## Related

- [`../configuration/permission-profiles.md`](../configuration/permission-profiles.md) — the profiles that encode these boundaries.
- [`../tools/read-only-tool-boundary.md`](../tools/read-only-tool-boundary.md) — the tool-level enforcement for read-only roles.
