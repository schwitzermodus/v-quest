import { fileURLToPath } from 'node:url';
import { ESLint, RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';
import rule from '../../eslint-rules/no-literal-ui-text.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parser: tseslint.parser as never, ecmaVersion: 2022, sourceType: 'module' },
});

tester.run('no-literal-ui-text', rule, {
  valid: [
    "this.add.text(0, 0, t('start.title'));",
    'this.add.text(0, 0, label);',
    "this.add.text(0, 0, '');",
    "this.add.text(0, 0, '3');",
    "title.setText(t('start.title'));",
    "title.setText(String(score) + ' / 3'.trim().length);",
    "this.add.image(0, 0, 'logo');",
    "this.scene.start('level-path');",
  ],
  invalid: [
    { code: "this.add.text(0, 0, 'Start');", errors: [{ messageId: 'literal' }] },
    { code: 'this.add.text(0, 0, `Hallo`);', errors: [{ messageId: 'literal' }] },
    { code: "scene.make.text(0, 0, 'Weiter');", errors: [{ messageId: 'literal' }] },
    { code: "title.setText('Bald geht’s los!');", errors: [{ messageId: 'literal' }] },
    { code: "this.add.bitmapText(0, 0, 'font', 'Punkte');", errors: [{ messageId: 'literal' }] },
  ],
});

const minigameCode = "export function start(scene) { scene.add.text(0, 0, 'Hallo'); }";
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

describe('no-literal-ui-text im Projekt', () => {
  it('meldet einen Literaltext in einer Datei unter src/minigames, src/scenes und src/ui', async () => {
    const eslint = new ESLint({ cwd: repoRoot });
    for (const filePath of ['src/minigames/x.ts', 'src/scenes/x.ts', 'src/ui/x.ts']) {
      const [result] = await eslint.lintText(minigameCode, { filePath });
      expect(result?.messages.map((m) => m.ruleId), filePath).toContain('vquest/no-literal-ui-text');
    }
  });

  it('meldet denselben Text außerhalb dieser Ordner nicht', async () => {
    const eslint = new ESLint({ cwd: repoRoot });
    const [result] = await eslint.lintText(minigameCode, { filePath: 'src/core/x.ts' });
    expect(result?.messages.map((m) => m.ruleId)).not.toContain('vquest/no-literal-ui-text');
  });
});
