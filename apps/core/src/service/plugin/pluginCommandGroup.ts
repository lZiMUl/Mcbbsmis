import type { IPluginCommandGroup } from '../../interfaces/IPluginCommandGroup';
import type { IPluginCommandSubcommandDefinition } from '../../interfaces/IPluginCommandSubcommandDefinition';
import type { TPluginCommandGroupCallback } from '../../types/TPluginCommandGroupCallback';
import type { TPluginCommandHandler } from '../../types/TPluginCommandHandler';

function normalizeSubcommandName(name: string): string {
  const normalizedName: string = name.trim().toLowerCase();
  if (normalizedName.length === 0 || /\s/.test(normalizedName)) {
    throw new Error(`Invalid command subcommand name: "${name}".`);
  }
  return normalizedName;
}

function assertSubcommandHandler(
  handler: TPluginCommandHandler | undefined
): void {
  if (handler !== void 0 && typeof handler !== 'function') {
    throw new Error('Command subcommand handler must be a function.');
  }
}

function assertCommandHandler(handler: TPluginCommandHandler): void {
  if (typeof handler !== 'function') {
    throw new Error('Command handler must be a function.');
  }
}

export function addSubcommandDefinition(
  parent: { subcommands: IPluginCommandSubcommandDefinition[] },
  name: string,
  description: string,
  handler?: TPluginCommandHandler
): IPluginCommandSubcommandDefinition {
  assertSubcommandHandler(handler);
  const normalizedName: string = normalizeSubcommandName(name);
  const duplicate: boolean = parent.subcommands.some(
    (existing: IPluginCommandSubcommandDefinition): boolean =>
      existing.name === normalizedName
  );
  if (duplicate) {
    throw new Error(
      `Command subcommand "${normalizedName}" is already defined.`
    );
  }
  const child: IPluginCommandSubcommandDefinition = {
    name: normalizedName,
    description,
    handler: handler ?? null,
    subcommands: []
  };
  parent.subcommands.push(child);
  return child;
}

export function assertCommandGroupCallback(
  callback: TPluginCommandGroupCallback
): void {
  if (typeof callback !== 'function') {
    throw new Error('Command group callback must be a function.');
  }
}

export class PluginCommandGroup implements IPluginCommandGroup {
  private readonly definition: IPluginCommandSubcommandDefinition;

  public constructor(definition: IPluginCommandSubcommandDefinition) {
    this.definition = definition;
  }

  public description(description: string): void {
    this.definition.description = description;
  }

  public execute(handler: TPluginCommandHandler): void {
    assertCommandHandler(handler);
    this.definition.handler = handler;
  }

  public subCommand(
    name: string,
    description: string,
    handler?: TPluginCommandHandler
  ): void {
    addSubcommandDefinition(this.definition, name, description, handler);
  }

  public commandGroup(
    name: string,
    description: string,
    callback: TPluginCommandGroupCallback
  ): void {
    assertCommandGroupCallback(callback);
    const child: IPluginCommandSubcommandDefinition = addSubcommandDefinition(
      this.definition,
      name,
      description
    );
    callback(new PluginCommandGroup(child));
  }
}
