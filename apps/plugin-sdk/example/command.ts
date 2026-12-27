import { Command, Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type {
  IPlugin,
  IPluginCommandInvocation,
  IPluginRuntimeContext,
  TPluginCommandOptionValue
} from '@lzimul/mcbbsmis-plugin-sdk';

/**
 * Example Mcbbsmis plugin command.
 *
 * Registers the `hello` test command so it can be tried in-game:
 * `hello`, `hello -v`, `hello -n <name>`, `hello world [args...]`.
 */
export default class ExamplePlugin extends Plugin implements IPlugin {
  private command: Command | null = null;

  public onLoad(context: IPluginRuntimeContext): void {
    context.logger.info(`[${context.name}] loaded`);
  }

  public onEnable(context: IPluginRuntimeContext): void {
    const cmd: Command = new Command('hello');
    cmd
      .description('Hello test command')
      .version([1, 0, 0])
      .option('-v, --version', 'Show command version', false)
      .option('-n, --name', 'Name to greet', '');
    const version: string = cmd.getVersion();
    cmd
      .subcommand('world', 'Say hello to the world')
      .execute((invocation: IPluginCommandInvocation): void => {
        if (invocation.options.v === true) {
          invocation.sendMessage(`hello command version ${version}`);
          return;
        }
        if (invocation.subcommands.cmd === 'world') {
          const args: string = invocation.subcommands.args.join(' ');
          invocation.sendMessage(
            args === '' ? 'hello world' : `hello world ${args}`
          );
          return;
        }
        const nameOption: TPluginCommandOptionValue | undefined =
          invocation.options.n;
        const name: string = typeof nameOption === 'string' ? nameOption : '';
        invocation.sendMessage(name === '' ? 'hello' : `hello ${name}`);
      });
    cmd.register(context);
    this.command = cmd;
  }

  public onDisable(context: IPluginRuntimeContext): void {
    this.command?.unregister(context);
    this.command = null;
    context.logger.info(`[${context.name}] disabled`);
  }

  public onUnload(context: IPluginRuntimeContext): void {
    context.logger.info(`[${context.name}] unloaded`);
  }
}
