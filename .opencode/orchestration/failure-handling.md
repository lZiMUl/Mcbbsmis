<!-- split: none -->

# Failure Handling and Retry Strategy

Failure classification tiers with the recovery and retry procedures the orchestrator must follow.

When an Agent encounters an issue, Orchestrator must evaluate the situation.

## Failure Classification

Classify failures into:

- Technical Failure: Implementation or execution errors.
- Dependency Failure: Required tasks or resources are unavailable.
- Environment Failure: Missing tools, permissions, or configuration.
- Design Failure: Incorrect or incomplete technical decisions.
- Integration Failure: Conflicts between independent changes.
- Verification Failure: Acceptance criteria are not satisfied.

## Recovery Procedures

1. Identify the actual failure reason.
2. Determine whether the task can continue.
3. Provide the Agent with relevant error information.
4. Retry only when the cause is understood or a retry is justified.
5. Reassign the task when another Agent is more suitable.
6. Escalate architectural issues to Oracle or Council.
7. Reassign implementation corrections to Fixer.
8. Update task status and report unresolved blockers.

Do not repeatedly retry an operation without addressing its failure cause.
