import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import noLiteralUiText from './eslint-rules/no-literal-ui-text.js';

const LOCAL_STORAGE_MESSAGE =
  'Spielstand nur über SaveRepository; localStorage ist nur in src/session.ts erlaubt.';
const CORE_MESSAGE = 'src/core bleibt frei von Phaser und Browser-Objekten.';

export default tseslint.config(
  { ignores: ['dist/', 'coverage/', 'playwright-report/', 'test-results/', 'node_modules/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ['src/scenes/**/*.ts', 'src/ui/**/*.ts', 'src/minigames/**/*.ts'],
    plugins: { vquest: { rules: { 'no-literal-ui-text': noLiteralUiText } } },
    rules: { 'vquest/no-literal-ui-text': 'error' },
  },
  // Spielstand nur über SaveRepository: localStorage einzig in der Browser-Anbindung src/session.ts
  {
    files: ['src/**/*.ts'],
    ignores: ['src/session.ts'],
    rules: {
      'no-restricted-globals': ['error', { name: 'localStorage', message: LOCAL_STORAGE_MESSAGE }],
      'no-restricted-properties': [
        'error',
        { object: 'window', property: 'localStorage', message: LOCAL_STORAGE_MESSAGE },
        { object: 'globalThis', property: 'localStorage', message: LOCAL_STORAGE_MESSAGE },
      ],
    },
  },
  // Spielkern bleibt frei von Phaser und Browser-Objekten (muss nach dem Block oben stehen,
  // weil er no-restricted-globals für src/core vollständig ersetzt)
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'phaser', message: CORE_MESSAGE }],
          patterns: [{ group: ['phaser/*'], message: CORE_MESSAGE }],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: CORE_MESSAGE },
        { name: 'document', message: CORE_MESSAGE },
        { name: 'localStorage', message: CORE_MESSAGE },
      ],
    },
  },
);
