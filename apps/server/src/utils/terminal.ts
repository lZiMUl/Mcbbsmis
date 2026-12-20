export function isInteractiveTerminal(
  stdin: NodeJS.ReadStream | undefined = process.stdin,
  stdout: NodeJS.WriteStream | undefined = process.stdout
): boolean {
  return Boolean(stdin?.isTTY === true && stdout?.isTTY === true);
}

export function isTurboManaged(env: NodeJS.ProcessEnv = process.env): boolean {
  return typeof env.TURBO_HASH === 'string' && env.TURBO_HASH.length > 0;
}

export function canPromptUser(
  stdin: NodeJS.ReadStream | undefined = process.stdin,
  stdout: NodeJS.WriteStream | undefined = process.stdout,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return isInteractiveTerminal(stdin, stdout) && !isTurboManaged(env);
}
