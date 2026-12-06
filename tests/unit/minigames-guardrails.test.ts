import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Ein Minispiel bucht nie selbst: Der Rahmen (src/ui/playFlow.ts) prüft und verbucht.
// Es navigiert auch nie selbst: kein Verlauf, keine Navigation, kein Szenenwechsel.
const DIR = fileURLToPath(new URL('../../src/minigames/', import.meta.url));
const FORBIDDEN = [
  /session/i,
  /bookResult/,
  /localStorage/,
  /history\./,
  /from\s+['"][^'"]*(navigation|playFlow)['"]/,
  /\bnavigation\./,
  /scene\.(start|stop|switch|launch|run)\(/,
];

/** Verbotene Treffer in einem Quelltext (für die Entwicklung lesbar). */
function violations(source: string): string[] {
  return FORBIDDEN.filter((pattern) => pattern.test(source)).map((pattern) => pattern.source);
}

describe('Wächter für src/minigames', () => {
  const files = readdirSync(DIR).filter((name) => name.endsWith('.ts'));

  it('es gibt Quelldateien zu prüfen', () => {
    expect(files).toEqual(expect.arrayContaining(['types.ts', 'host.ts', 'result.ts', 'registry.ts', 'placeholder.ts']));
  });

  it.each(files)('%s nutzt weder Spielsitzung, bookResult, lokalen Speicher noch Navigation', (name) => {
    expect(violations(readFileSync(`${DIR}${name}`, 'utf8')), name).toEqual([]);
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
});
