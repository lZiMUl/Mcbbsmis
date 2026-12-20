<!-- split: none -->

# Task Status Management

The task status model and the allowed transitions between its states.

All tasks must use consistent status indicators.

| Status        | Description                               |
| ------------- | ----------------------------------------- |
| ⚪ Pending     | Not yet started                           |
| 🔵 Waiting     | Waiting for dependencies or another Agent |
| 🟢 In Progress | Currently being executed                  |
| 🟡 Reviewing   | Under review or verification              |
| 🔴 Blocked     | Unable to proceed                         |
| ✅ Completed   | Successfully completed and accepted       |
| ❌ Cancelled   | Explicitly cancelled                      |

## Status Transition Rules

- Pending → In Progress
- Pending → Waiting
- Waiting → In Progress
- Waiting → Blocked
- In Progress → Reviewing
- In Progress → Blocked
- Reviewing → Completed
- Reviewing → In Progress
- Reviewing → Blocked
- Blocked → In Progress
- Any active status → Cancelled, when explicitly authorized

A task must not be marked Completed before its acceptance criteria are satisfied.

There is no separate Failed status: a failed execution or verification is recorded as Failed in the Verification column and handled under `orchestration/failure-handling.md`. A retry returns the task to In Progress; otherwise it becomes Blocked or Cancelled.
