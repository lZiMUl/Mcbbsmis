<!-- split: remaining permission profiles -> configuration/permission-profiles.md -->

# Read-Only Tool Boundary

Allow and deny tool lists that constrain agents working under strict read-only permissions.

For strict read-only roles such as Observer and Councillor, the built-in permission profile follows a deny-by-default model. The allowed inspection tools are:

- `read`: Read file contents.
- `glob`: Discover files by path patterns.
- `grep`: Search file contents.
- `lsp`: Use available language-server inspection features.
- `list`: List directory contents.
- `codesearch`: Search code where the host provides this tool.
- `ast_grep_search`: Search code using structural patterns.

The following operations are denied to these strict read-only roles:

- `bash`: Shell command execution.
- `edit`: Modify existing files.
- `write`: Create or overwrite files.
- `apply_patch`: Apply file patches.
- `ast_grep_replace`: Perform structural code replacement.
- `task`: Delegate or spawn other Agents, except for the explicitly documented Observer-only dispatch exception for eligible advisor roles on OpenCode v2.
- `question`: Request interactive user input from a background subagent.

The effective tool list may vary with the OpenCode host version and available tools. A tool not explicitly allowed by a strict read-only permission profile must be treated as unavailable.
