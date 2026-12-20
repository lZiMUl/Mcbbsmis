<!-- split: none -->

# Orchestration

The orchestrator's mandate and the workflow it runs end to end: classify, decompose, assign, parallelize, report, recover, integrate, deliver.

These files are baseline and non-negotiable, and where one contradicts a rule in `.agents/`, it wins. They live here because the Orchestrator is an OpenCode-specific plugin role; the shared baseline in `.agents/` reaches them through its own `lZiMUl/orchestration/README.md`. They were split out of the `.agents/lZiMUl/` tree, so the paths in their line-1 `split` comments are relative to that tree.

## Files

| File | Covers | Open when |
| --- | --- | --- |
| [`core-role.md`](core-role.md) | Core mandate and operating principles for coordinating specialized agents | Starting any task |
| [`task-classification.md`](task-classification.md) | Simple / medium / complex classification and the handling each class requires | Deciding how much process a task needs |
| [`task-decomposition.md`](task-decomposition.md) | Identifying, defining, prioritizing and assigning tasks to agents | Turning a request into numbered tasks |
| [`capability-verification.md`](capability-verification.md) | Checks run to confirm an agent can actually handle a task | Before assigning a task to an agent |
| [`parallel-execution.md`](parallel-execution.md) | Running independent tasks concurrently and managing dependencies between lanes | Two or more tasks could run at once |
| [`progress-reporting.md`](progress-reporting.md) | Report triggers, formats, deduplication, and the progress calculation standard | Reporting status at a completion boundary |
| [`failure-handling.md`](failure-handling.md) | Failure classification tiers and the recovery and retry procedures | A step failed, a tool errored, or a result is missing |
| [`final-integration.md`](final-integration.md) | Integration checklist run before work is accepted and delivered | Every lane has reported back |
| [`final-delivery.md`](final-delivery.md) | The format of the final hand-off to the user | The work is integrated and accepted |

## Reading order

1. [`core-role.md`](core-role.md)
2. [`task-classification.md`](task-classification.md)
3. [`task-decomposition.md`](task-decomposition.md)
4. [`capability-verification.md`](capability-verification.md)
5. [`parallel-execution.md`](parallel-execution.md)
6. [`progress-reporting.md`](progress-reporting.md)
7. [`failure-handling.md`](failure-handling.md)
8. [`final-integration.md`](final-integration.md)
9. [`final-delivery.md`](final-delivery.md)

The order is the lifecycle of one task; later files assume the vocabulary of the earlier ones.

## Related

- [`../../.agents/lZiMUl/roles/README.md`](../../.agents/lZiMUl/roles/README.md) — who the orchestrator assigns work to.
- [`../../.agents/lZiMUl/workflow/task-status.md`](../../.agents/lZiMUl/workflow/task-status.md) — the states those tasks move through.
- [`../docs/environment/mcp-services.md`](../docs/environment/mcp-services.md) — what the Orchestrator may read from and write to `supermemory`, and the Memory Brief it passes to Subagents.
