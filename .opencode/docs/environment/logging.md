<!-- split: none -->

# Logging and Log Files

The Pino logger, plus location, path resolution, hygiene and test handling for every log file the project writes.

## Logger

- Logging uses Pino in every workspace that writes logs. Do not add another logging library (log4js, Winston, Bunyan and the like).
- Each workspace has one shared logger module; code imports it instead of creating its own Pino instance.
- Log files use the same readable line format as the terminal output, never raw JSON lines and never ANSI color codes: the core formats file lines with `pino-pretty` using the console options with `colorize: false`, and the panel formats them with its own console line formatter.
- Set the level from configuration (for example `LOG_LEVEL`), and set it to `silent` under test (Vitest sets `process.env.VITEST`).
- Use Pino's `redact` option for fields that can carry secrets or personal data, in addition to never logging them.
- Only Node processes log to files; browser code does not write log files.

## Log Files

- All log files are written to `~/.local/state/mcbbsmis/logs/` in the user home directory (Windows: `%USERPROFILE%\.local\state\mcbbsmis\logs`; Linux/macOS: `$HOME/.local/state/mcbbsmis/logs`). No log file is written anywhere else: not in `panel/`, not in `core/`, not beside source files, and not in the repository.
- Resolve the directory from the user home (`os.homedir()`), not from the repository root or the current working directory. Workspace scripts run with their own directory as the working directory, so relative paths would land in the wrong place.
- Provide the directory through a single configuration value (`LOG_DIR`) that defaults to `<user home>/.local/state/mcbbsmis/logs`; a configured override is resolved from the current working directory and is validated at startup like any other configuration.
- Create the directory at startup when it is missing.
- Keep log content out of Git: log files live outside the repository; `.gitignore` still ignores `logs/*` (except `logs/.gitkeep`) for any legacy repository-root logs directory.
- Name each file after the workspace that writes it and the startup time, using `mcbbsmis.<workspace>-<YYYY-MM-DD-HH-mm-ss>.log` (for example `mcbbsmis.core-2026-12-21-09-24-28.log` and `mcbbsmis.panel-2026-12-21-09-24-28.log`). Compute the timestamp once at startup.
- Never log secrets, tokens, passwords or personal data; redact them before they reach a logger.
- Tests must not write to the real user log files: silence logging under test, or point `LOG_DIR` at a temporary directory.
- Read logs with `tail` or a filter rather than loading a whole file, and put only the relevant lines in a report.
- Do not delete or truncate log files without authorization.
