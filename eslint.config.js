import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import noLiteralUiText from './eslint-rules/no-literal-ui-text.js';

const LOCAL_STORAGE_MESSAGE =
  'Spielstand nur über SaveRepository; localStorage ist nur in src/session.ts erlaubt.';
const CORE_MESSAGE = 'src/core bleibt frei von Phaser und Browser-Objekten.';
const PHASER_MESSAGE = 'src/core und src/content bleiben frei von Phaser.';
const VALIDATOR_MESSAGE =
  'Der Inhalts-Validator gehört nicht ins Spiel-Bundle; ajv und scripts/ nur in scripts/ und tests/.';

// Verbotene Importe für das gesamte Spiel (src/**). Eine spätere Konfiguration derselben Regel
// ersetzt die Optionen vollständig; daher bauen die Blöcke unten auf diesen Listen auf.
const VALIDATOR_PATHS = [
  { name: 'ajv', message: VALIDATOR_MESSAGE },
  { name: 'ajv-formats', message: VALIDATOR_MESSAGE },
];
const VALIDATOR_PATTERNS = [
  { group: ['ajv/*', 'ajv-formats/*'], message: VALIDATOR_MESSAGE },
  { regex: '(^|/)scripts/', message: VALIDATOR_MESSAGE },
];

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
  // Importverbote, Block 1 von 2: Der Validator (ajv, scripts/) gelangt nie ins Spiel.
  {
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: VALIDATOR_PATHS, patterns: VALIDATOR_PATTERNS },
      ],
    },
  },
  // Importverbote, Block 2 von 2: dieselbe Liste plus Phaser für Spielkern und Inhaltszugriff
  // (muss nach Block 1 stehen, weil er no-restricted-imports für diese Dateien vollständig ersetzt)
  {
    files: ['src/core/**/*.ts', 'src/content/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...VALIDATOR_PATHS, { name: 'phaser', message: PHASER_MESSAGE }],
          patterns: [...VALIDATOR_PATTERNS, { group: ['phaser/*'], message: PHASER_MESSAGE }],
        },
      ],
    },
  },
  // Spielkern bleibt frei von Browser-Objekten (muss nach dem localStorage-Block oben stehen,
  // weil er no-restricted-globals für src/core vollständig ersetzt)
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'window', message: CORE_MESSAGE },
        { name: 'document', message: CORE_MESSAGE },
        { name: 'localStorage', message: CORE_MESSAGE },
      ],
    },
  },
);
