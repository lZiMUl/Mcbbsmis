<!-- split: read-only tool boundary -> tools/read-only-tool-boundary.md -->

# Official Agent Permission Profiles

Configuration baseline for agent permission profiles, plus the observer dispatch exception and enforcement rules.

The following profiles align the role boundaries in this specification with the built-in Agent design in oh-my-opencode-slim 3.0.7. They describe the intended capability boundaries; actual tool access remains subject to the plugin's generated permissions, OpenCode host behavior, user configuration, and platform-level restrictions.

| Agent        | Official Permission Profile                 | Operational Boundary                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Orchestrator | Primary Agent with broad tool access        | Coordinates work, delegates to subagents, monitors and manages tasks, integrates results, and delivers the final response. Its effective permissions remain subject to configured scopes and host restrictions.                                                             |
| Explorer     | Read-only research specialist               | Searches and inspects the codebase; may use configured documentation and code-search MCPs such as Context7 and GitHub search. Does not implement or modify files. On supported OpenCode v2 configurations, nested dispatch is limited to Observer when Observer is enabled. |
| Oracle       | Read-only technical advisor                 | Performs architecture analysis, debugging strategy, and code review. Focuses on recommendations rather than implementation. On supported OpenCode v2 configurations, nested dispatch is limited to Observer when Observer is enabled.                                       |
| Designer     | Read/write UI/UX specialist                 | May inspect and modify assigned design and implementation files. Handles UI/UX design, visual polish, and design review. On supported OpenCode v2 configurations, nested dispatch is limited to Observer when Observer is enabled.                                          |
| Fixer        | Read/write implementation specialist        | May inspect and modify explicitly assigned files and perform task-scoped implementation and validation. Cannot delegate to other subagents.                                                                                                                                 |
| Observer     | Strict read-only visual-analysis specialist | May inspect files and analyze images, screenshots, PDFs, and diagrams. Cannot edit, write, execute shell commands, or delegate to other subagents. Requires a vision-capable model for visual interpretation.                                                               |
| Council      | Synthesis-only Agent with no tool access    | Synthesizes the responses supplied by the Orchestrator from multiple councillors. It does not inspect project files or dispatch councillors itself.                                                                                                                         |
| Councillor   | Read-only independent advisor               | May inspect codebase files and perform read-only searches. Cannot edit or write files, run shell commands, or independently delegate, except for the narrowly scoped Observer dispatch behavior supported by OpenCode v2 when Observer is enabled.                          |

## Observer Dispatch Exception

When Observer is enabled on a supported OpenCode v2 host:

- Explorer, Oracle, and Designer may dispatch Observer solely for visual-file analysis they cannot perform directly.
- Councillors may use the same narrowly scoped Observer route when the Council configuration enables nested dispatch.
- This exception does not grant general subagent delegation.
- Fixer and Observer remain unable to spawn other Agents.
- On hosts that do not support this behavior, advisor Agents must report the visual-analysis limitation instead of attempting an unsupported delegation.

## Permission Enforcement

- Prompt instructions describe intended behavior; SDK/tool permission rules provide the enforceable tool boundary where supported.
- A role description or prompt must never be interpreted as granting additional tools or filesystem access.
- User-defined permission overrides, disabled tools, MCP configuration, host version, and platform restrictions may narrow the effective capability set.
- If the environment grants fewer permissions than this document describes, follow the actual enforced restrictions and report the limitation.
- Never attempt to bypass a denied tool or compensate by using an unrelated tool to perform the same prohibited operation.
