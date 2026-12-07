import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Ein Minispiel bucht nie selbst: Der Rahmen (src/ui/playFlow.ts) prüft und verbucht.
// Es navigiert auch nie selbst: kein Verlauf, keine Navigation, kein Szenenwechsel.
// Zufall kommt nur aus dem Startwert der Eingabe: kein Math.random.
// Geprüft wird src/minigames samt aller Unterordner.
const DIR = fileURLToPath(new URL('../../src/minigames/', import.meta.url));
const FORBIDDEN = [
  /session/i,
  /bookResult/,
  /localStorage/,
  /history\./,
  /from\s+['"][^'"]*(navigation|playFlow)['"]/,
  /\bnavigation\./,
  /scene\.(start|stop|switch|launch|run)\(/,
  /Math\.random/,
];

/** Verbotene Treffer in einem Quelltext (für die Entwicklung lesbar). */
function violations(source: string): string[] {
  return FORBIDDEN.filter((pattern) => pattern.test(source)).map((pattern) => pattern.source);
}

/** Alle `.ts`-Dateien unter `dir`, rekursiv, als Pfad relativ zu `root` mit Schrägstrichen. */
function sourceFiles(dir: string, root = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path, root);
    return entry.name.endsWith('.ts') ? [relative(root, path).split(sep).join('/')] : [];
  });
}

describe('Wächter für src/minigames', () => {
  const files = sourceFiles(DIR);

  it('es gibt Quelldateien zu prüfen, auch in Unterordnern', () => {
    expect(files).toEqual(
      expect.arrayContaining([
        'types.ts',
        'host.ts',
        'result.ts',
        'registry.ts',
        'placeholder.ts',
        'reaction/rules.ts',
        'reaction/random.ts',
        'reaction/index.ts',
        'reaction/productView.ts',
      ]),
    );
  });

  it.each(files)('%s nutzt weder Spielsitzung, bookResult, lokalen Speicher, Navigation noch Math.random', (name) => {
    expect(violations(readFileSync(join(DIR, name), 'utf8')), name).toEqual([]);
  });

  it('Gegenbeleg: die Erkennung meldet einen Import der Spielsitzung', () => {
    expect(violations("import { session } from '../session';\n")).not.toEqual([]);
    expect(violations('session.bookResult(input);')).toEqual(expect.arrayContaining(['bookResult']));
    expect(violations("window.localStorage.getItem('x');")).toEqual(['localStorage']);
  });

  it('Gegenbeleg: die Erkennung meldet Navigation, Verlauf und Szenenwechsel', () => {
    expect(violations('history.back();')).not.toEqual([]);
    expect(violations("import { Navigation } from '../ui/navigation';\n")).not.toEqual([]);
    expect(violations("import { runPlay } from '../ui/playFlow';\n")).not.toEqual([]);
    expect(violations('this.navigation.requestBack();')).not.toEqual([]);
    expect(violations("host.scene.scene.start('path');")).not.toEqual([]);
    expect(violations('// Rahmen: src/ui/playFlow.ts')).toEqual([]);
  });

  it('Gegenbeleg: Beispieltext eines Unterordners mit Math.random() und Import der Spielsitzung', () => {
    // So sähe etwa src/minigames/reaction/beispiel.ts aus
    const example = "import '../../session';\nexport const roll = (): number => Math.random();\n";
    expect(violations(example)).toEqual(expect.arrayContaining(['session', 'Math\\.random']));
  });
});
