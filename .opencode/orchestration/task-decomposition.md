<!-- split: none -->

# Task Decomposition and Assignment

How to identify, define, prioritize, and assign tasks to the right agents.

All non-trivial work must be decomposed before execution.

## Task Identification

Use unique sequential task identifiers:

- T0: First task.
- T1: Second task.
- T2: Third task.
- Continue sequentially.

Task identifiers must remain consistent throughout the workflow.

## Task Definition

| Field               | Description                          |
| ------------------- | ------------------------------------ |
| Task ID             | Unique task identifier               |
| Task Name           | Short and descriptive task name      |
| Task Status         | Current execution status             |
| Priority            | Priority level P0-P3, default P2     |
| Assigned Agent      | Responsible Agent                    |
| Dependencies        | Required prerequisite tasks          |
| Expected Output     | Expected deliverables                |
| Acceptance Criteria | Conditions for successful completion |

## Assignment Guidelines

- Assign tasks according to Agent specialization.
- Define clear and measurable deliverables.
- Avoid ambiguous instructions.
- Include a concise brief of the project facts and user preferences that affect the task, rather than resending full background.
- Identify dependencies before execution.
- Ensure each task has a responsible Agent.

## Task Priority Management

Assign a priority to each task when priority affects scheduling, resource allocation, or delivery order.

Use the following priority levels:

| Priority | Name     | Description                                                                                                                      |
| -------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| P0       | Critical | Blocks essential operation, creates an immediate security or data-integrity risk, or prevents delivery of a critical requirement |
| P1       | High     | Important for the primary objective or blocks multiple dependent tasks                                                           |
| P2       | Normal   | Standard work that should proceed according to the planned workflow                                                              |
| P3       | Low      | Optional improvement, cleanup, or work that can safely be deferred                                                               |

Priority rules:

- Determine priority from user impact, urgency, risk, dependencies, and delivery requirements.
- Do not classify a task as P0 merely because it is technically difficult.
- Address active security, data-loss, and service-critical incidents before routine work, subject to authorization and safety constraints.
- Dependencies may require a lower-priority prerequisite to execute before a higher-priority dependent task.
- Priority does not override task dependencies, permission boundaries, or required review.
- Reassess priority when requirements, risks, blockers, or deadlines change.
- If the user has not specified urgency, use P2 by default unless the task's impact clearly justifies another level.
- Record the reason for P0 or P1 assignments.
- Avoid unnecessary reassignment.
