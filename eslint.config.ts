import { defineConfig, globalIgnores } from 'eslint/config';
import type { Linter } from 'eslint';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import json from '@eslint/json';
import js from '@eslint/js';
import css from '@eslint/css';
import markdown from '@eslint/markdown';

const clientFiles: string[] = ['apps/client/**/*.{js,jsx,mjs,ts,tsx,mts,cts}'];

const restrictedAreas: string[] = [
  '**/tests/**',
  '**/scripts/**',
  '**/templates/**'
];

function withRestrictedAreas(configs: Linter.Config[]): Linter.Config[] {
  return configs.map((config: Linter.Config): Linter.Config => ({
    ...config,
    ignores: [...(config.ignores ?? []), ...restrictedAreas]
  }));
}

const nextConfigs: Linter.Config[] = [];

for (const config of [...nextVitals, ...nextTs] as Linter.Config[]) {
  if (config.ignores && !config.rules && !config.plugins) {
    continue;
  }

  nextConfigs.push({
    ...config,
    files: clientFiles,
    ignores: [...(config.ignores ?? []), ...restrictedAreas]
  });
}

export default defineConfig([
  ...nextConfigs,
  {
    files: clientFiles,
    ignores: restrictedAreas,
    languageOptions: {
      globals: { ...globals.browser }
    },
    rules: {
      '@next/next/no-html-link-for-pages': 'off'
    }
  },
  globalIgnores(
    [
      '.agents/**',
      '**/.next/**',
      '**/.turbo/**',
      '.opencode/**',
      '**/docs/**',
      '**/build/**',
      '**/lib/**',
      '**/config/**',
      '**/public/**',
      '**/next-env.d.ts',
      'AGENTS.md',
      '**/CHANGELOG.md',
      'package-lock.json'
    ],
    'default'
  ),
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    ignores: restrictedAreas,
    plugins: {
      js
    },
    extends: ['js/recommended'],
    languageOptions: {
      parser: tseslint.parser,
      globals: { ...globals.node },
      ecmaVersion: 'latest',
      sourceType: 'module'
    },
    rules: {
      curly: [2, 'all'],
      strict: 2,
      'use-isnan': 2,
      'valid-typeof': 2,
      'prefer-spread': 0,
      'prefer-reflect': 0,
      'no-undef': 1,
      'no-undef-init': 2,
      'no-undefined': 2,
      'no-underscore-dangle': 1,
      'no-unreachable': 2,
      'no-unused-expressions': 2,
      'no-use-before-define': 2,
      'no-useless-call': 2,
      'no-new-func': 1,
      'no-new-object': 2,
      'no-new-require': 2,
      'no-div-regex': 1,
      'no-dupe-keys': 2,
      'no-dupe-args': 2,
      'no-duplicate-case': 2,
      'no-else-return': 2,
      'no-empty': 2,
      'no-empty-character-class': 2,
      'no-eq-null': 2,
      'no-eval': 1,
      'no-ex-assign': 2,
      'no-extend-native': 2,
      'no-extra-bind': 2,
      'no-extra-boolean-cast': 2,
      'no-fallthrough': 1,
      'no-func-assign': 2,
      'no-implicit-coercion': 1,
      'no-implied-eval': 2
    }
  },
  ...withRestrictedAreas(tseslint.configs.recommended as Linter.Config[]),
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    ignores: restrictedAreas,
    rules: {
      '@typescript-eslint/typedef': [
        'error',
        {
          variableDeclaration: true,
          arrowParameter: true,
          parameter: true,
          propertyDeclaration: true,
          memberVariableDeclaration: true
        }
      ],
      '@typescript-eslint/explicit-function-return-type': 'error'
    }
  },
  {
    files: [
      '**/tests/**/*.{ts,tsx,mts,cts}',
      '**/scripts/**/*.{ts,mts,cts,js,mjs,cjs}',
      '**/templates/**/*.{ts,mts,cts,js,mjs,cjs,tsx,jsx}'
    ],
    languageOptions: {
      parser: tseslint.parser,
      ecmaVersion: 'latest',
      sourceType: 'module'
    },
    rules: {
      'no-undefined': 2,
      'no-undef-init': 2
    }
  },
  {
    files: ['**/*.{js,jsx,mjs,cjs}'],
    rules: {
      'no-undefined': 2,
      'no-undef-init': 2
    }
  },
  {
    files: ['**/*.json'],
    plugins: { json },
    language: 'json/json',
    extends: ['json/recommended']
  },
  {
    files: ['**/*.jsonc'],
    plugins: { json },
    language: 'json/jsonc',
    extends: ['json/recommended']
  },
  {
    files: ['**/*.json5'],
    plugins: { json },
    language: 'json/json5',
    extends: ['json/recommended']
  },
  {
    files: ['**/*.md'],
    plugins: { markdown },
    language: 'markdown/gfm',
    extends: ['markdown/recommended']
  },
  {
    files: ['**/*.css'],
    plugins: { css },
    language: 'css/css',
    extends: ['css/recommended']
  }
]);
