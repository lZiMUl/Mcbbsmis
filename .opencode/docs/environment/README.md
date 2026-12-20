<!-- split: none -->

# Environment

Environment playbook for this project: stack choices, directory layout, log files, the scripts and tests used to verify work, and the MCP services agents may use.

## Files

| File                                               | Covers                                                                                               | Open when                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [`directory-layout.md`](directory-layout.md)       | Which directory holds what, and what is committed                                                    | Creating a file, a directory or a `.gitignore` entry                   |
| [`stack.md`](stack.md)                             | The fixed test runner and logger, and when Next.js-specific rules apply                              | Following a framework-specific rule, or adding framework configuration |
| [`logging.md`](logging.md)                         | The Pino logger, location, path resolution, hygiene and test handling of log files                   | Writing or reading logs, or configuring a logger                       |
| [`testing-and-scripts.md`](testing-and-scripts.md) | The `tests/` and `scripts/` directories, the Vitest runner, how tests are run, and rules for scripts | Writing a test, writing a script, or reporting test results            |
| [`mcp-services.md`](mcp-services.md)               | Which MCP services may be used, by whom, and how the Orchestrator briefs Subagents from memory       | Calling an MCP tool, saving to memory, or writing an assignment        |

## Reading order

1. [`directory-layout.md`](directory-layout.md)
2. [`stack.md`](stack.md)
3. [`logging.md`](logging.md)
4. [`testing-and-scripts.md`](testing-and-scripts.md)
5. [`mcp-services.md`](mcp-services.md)

Layout comes first because the other files refer to its directories.

## Related

- [`../typescript/type-extraction.md`](../typescript/type-extraction.md) — the `apps/client/src/interfaces/`, `apps/client/src/types/` and `apps/client/src/enums/` directories.
- [`../../../.agents/lZiMUl/guidelines/testing.md`](../../../.agents/lZiMUl/guidelines/testing.md) — the baseline obligation to report only executed tests.
- [`../../../.agents/lZiMUl/policies/security.md`](../../../.agents/lZiMUl/policies/security.md) — the untrusted-data and external-transmission rules the MCP services fall under.
