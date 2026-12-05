import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import noLiteralUiText from './eslint-rules/no-literal-ui-text.js';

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
);
