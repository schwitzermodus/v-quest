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

  it('Phaser-Import im Inhaltszugriff ist verboten', async () => {
    const ids = await ruleIds("import Phaser from 'phaser';\nexport const game = Phaser;\n", 'src/content/x.ts');
    expect(ids.filter((id) => id === 'no-restricted-imports')).toHaveLength(1);
  });

  it.each(['src/content/x.ts', 'src/core/x.ts', 'src/scenes/x.ts'])(
    'Ajv-Import in %s ist verboten',
    async (filePath) => {
      const ids = await ruleIds("import Ajv from 'ajv';\nexport const validator = Ajv;\n", filePath);
      expect(ids.filter((id) => id === 'no-restricted-imports')).toHaveLength(1);
    },
  );

  it.each(['src/content/x.ts', 'src/scenes/x.ts'])('ajv-formats-Import in %s ist verboten', async (filePath) => {
    const ids = await ruleIds("import addFormats from 'ajv-formats';\nexport const f = addFormats;\n", filePath);
    expect(ids.filter((id) => id === 'no-restricted-imports')).toHaveLength(1);
  });

  it.each(['src/content/x.ts', 'src/scenes/x.ts'])('Import aus scripts/ in %s ist verboten', async (filePath) => {
    const ids = await ruleIds(
      "import { validateContent } from '../../scripts/content/validateContent';\nexport const v = validateContent;\n",
      filePath,
    );
    expect(ids.filter((id) => id === 'no-restricted-imports')).toHaveLength(1);
  });

  it('Ajv-Import unter scripts/ ist erlaubt', async () => {
    const ids = await ruleIds("import Ajv from 'ajv';\nexport const validator = Ajv;\n", 'scripts/content/x.ts');
    expect(ids).not.toContain('no-restricted-imports');
  });

  it('Phaser-Import in einer Szene bleibt erlaubt', async () => {
    const ids = await ruleIds("import Phaser from 'phaser';\nexport const game = Phaser;\n", 'src/scenes/x.ts');
    expect(ids).not.toContain('no-restricted-imports');
  });

  it('reiner Code im Spielkern bleibt erlaubt', async () => {
    expect(await ruleIds('export const sum = (a: number, b: number): number => a + b;\n', 'src/core/x.ts')).toEqual(
      [],
    );
  });
});
