import type { IParsedCommandContent } from '../../interfaces/IParsedCommandContent';
import type { IPluginCommandDefinition } from '../../interfaces/IPluginCommandDefinition';
import type { IPluginCommandOptionDefinition } from '../../interfaces/IPluginCommandOptionDefinition';
import type { IPluginCommandOptions } from '../../interfaces/IPluginCommandOptions';
import type { IPluginCommandSubcommandDefinition } from '../../interfaces/IPluginCommandSubcommandDefinition';
import type { IPluginCommandSubcommands } from '../../interfaces/IPluginCommandSubcommands';
import type { TPluginCommandOptionValue } from '../../types/TPluginCommandOptionValue';

function coerceOptionValue(
  option: IPluginCommandOptionDefinition,
  value: string
): TPluginCommandOptionValue {
  return typeof option.defaultValue === 'number' ? Number(value) : value;
}

function findLongOption(
  definition: IPluginCommandDefinition,
  name: string
): IPluginCommandOptionDefinition | undefined {
  return definition.options.find(
    (option: IPluginCommandOptionDefinition): boolean => option.long === name
  );
}

function findShortOption(
  definition: IPluginCommandDefinition,
  short: string
): IPluginCommandOptionDefinition | undefined {
  return definition.options.find(
    (option: IPluginCommandOptionDefinition): boolean => option.short === short
  );
}

function resolveSubcommands(
  definition: IPluginCommandDefinition,
  positionals: string[]
): IPluginCommandSubcommands {
  if (positionals.length === 0) {
    return { cmd: null, args: [] };
  }
  if (definition.subcommands.length > 0) {
    const lower: string = positionals[0].toLowerCase();
    const matched: IPluginCommandSubcommandDefinition | undefined =
      definition.subcommands.find(
        (subcommand: IPluginCommandSubcommandDefinition): boolean =>
          subcommand.name === lower
      );
    if (matched) {
      return { cmd: matched.name, args: positionals.slice(1) };
    }
  }
  return { cmd: null, args: positionals };
}

export function parseCommandContent(
  definition: IPluginCommandDefinition,
  content: string | null
): IParsedCommandContent {
  const tokens: string[] = (content ?? '')
    .trim()
    .split(/\s+/)
    .filter((token: string): boolean => token.length > 0);
  const options: IPluginCommandOptions = {};
  for (const option of definition.options) {
    options[option.key] = option.defaultValue;
  }
  const positionals: string[] = [];
  let help: boolean = false;

  for (let index: number = 0; index < tokens.length; index += 1) {
    const token: string = tokens[index];

    if (token === '--') {
      for (let rest: number = index + 1; rest < tokens.length; rest += 1) {
        positionals.push(tokens[rest]);
      }
      break;
    }

    if (token === '-h' || token === '--help') {
      help = true;
      continue;
    }

    if (token.startsWith('--') && token.length > 2) {
      const body: string = token.slice(2);
      const equalsIndex: number = body.indexOf('=');
      const optionName: string = (
        equalsIndex === -1 ? body : body.slice(0, equalsIndex)
      ).toLowerCase();
      const inlineValue: string | null =
        equalsIndex === -1 ? null : body.slice(equalsIndex + 1);
      const option: IPluginCommandOptionDefinition | undefined = findLongOption(
        definition,
        optionName
      );
      if (!option) {
        positionals.push(token);
        continue;
      }
      if (!option.takesValue) {
        options[option.key] = true;
        continue;
      }
      let value: string | null = inlineValue;
      if (value === null && index + 1 < tokens.length) {
        index += 1;
        value = tokens[index];
      }
      if (value !== null) {
        options[option.key] = coerceOptionValue(option, value);
      }
      continue;
    }

    if (token.startsWith('-') && token.length > 1) {
      const cluster: string = token.slice(1);
      const lowerCluster: string = cluster.toLowerCase();
      let known: boolean = true;
      for (const char of lowerCluster) {
        if (!findShortOption(definition, char)) {
          known = false;
          break;
        }
      }
      if (!known) {
        positionals.push(token);
        continue;
      }
      for (
        let charIndex: number = 0;
        charIndex < lowerCluster.length;
        charIndex += 1
      ) {
        const option: IPluginCommandOptionDefinition | undefined =
          findShortOption(definition, lowerCluster[charIndex]);
        if (!option) {
          continue;
        }
        if (!option.takesValue) {
          options[option.key] = true;
          continue;
        }
        const remainder: string = cluster.slice(charIndex + 1);
        let value: string | null = remainder.length > 0 ? remainder : null;
        if (value === null && index + 1 < tokens.length) {
          index += 1;
          value = tokens[index];
        }
        if (value !== null) {
          options[option.key] = coerceOptionValue(option, value);
        }
        break;
      }
      continue;
    }

    positionals.push(token);
  }

  const subcommands: IPluginCommandSubcommands = resolveSubcommands(
    definition,
    positionals
  );
  return { options, subcommands, help };
}

export function formatCommandHelp(
  definition: IPluginCommandDefinition
): string[] {
  const header: string =
    `${definition.name}` +
    (definition.version.length > 0 ? ` v${definition.version.join('.')}` : '') +
    (definition.description.length > 0 ? ` - ${definition.description}` : '');
  const lines: string[] = [
    header,
    `Usage: $${definition.name} [options] [subcommand]`,
    'Options:',
    '  -h, --help - Show help'
  ];
  for (const option of definition.options) {
    const description: string =
      option.description.length > 0 ? ` - ${option.description}` : '';
    lines.push(
      `  ${option.flags}${description} (default: ${String(option.defaultValue)})`
    );
  }
  if (definition.subcommands.length > 0) {
    lines.push('Subcommands:');
    for (const subcommand of definition.subcommands) {
      const description: string =
        subcommand.description.length > 0 ? ` - ${subcommand.description}` : '';
      lines.push(`  ${subcommand.name}${description}`);
    }
  }
  return lines;
}
