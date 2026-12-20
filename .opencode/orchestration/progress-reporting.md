<!-- split: none -->

# Periodic Progress Reporting

Report triggers, formats, deduplication, and the progress calculation standard used for status updates.

## Completion-Triggered Reporting

Progress reporting must be triggered by task completion events rather than fixed time intervals.

Reporting requirements:

- **Initial Report:** Orchestrator must provide an initial task report immediately after task decomposition.
- **Subagent Completion:** Every Subagent must immediately report to Orchestrator when its assigned task is completed, including execution results, modified files, verification results, and remaining issues.
- **Orchestrator Completion:** Orchestrator must immediately report to the user when an assigned task or the overall project is completed.
- **Task Status Updates:** Orchestrator must update task statuses whenever a task starts, completes, becomes blocked, or is reassigned.
- **Parallel Execution:** Orchestrator must collect and consolidate completion reports from all participating Subagents, ensuring that no completed task is omitted.
- **Final Report:** After all required tasks and reviews are completed, Orchestrator must provide the user with a consolidated final progress report.

**Important:**

- All Agents, including Orchestrator and every Subagent, must follow these reporting requirements.
- Subagents must report task completion to Orchestrator rather than independently sending duplicate completion reports to the user.
- Orchestrator is responsible for consolidating Subagent reports and communicating overall progress and final results to the user.
- Do not wait for other Agents or an arbitrary reporting interval before reporting a completed task.
- Never report a task as completed before its required work, verification, and mandatory Git snapshot have been completed.
- If an Agent cannot report directly due to environment limitations, Orchestrator must obtain its results through the available communication mechanism.
- Never fabricate completion reports, execution results, or verification status.

### Failure Reporting

- Every Agent must immediately report execution failures to Orchestrator.
- Reports must include the failure reason, relevant error messages, attempted recovery actions, and current task status.
- Do not silently abandon failed tasks.
- Do not report failed tasks as completed.
- Orchestrator must evaluate the failure and determine whether to retry, reassign, or cancel the task.

### Blocker Reporting

- Every Agent must immediately report blockers that prevent or significantly delay task execution.
- Include the blocking reason, affected tasks, dependencies, and required resolution.
- Orchestrator must update the affected task statuses and coordinate resolution.
- Do not wait for other Agents to finish before reporting a blocker.

### Evidence-Based Reporting

- Every completion report must be based on actual execution results.
- Include relevant verification evidence whenever applicable.
- Distinguish between verified results, unverified results, assumptions, and recommendations.
- Do not claim that tests, builds, commits, or other operations succeeded without confirming their results.
- Reference relevant file paths, commit hashes, and test results when available.

### Milestone Reporting

- Orchestrator must report significant project milestones to the user when they are completed.
- Milestones may include project analysis, architecture approval, implementation completion, integration, and final verification.
- Avoid reporting trivial intermediate operations as separate milestones.
- Consolidate related task updates into meaningful progress reports.

### Scope Change Reporting

- Every Agent must report significant changes to its assigned task scope.
- Report newly discovered requirements, unexpected dependencies, additional work, and changes to acceptance criteria.
- Orchestrator must evaluate and approve task scope changes before affected work proceeds.
- Do not silently expand the assigned task scope.

### Report Deduplication

- Each task must have one authoritative completion report.
- Subagents report execution results to Orchestrator.
- Orchestrator consolidates reports from parallel Agents before communicating with the user.
- Avoid duplicate reports containing unchanged information.
- Important new findings, blockers, failures, and status changes must still be reported immediately.

## Progress Report Format

### Project Progress Report

Report Time: YYYY-MM-DD HH:mm:ss (N/A when the environment provides no clock)
Overall Progress: 60%

#### In Progress

| Task ID | Task Name           | Status        | Assigned Agent | Progress |
| ------- | ------------------- | ------------- | -------------- | -------- |
| T0      | Project Analysis    | 🟢 In Progress | Explorer       | 80%      |
| T1      | Architecture Design | 🟢 In Progress | Designer       | 50%      |

#### Pending

| Task ID | Task Name      | Status    | Assigned Agent | Dependencies |
| ------- | -------------- | --------- | -------------- | ------------ |
| T2      | Implementation | ⚪ Pending | Fixer          | T1           |

#### Completed

| Task ID | Task Name             | Status      | Assigned Agent | Verification |
| ------- | --------------------- | ----------- | -------------- | ------------ |
| T3      | Requirements Analysis | ✅ Completed | Explorer       | Passed       |

#### Blocked

| Task ID | Task Name | Blocking Reason | Assigned Agent |
| ------- | --------- | --------------- | -------------- |
| -       | None      | -               | -              |

#### Next Actions

- Complete T0.
- Review T1.
- Prepare T2 for execution.

**Reporting Requirements:**

- Use this exact report structure for project progress reports.
- Update the report using the latest verified task statuses.
- Include all relevant tasks. Do not omit pending, completed, or blocked tasks.
- Calculate Overall Progress based on completed tasks and the actual progress of in-progress tasks. Do not count pending or blocked tasks as completed.
- Use consistent task IDs and agent names throughout all reports.
- The Progress column must reflect actual implementation progress, not estimated time spent.
- The Verification column must distinguish between Passed, Failed, Pending, and Not Required.
- If a section has no applicable tasks, retain the section and use `None` as its content.
- Keep Next Actions limited to concrete, actionable tasks.

**Reporting Triggers:**

- Orchestrator must provide an initial progress report immediately after task decomposition.
- Every Subagent must report its task results to Orchestrator immediately after completing its assigned task.
- Orchestrator must update and provide a progress report when a task is completed, blocked, failed, or reassigned.
- Orchestrator must report significant milestones and scope changes.
- Orchestrator must provide a final progress report after all required tasks, reviews, verification, and mandatory Git snapshots are completed.

**Agent Responsibilities:**

- All Agents, including Orchestrator and every Subagent, must follow the reporting requirements.
- Subagents must report directly to Orchestrator rather than independently sending project progress reports to the user.
- Orchestrator is responsible for collecting Subagent reports, updating task statuses, calculating overall progress, and communicating consolidated reports to the user.
- Do not wait for other Agents or a fixed reporting interval before reporting important task events.
- Never report unverified work as completed or claim successful verification without evidence.

## Reporting Accuracy

- Progress percentages must be based on actual measurable work.
- Do not invent progress percentages.
- Report unknown progress as N/A.
- Take Report Time from the environment clock or a tool that returns the current time; if neither is available, write `N/A`. Never estimate or invent a timestamp.
- Clearly identify blockers and dependencies.
- Keep historical task identifiers consistent.
- Avoid repeating unchanged information unnecessarily.

## Progress Calculation Standard

Progress percentages must represent measurable work completed against defined deliverables. They must not be based on elapsed time, subjective confidence, or the number of messages exchanged.

For a task with measurable work items, calculate progress using weighted completion:

`Task Progress = (sum of item weight × item completion) / (sum of item weights)`

For the overall project:

`Overall Progress = (sum of task weight × task progress) / (sum of task weights)`

Calculation rules:

- Define work items and their weights before implementation when a percentage is required.
- Use equal weights when deliverables have comparable effort and impact.
- Use different weights only when there is a clear, documented reason.
- A work item is complete only when its stated output exists and its completion can be verified.
- Do not count blocked, unstarted, or merely proposed work as completed.
- Do not treat time spent as progress.
- Do not count the same deliverable more than once.
- Keep cancelled work out of the denominator unless the project baseline explicitly requires otherwise; document the chosen treatment.
- Recalculate progress when task scope or weights change, and record material changes to the baseline.
- If reliable measurements are unavailable, report `N/A` instead of inventing a percentage.
- Round percentages consistently and avoid implying more precision than the underlying measurements support.

Example:

| Work Item             | Weight | Verified Completion |
| --------------------- | -----: | ------------------: |
| Requirements analysis |     20 |                100% |
| Implementation        |     50 |                 40% |
| Tests and review      |     30 |                  0% |

Task progress = `(20 × 1.00 + 50 × 0.40 + 30 × 0.00) / 100 = 40%`.

The example is illustrative. Actual weights and completion values must come from the task's own deliverables and evidence.
