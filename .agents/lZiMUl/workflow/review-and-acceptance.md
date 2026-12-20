<!-- split: none -->

# Review and Acceptance

Review responsibilities and the acceptance criteria that must pass before work is closed.

All important implementation work must be reviewed before final delivery.

## Review Responsibilities

### Council Review

- Reviews architectural decisions.
- Evaluates alternative solutions.
- Identifies design risks.

### Councillor Verification

- Reviews actual implementation.
- Checks edge cases.
- Identifies regressions.
- Verifies acceptance criteria.
- Works read-only: it verifies by inspecting code and the evidence supplied, while tests, lint, type check, and build are executed by Fixer and re-executed by Orchestrator at final integration.

### Fixer Corrections

- Addresses identified implementation defects.

## Acceptance Criteria

A task may be marked Completed only when:

- All required deliverables exist.
- Implementation matches the requirements.
- Relevant tests have passed.
- No unresolved critical issues remain.
- Required reviews have been completed.
- The snapshot commit for the task exists.

If a verification step cannot be performed, explicitly document the limitation.
