import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Ein Minispiel bucht nie selbst: Der Rahmen (src/ui/playFlow.ts) prüft und verbucht.
const DIR = fileURLToPath(new URL('../../src/minigames/', import.meta.url));
const FORBIDDEN = [/session/i, /bookResult/, /localStorage/];

/** Verbotene Treffer in einem Quelltext (für die Entwicklung lesbar). */
function violations(source: string): string[] {
  return FORBIDDEN.filter((pattern) => pattern.test(source)).map((pattern) => pattern.source);
}

describe('Wächter für src/minigames', () => {
  const files = readdirSync(DIR).filter((name) => name.endsWith('.ts'));

  it('es gibt Quelldateien zu prüfen', () => {
    expect(files).toEqual(expect.arrayContaining(['types.ts', 'host.ts', 'result.ts', 'registry.ts', 'placeholder.ts']));
  });

  it.each(files)('%s importiert weder Spielsitzung noch bookResult noch lokalen Speicher', (name) => {
    expect(violations(readFileSync(`${DIR}${name}`, 'utf8')), name).toEqual([]);
  });

  it('Gegenbeleg: die Erkennung meldet einen Import der Spielsitzung', () => {
    expect(violations("import { session } from '../session';\n")).not.toEqual([]);
    expect(violations('session.bookResult(input);')).toEqual(expect.arrayContaining(['bookResult']));
    expect(violations("window.localStorage.getItem('x');")).toEqual(['localStorage']);
  });
});
