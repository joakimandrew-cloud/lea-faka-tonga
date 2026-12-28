import js from '@eslint/js'
import * as espree from 'espree'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: { ...globals.browser, __TEST_BUILD__: 'readonly' },
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    files: ['plans/*-workflow.js'],
    languageOptions: {
      // The workflow host reads the metadata export and runs the body as an async function.
      // ESLint's built-in module parser turns off globalReturn, so pass it to Espree directly.
      parser: { meta: { name: 'workflow-espree', version: espree.version }, parse: espree.parse },
      parserOptions: { ecmaFeatures: { globalReturn: true } },
      globals: { agent: 'readonly', log: 'readonly', parallel: 'readonly', pipeline: 'readonly' },
    },
  },
])
