import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Prüft die echte eslint.config.js: Greifen die Leitplanken auf den richtigen Pfaden?
// Dateipfade sind virtuell; ESLint ordnet die Regeln allein über den Pfad zu.
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const eslint = new ESLint({ cwd: repoRoot });

async function ruleIds(code: string, filePath: string): Promise<(string | null)[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return result?.messages.map((message) => message.ruleId) ?? [];
}

describe('Lint-Leitplanken für Spielstand und Spielkern', () => {
  it('localStorage in einer Szene ist verboten', async () => {
    expect(await ruleIds("localStorage.getItem('vquest.save');\n", 'src/scenes/x.ts')).toContain(
      'no-restricted-globals',
    );
  });

  it('window.localStorage in einer Szene ist verboten', async () => {
    expect(await ruleIds("window.localStorage.getItem('vquest.save');\n", 'src/scenes/x.ts')).toContain(
      'no-restricted-properties',
    );
  });

  it('localStorage in src/session.ts ist erlaubt', async () => {
    const ids = await ruleIds(
      "localStorage.getItem('vquest.save');\nwindow.localStorage.getItem('vquest.save');\n",
      'src/session.ts',
    );
    expect(ids).not.toContain('no-restricted-globals');
    expect(ids).not.toContain('no-restricted-properties');
  });

  it('Phaser-Import im Spielkern ist verboten', async () => {
    expect(
      await ruleIds("import Phaser from 'phaser';\nexport const game = Phaser;\n", 'src/core/x.ts'),
    ).toContain('no-restricted-imports');
  });

  it('window im Spielkern ist verboten', async () => {
    expect(await ruleIds('export const w = window;\n', 'src/core/x.ts')).toContain(
      'no-restricted-globals',
    );
  });

  it.each(['document', 'localStorage'])('%s im Spielkern ist verboten', async (name) => {
    expect(await ruleIds(`export const g = ${name};\n`, 'src/core/x.ts')).toContain(
      'no-restricted-globals',
    );
  });

  it('reiner Code im Spielkern bleibt erlaubt', async () => {
    expect(await ruleIds('export const sum = (a: number, b: number): number => a + b;\n', 'src/core/x.ts')).toEqual(
      [],
    );
  });
});
