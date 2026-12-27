import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import importPlugin from 'eslint-plugin-import';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import unusedImports from 'eslint-plugin-unused-imports';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig(
  {
    ignores: [
      '**/*.d.ts',
      '**/*.tgz',
      '**/dist/**',
      '**/cache/**',
      '.yarn/**',
      '.pnp.*',
      // Consumer fixture is typechecked by its own tsconfig against the installed
      // tarball, not the workspace graph — the root project can't resolve its imports.
      '.scripts/verify-pack/fixtures/**',
      // Codemod fixtures import packages the workspace does not install, and their layout is the expected output.
      'packages/codemods/src/transforms/testfixtures/**',
      'coverage',
      'docs',
      'node_modules',
      'eslint.*',
      'vitest.*',
      '.vitepress',
      '.next',
    ],
  },
  {
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: __dirname,
      },
    },
  },
  {
    files: ['packages/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        project: './packages/**/tsconfig.json',
        tsconfigRootDir: __dirname,
      },
    },
  },
  {
    files: ['examples/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        project: './examples/*/tsconfig.json',
        tsconfigRootDir: __dirname,
      },
    },
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  react.configs.flat.recommended,
  // v7 moved the flat-config presets under `configs.flat`; the top-level `recommended-latest`
  // is now eslintrc-shaped and crashes flat config with "plugins must be an object".
  reactHooks.configs.flat['recommended-latest'],
  {
    plugins: {
      'simple-import-sort': simpleImportSort,
      'unused-imports': unusedImports,
      import: importPlugin,
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/strict-boolean-expressions': 'error',
      '@typescript-eslint/consistent-type-definitions': ['warn', 'type'],
      'react/react-in-jsx-scope': 'off',
      'import/extensions': [
        'error',
        {
          '': 'always',
          ts: 'ignorePackages',
          tsx: 'ignorePackages',
          json: 'always',
        },
      ],
      'simple-import-sort/imports': [
        'warn',
        {
          groups: [
            // Side effect imports.
            ['^\\u0000'],
            // Packages. `react` related packages come first.
            ['^react', '^@?\\w'],
            // Internal packages.
            ['^(src)(/.*|$)'],
            // Parent imports. Put `..` last.
            ['^\\.\\.(?!/?$)', '^\\.\\./?$'],
            // Other relative imports. Put same-folder imports and `.` last.
            ['^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
          ],
        },
      ],
      'simple-import-sort/exports': 'warn',
      'no-unused-vars': 'off',
      'unused-imports/no-unused-imports': 'warn',
      'unused-imports/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          varsIgnorePattern: '^_|key$',
          args: 'after-used',
          argsIgnorePattern: '^_',
        },
      ],
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
  {
    // Only implementation code must be free of `any`; tests may use it for mocks and fixtures.
    files: ['**/*.{spec,test}.{ts,tsx}', '**/_internal/test-utils/**'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    files: ['packages/codemods/src/transforms/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-console': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['fs', 'fs/*', 'node:fs', 'node:fs/*'],
              message: 'Return the new source instead. jscodeshift skips the write on a dry run.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[property.name='toSource']",
          message: 'Use applySplices instead. toSource() can drop the BOM and CRLF line endings.',
        },
      ],
    },
  },
  prettierRecommended
);
