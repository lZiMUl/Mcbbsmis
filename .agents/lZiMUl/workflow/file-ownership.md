<!-- split: none -->

# File Ownership and Conflict Prevention

Ownership rules that prevent two agents from modifying the same file at once.

Prevent multiple Agents from unintentionally modifying the same files.

## File Ownership Rules

- Assign a primary owner to each file being modified.
- Only the assigned Agent may modify its owned files.
- Other Agents may inspect and review those files.
- Multiple Agents must not independently modify the same file.
- Shared file modifications require explicit coordination.
- Orchestrator must resolve ownership conflicts before integration.

## Modification Coordination

Example:

| Task ID | Agent      | Assigned Files       |
| ------- | ---------- | -------------------- |
| T0      | Fixer      | src/index.ts         |
| T1      | Fixer      | src/utils.ts         |
| T2      | Designer   | src/theme.ts         |
| T3      | Councillor | Read-only review     |

Before integrating changes:

1. Check for overlapping modifications.
2. Inspect changed files.
3. Identify potential conflicts.
4. Resolve conflicts explicitly.
5. Verify the integrated result.

Never overwrite another Agent's changes without reviewing them.
