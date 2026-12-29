import { Command, Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type {
  IPlugin,
  IPluginCommandGroup,
  IPluginCommandInvocation,
  IPluginContext,
  TPluginCommandOptionValue
} from '@lzimul/mcbbsmis-plugin-sdk';

/**
 * Example Mcbbsmis plugin command.
 *
 * Registers the `hello` test command so it can be tried in-game:
 * `hello`, `hello -v`, `hello -n <name>`, `hello world [args...]`,
 * `hello lang set <language>`, `hello lang list`.
 * The `world` subcommand is declared inside a `commandGroup` callback with a
 * group-level `execute(handler)`, the `lang` command group demonstrates nested
 * subcommands with `commandGroup(name, description, callback)`, and the root
 * `execute` handler covers `hello` and its options.
 */
export default class ExamplePlugin extends Plugin implements IPlugin {
  private command: Command | null = null;

  public onLoad(context: IPluginContext): void {
    context.logger.info(`[${context.name}] loaded`);
  }

  public onEnable(context: IPluginContext): void {
    const cmd: Command = new Command('hello');
    cmd
      .description('Hello test command')
      .version([1, 0, 0])
      .option('-v, --version', 'Show command version', false)
      .option('-n, --name', 'Name to greet', '');
    const version: string = cmd.getVersion();
    cmd.commandGroup(
      'world',
      'Say hello to the world',
      (group: IPluginCommandGroup) => {
        group.execute((invocation: IPluginCommandInvocation): void => {
          const args: string = invocation.subcommands.args.join(' ');
          invocation.sendMessage(
            args === '' ? 'hello world' : `hello world ${args}`
          );
        });
      }
    );
    cmd.execute((invocation: IPluginCommandInvocation): void => {
      if (invocation.options.v === true) {
        invocation.sendMessage(`hello command version ${version}`);
        return;
      }
      const nameOption: TPluginCommandOptionValue | undefined =
        invocation.options.n;
      const name: string = typeof nameOption === 'string' ? nameOption : '';
      invocation.sendMessage(name === '' ? 'hello' : `hello ${name}`);
    });
    cmd.commandGroup(
      'lang',
      'Language settings',
      (group: IPluginCommandGroup) => {
        group.subCommand(
          'set',
          'Set the language',
          (invocation: IPluginCommandInvocation): void => {
            const args: string = invocation.subcommands.args.join(' ');
            invocation.sendMessage(
              args === '' ? 'language unchanged' : `language set to ${args}`
            );
          }
        );
        group.subCommand(
          'list',
          'List available languages',
          (invocation: IPluginCommandInvocation): void => {
            invocation.sendMessage('available languages: en_US, zh_CN');
          }
        );
      }
    );
    cmd.register(context);
    this.command = cmd;
  }

  public onDisable(context: IPluginContext): void {
    this.command?.unregister(context);
    this.command = null;
    context.logger.info(`[${context.name}] disabled`);
  }

  public onUnload(context: IPluginContext): void {
    context.logger.info(`[${context.name}] unloaded`);
  }
}
