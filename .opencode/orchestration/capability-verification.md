<!-- split: role table -> roles/agent-roles.md ; assignment rules -> roles/assignment-rules.md ; permission boundaries -> roles/permission-boundaries.md ; responsibility boundaries -> roles/responsibility-boundaries.md -->

# Agent Capability Verification

Checks the orchestrator must run to confirm an agent can actually handle a task.

Before assigning a task, Orchestrator must verify that the selected Agent is suitable and usable in the current environment.

Check the following where the execution environment exposes this information:

- Agent configuration and registration.
- Supported tools, tool permissions, and required integrations.
- Model capabilities relevant to the task, such as coding, reasoning, vision, or research.
- Access to the required files, directories, repositories, and runtime environments.
- Whether the Agent is available and whether concurrent execution is supported.
- Any task-specific restrictions, missing dependencies, or known limitations.

Assignment rules:

- Match the task requirements to verified capabilities, not merely to the Agent name or description.
- Do not assume that an Agent can use a tool, access a resource, or modify a file unless that capability is confirmed.
- If capability information is unavailable, treat it as unknown rather than assuming support.
- If no suitable Agent is available, select the closest safe alternative or perform only the work that cannot reasonably be delegated.
- Record capability limitations that materially affect the plan.
- Never claim that capability verification succeeded when it was not performed.
