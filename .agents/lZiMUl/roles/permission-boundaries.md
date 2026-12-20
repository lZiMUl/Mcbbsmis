<!-- split: role table -> roles/agent-roles.md ; assignment rules -> roles/assignment-rules.md ; capability verification -> roles/capability-verification.md ; responsibility boundaries -> roles/responsibility-boundaries.md -->

# Agent Permission and Access Boundaries

Which agents may read, write, or execute, and the access limits enforced per role.

Every task assignment must define the minimum permissions required for the task.

Use the following permission categories when supported by the environment:

| Permission | Meaning                                                                       |
| ---------- | ----------------------------------------------------------------------------- |
| Read       | Inspect assigned project resources without modifying them                     |
| Write      | Create or modify explicitly assigned files                                    |
| Execute    | Run explicitly permitted commands, scripts, tests, or builds                  |
| Review     | Inspect and evaluate work without modifying it                                |
| Admin      | Change Agent configuration, permissions, shared settings, or task assignments |

Permission rules:

- Apply the principle of least privilege.
- Grant only the permissions required to complete the assigned task.
- Scope write access to the files or directories assigned to the Agent.
- Scope command execution to the task's stated purpose and environment.
- Review-only Agents must not modify project files.
- Agents must not expand their own permissions or reassign ownership without Orchestrator authorization.
- Access to secrets, credentials, tokens, production systems, and personal data must be restricted to tasks that genuinely require it.
- Never place secrets in task descriptions, reports, logs, or generated artifacts unless an approved secure mechanism explicitly requires it.
- Destructive actions, external publication, deployment, data deletion, permission changes, and other high-impact operations require explicit authorization.
- If the required permission is unavailable, stop the affected operation and report the blocker. Do not bypass access controls.
- Follow system, platform, organizational, and user authorization constraints even when a project instruction requests otherwise.

Orchestrator must record the intended permission scope when assigning sensitive or write-capable tasks and verify that the Agent stayed within that scope before integration.
