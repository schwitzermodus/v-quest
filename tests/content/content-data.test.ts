// Inhaltsprüfung der echten Spieldaten (CI-Schritt „Inhalte prüfen“, npm run content:check).
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import de from '../../locales/de.json';
import { checkCredits } from '../../scripts/content/checkCredits';
import { loadContentDir } from '../../scripts/content/loadContentDir';
import {
  formatContentErrors,
  isoDateInBerlin,
  validateContent,
  type ContentDir,
} from '../../scripts/content/validateContent';

// Pfad relativ zu dieser Testdatei, nicht zum Arbeitsverzeichnis
const GAME_DATA = fileURLToPath(new URL('../../src/content/data', import.meta.url));

/** Mindestbestand, damit ein falscher Pfad oder ein geleerter Ordner nie als fehlerfrei gilt. */
const MINIMUM: Readonly<Partial<Record<ContentDir, number>>> = { characters: 5, levels: 5 };

describe('Spieldaten', () => {
  const { files, errors: loadErrors } = loadContentDir(GAME_DATA);

  it('erfüllen Schemas, Querverweise, Textschlüssel und Quellenpflicht', () => {
    const errors = [
      ...loadErrors,
      ...validateContent(files, de, { today: isoDateInBerlin(), gameData: true }),
    ];
    expect(errors, `Inhaltsprüfung fehlgeschlagen:\n${formatContentErrors(errors)}`).toEqual([]);
  });

  it.each(Object.entries(MINIMUM))('enthalten mindestens die erwartete Anzahl %s', (dir, minimum) => {
    const found = files.filter((file) => file.dir === dir).length;
    expect(
      found,
      `Zu wenige Spieldaten in ${dir}: ${found} gefunden, mindestens ${minimum} erwartet (Ordner ${GAME_DATA})`,
    ).toBeGreaterThanOrEqual(minimum ?? 0);
  });
});

describe('Asset-Credits', () => {
  it('führen jede Datei unter public/assets mit Quelle und Lizenz CC0 oder CC-BY und halten das Größenbudget', () => {
    const errors = checkCredits({
      creditsPath: fileURLToPath(new URL('../../assets/CREDITS.md', import.meta.url)),
      publicDir: fileURLToPath(new URL('../../public/assets', import.meta.url)),
      rawDir: fileURLToPath(new URL('../../assets', import.meta.url)),
      locale: de,
    });
    expect(errors, `Credits-Prüfung fehlgeschlagen:\n${errors.join('\n')}`).toEqual([]);
  });
});
