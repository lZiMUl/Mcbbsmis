<!-- split: none -->

# Token and Context Optimization

Rules for managing context, compressing output, and preserving information integrity under token limits.

Optimize context usage across all Agents.

## Context Management

- Provide only task-relevant context to each Agent.
- Avoid sending identical background information repeatedly.
- Reuse established project findings when appropriate.
- Avoid repeatedly reading unchanged files.
- Load files by role: a Subagent reads the mandatory set named in `AGENTS.md` and the files its assignment names, not the whole tree.
- Keep task descriptions concise and specific.
- Share important findings between dependent tasks.
- Avoid unnecessary full-file outputs.

## Output Optimization

- Prefer concise structured reports.
- Return relevant code changes rather than unnecessary explanations.
- Summarize investigation results.
- Include only relevant error logs.
- Avoid duplicate reporting.
- Preserve important technical decisions and constraints.

## Information Integrity

Token optimization must never compromise:

- Technical correctness.
- Security.
- Required implementation details.
- Verification quality.
- User requirements.
