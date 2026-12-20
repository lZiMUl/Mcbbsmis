<!-- split: none -->

# Workflow

The states work passes through while it is in flight: who owns a file, what state a task is in, and what must pass before it counts as done.

## Files

| File | Covers | Open when |
| --- | --- | --- |
| [`file-ownership.md`](file-ownership.md) | Ownership rules that stop two agents editing the same file at once | Two lanes touch the same file, or before assigning a write |
| [`task-status.md`](task-status.md) | Status model and the allowed transitions between states | Updating a task's state |
| [`review-and-acceptance.md`](review-and-acceptance.md) | Review responsibilities and the criteria that must pass before work is closed | Deciding whether a task may be marked complete |

## Reading order

1. [`file-ownership.md`](file-ownership.md)
2. [`task-status.md`](task-status.md)
3. [`review-and-acceptance.md`](review-and-acceptance.md)

Ownership is settled before state changes matter, and both precede the acceptance decision.

## Related

- [`../../../.opencode/orchestration/final-integration.md`](../../../.opencode/orchestration/final-integration.md) — where acceptance is decided for the whole task.
- [`../policies/project-snapshots.md`](../policies/project-snapshots.md) — the snapshot that closes a completed task.
