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
    return { cmd: null, path: [], args: [] };
  }
  const path: string[] = [];
  let current: IPluginCommandSubcommandDefinition[] = definition.subcommands;
  let matched: IPluginCommandSubcommandDefinition | undefined = void 0;
  let index: number = 0;
  while (index < positionals.length && current.length > 0) {
    const lower: string = positionals[index].toLowerCase();
    const next: IPluginCommandSubcommandDefinition | undefined = current.find(
      (subcommand: IPluginCommandSubcommandDefinition): boolean =>
        subcommand.name === lower
    );
    if (next === void 0) {
      break;
    }
    matched = next;
    path.push(next.name);
    current = next.subcommands;
    index += 1;
  }
  if (matched === void 0) {
    return { cmd: null, path: [], args: positionals };
  }
  return {
    cmd: matched.name,
    path,
    args: positionals.slice(index)
  };
}

export function findSubcommandChain(
  definition: IPluginCommandDefinition,
  path: string[]
): IPluginCommandSubcommandDefinition[] {
  const chain: IPluginCommandSubcommandDefinition[] = [];
  let current: IPluginCommandSubcommandDefinition[] = definition.subcommands;
  for (const segment of path) {
    const next: IPluginCommandSubcommandDefinition | undefined = current.find(
      (subcommand: IPluginCommandSubcommandDefinition): boolean =>
        subcommand.name === segment
    );
    if (next === void 0) {
      break;
    }
    chain.push(next);
    current = next.subcommands;
  }
  return chain;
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

function appendOptionLines(
  lines: string[],
  options: IPluginCommandOptionDefinition[]
): void {
  for (const option of options) {
    const description: string =
      option.description.length > 0 ? ` - ${option.description}` : '';
    lines.push(
      `  ${option.flags}${description} (default: ${String(option.defaultValue)})`
    );
  }
}

function appendSubcommandLines(
  lines: string[],
  subcommands: IPluginCommandSubcommandDefinition[],
  depth: number
): void {
  const indent: string = '  '.repeat(depth);
  for (const subcommand of subcommands) {
    const description: string =
      subcommand.description.length > 0 ? ` - ${subcommand.description}` : '';
    lines.push(`${indent}${subcommand.name}${description}`);
    if (subcommand.subcommands.length > 0) {
      appendSubcommandLines(lines, subcommand.subcommands, depth + 1);
    }
  }
}

export function formatCommandHelp(
  definition: IPluginCommandDefinition,
  path?: string[]
): string[] {
  if (path !== void 0 && path.length > 0) {
    const chain: IPluginCommandSubcommandDefinition[] = findSubcommandChain(
      definition,
      path
    );
    if (chain.length === path.length) {
      const node: IPluginCommandSubcommandDefinition = chain[chain.length - 1];
      const header: string =
        `${definition.name} ${path.join(' ')}` +
        (node.description.length > 0 ? ` - ${node.description}` : '');
      const lines: string[] = [
        header,
        node.subcommands.length > 0
          ? `Usage: $${definition.name} ${path.join(' ')} [options] [subcommand]`
          : `Usage: $${definition.name} ${path.join(' ')} [args]`,
        'Options:',
        '  -h, --help - Show help'
      ];
      appendOptionLines(lines, definition.options);
      if (node.subcommands.length > 0) {
        lines.push('Subcommands:');
        appendSubcommandLines(lines, node.subcommands, 1);
      }
      return lines;
    }
  }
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
  appendOptionLines(lines, definition.options);
  if (definition.subcommands.length > 0) {
    lines.push('Subcommands:');
    appendSubcommandLines(lines, definition.subcommands, 1);
  }
  return lines;
}
