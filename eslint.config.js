import Module, { createRequire } from 'node:module';
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

const require = createRequire(import.meta.url);

// TypeScript 7 (tsgo) does not expose the JS compiler API required by typescript-eslint.
// Redirect CJS require('typescript') to @typescript/typescript6 during ESLint execution.
const installedTs = require('typescript');
const majorVersion = Number(String(installedTs.versionMajorMinor ?? '0').split('.')[0]);
if (majorVersion >= 7) {
  const ts6Path = require.resolve('@typescript/typescript6');
  const nodeModule = Module;
  const originalResolveFilename = nodeModule._resolveFilename;
  nodeModule._resolveFilename = function (request, parent, isMain, options) {
    if (request === 'typescript') {
      return ts6Path;
    }
    return originalResolveFilename.call(this, request, parent, isMain, options);
  };
}

const { default: tseslint } = await import('typescript-eslint');

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'packages/*/dist/**',
      'packages/*/storybook-static/**',
      'storybook-static/**',
      'coverage/**',
      'packages/*/coverage/**',
      'node_modules/**',
      '.playwright-cli/**',
      '.aistudio/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ['**/*.{ts,tsx,js,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          fixStyle: 'inline-type-imports',
        },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
    },
  }
);
