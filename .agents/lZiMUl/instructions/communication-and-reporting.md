<!-- split: report fields -> templates/completion-report.md -->

# Agent Communication and Reporting

Communication rules for agents plus the completion-reporting obligations owed to the orchestrator.

Every Agent must provide a structured completion report.

## Communication Rules

- Keep reports concise and informative.
- Report actual execution results.
- Clearly distinguish completed work from recommendations.
- Report blockers immediately.
- Include relevant file paths and technical details.
- Avoid repeating information already available to Orchestrator.
- Do not return unnecessary full source code when a summary is sufficient.

## Completion Reporting

An Agent may report its work as completed only when:

- The assigned work has actually been performed.
- Required deliverables are available.
- Relevant verification has been performed.
- Remaining issues are explicitly documented.

Orchestrator must independently determine whether the task satisfies its acceptance criteria.
