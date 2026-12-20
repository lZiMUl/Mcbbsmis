<!-- split: none -->

# Logging and Log Files

The Pino logger, plus location, path resolution, hygiene and test handling for every log file the project writes.

## Logger

- Logging uses Pino in every workspace that writes logs. Do not add another logging library (log4js, Winston, Bunyan and the like).
- Each workspace has one shared logger module; code imports it instead of creating its own Pino instance.
- Write structured JSON to the log file. `pino-pretty` is for readable console output during local development only, never for files or production.
- Set the level from configuration (for example `LOG_LEVEL`), and set it to `silent` under test (Vitest sets `process.env.VITEST`).
- Use Pino's `redact` option for fields that can carry secrets or personal data, in addition to never logging them.
- Only Node processes log to files; browser code does not write log files.

## Log Files

- All log files are written to `logs/` in the repository root. No log file is written anywhere else: not in `client/`, not in `server/`, not beside source files.
- Resolve the directory from the repository root, not from the current working directory. Workspace scripts run with their own directory as the working directory, so a relative `logs/` would land in the wrong place.
- Provide the directory through a single configuration value (for example `LOG_DIR`) that defaults to `<repository root>/logs` and is validated at startup like any other configuration.
- Create the directory at startup when it is missing.
- Keep log content out of Git: `.gitignore` ignores `logs/*` except `logs/.gitkeep`, which keeps the directory in a fresh clone.
- Name each file after the workspace that writes it (for example `server.log`).
- Never log secrets, tokens, passwords or personal data; redact them before they reach a logger.
- Tests must not write to the real `logs/` files: silence logging under test, or point the log directory at a temporary one.
- Read logs with `tail` or a filter rather than loading a whole file, and put only the relevant lines in a report.
- Do not delete or truncate log files without authorization.
