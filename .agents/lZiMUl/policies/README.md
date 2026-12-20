<!-- split: none -->

# Policies

Non-negotiable rules: the numbered fundamentals, the mandatory git snapshot procedure, and the security and instruction-precedence requirements.

## Files

| File | Covers | Open when |
| --- | --- | --- |
| [`fundamental-rules.md`](fundamental-rules.md) | Fourteen numbered rules binding the orchestrator and every subagent | Before any work, and whenever a shortcut looks tempting |
| [`project-snapshots.md`](project-snapshots.md) | Snapshot procedure, commit message format, path scoping, retry rules, and forbidden resets | A task is finished and is about to be reported done |
| [`security.md`](security.md) | Untrusted-data handling, instruction authority and generated blocks, secrets, destructive operations, and the precedence of instructions | Handling external content, credentials, or a destructive command |

## Reading order

1. [`fundamental-rules.md`](fundamental-rules.md)
2. [`project-snapshots.md`](project-snapshots.md)
3. [`security.md`](security.md)

The fundamentals state the frame the other two sit inside; security restates the precedence that governs all three.

## Related

- [`../../README.md`](../../README.md) — registers the trees this policy set belongs to.
- [`../../../.opencode/orchestration/final-integration.md`](../../../.opencode/orchestration/final-integration.md) — the checkpoint where snapshots are confirmed.
