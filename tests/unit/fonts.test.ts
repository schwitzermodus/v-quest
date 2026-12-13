// Schriften (Spec visual-style): ausgelieferte Dateien, Zeichensatz und Laden vor dem ersten Bild.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import de from '../../locales/de.json';
import { FONT_BODY, FONT_DISPLAY, FONT_FAMILY } from '../../src/config';
import { FONT_FILES, fontFamily, fontReports, fontsReady, loadFonts, SYSTEM_SYMBOLS, type FontEnvironment, type FontFaceLike } from '../../src/ui/fonts';
import { woff2CodePoints } from './woff2Cmap';

const FONT_DIR = fileURLToPath(new URL('../../public/assets/fonts', import.meta.url));
const BUDGET_BYTES = 150 * 1024;

/** Alle Texte aus de.json (samt Schlüsselpfad). */
function strings(value: unknown, path = ''): Array<{ path: string; text: string }> {
  if (typeof value === 'string') return [{ path, text: value }];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) => strings(child, path === '' ? key : `${path}.${key}`));
}

describe('Ausgelieferte Schriften', () => {
  it('liegen als woff2 mit OFL-Lizenztext unter public/assets/fonts und zusammen höchstens 150 KB', () => {
    const files = readdirSync(FONT_DIR);
    for (const spec of FONT_FILES) expect(files, spec.file).toContain(spec.file);
    expect(files).toEqual(expect.arrayContaining(['OFL-LilitaOne.txt', 'OFL-Nunito.txt']));
    const total = files.filter((file) => file.endsWith('.woff2')).reduce((sum, file) => sum + statSync(join(FONT_DIR, file)).size, 0);
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThanOrEqual(BUDGET_BYTES);
  });

  it('enthalten jedes Zeichen aus locales/de.json (auch groß geschrieben) und ×, außer den Systemsymbolen', () => {
    const texts = strings(de);
    // Hinweis des Kritikers: die Sticker-Texte gehören ausdrücklich dazu
    expect(texts.map((entry) => entry.path)).toEqual(expect.arrayContaining(['sticker.zack', 'sticker.combo']));
    const needed = new Set<string>(['×']);
    for (const { text } of texts) for (const char of `${text}${text.toLocaleUpperCase('de')}`) needed.add(char);
    for (const spec of FONT_FILES) {
      const points = woff2CodePoints(readFileSync(join(FONT_DIR, spec.file)));
      const missing = [...needed].filter((char) => !points.has(char.codePointAt(0) ?? 0) && !SYSTEM_SYMBOLS.includes(char));
      expect(missing, `${spec.family} ${spec.weight}: fehlende Zeichen`).toEqual([]);
      // Umlaute, ß, deutsche Anführungszeichen und × sind sicher dabei
      for (const char of 'ÄÖÜäöüß„“‚’–—…×−€‹›') expect(points.has(char.codePointAt(0) ?? 0), `${spec.file} ${char}`).toBe(true);
    }
  });

  it('Systemsymbole fehlen wirklich in beiden Schriften (sonst gehören sie nicht auf die Liste)', () => {
    for (const spec of FONT_FILES) {
      const points = woff2CodePoints(readFileSync(join(FONT_DIR, spec.file)));
      for (const char of SYSTEM_SYMBOLS) expect(points.has(char.codePointAt(0) ?? 0), `${spec.file} ${char}`).toBe(false);
    }
  });
});

class FakeFace implements FontFaceLike {
  status = 'unloaded';
  constructor(
    readonly family: string,
    readonly url: string,
    readonly weight: number,
    private readonly outcome: 'ok' | 'fail' | 'hang',
  ) {}
  load(): Promise<unknown> {
    this.status = 'loading';
    if (this.outcome === 'hang') return new Promise(() => undefined);
    if (this.outcome === 'fail') {
      this.status = 'error';
      return Promise.reject(new Error('404'));
    }
    this.status = 'loaded';
    return Promise.resolve(this);
  }
}

function environment(outcome: 'ok' | 'fail' | 'hang') {
  const faces: FakeFace[] = [];
  const added: FakeFace[] = [];
  const warnings: string[] = [];
  const timers: Array<{ callback: () => void; ms: number; cleared: boolean }> = [];
  const env: FontEnvironment = {
    createFace: (family, url, weight) => {
      const face = new FakeFace(family, url, weight, outcome);
      faces.push(face);
      return face;
    },
    add: (face) => added.push(face as FakeFace),
    setTimeout: (callback, ms) => {
      const timer = { callback, ms, cleared: false };
      timers.push(timer);
      return timer;
    },
    clearTimeout: (handle) => {
      (handle as { cleared: boolean }).cleared = true;
    },
    warn: (message) => warnings.push(message),
  };
  return { env, faces, added, warnings, timers };
}

describe('loadFonts', () => {
  it('Erfolg: je Schnitt ein FontFace vom eigenen Pfad, alle geladen, Schriftrollen aktiv', async () => {
    const { env, faces, added, warnings, timers } = environment('ok');
    await expect(loadFonts(env, '/v-quest/')).resolves.toBe(true);
    expect(faces.map((face) => [face.family, face.weight, face.url])).toEqual([
      ['Lilita One', 400, '/v-quest/assets/fonts/lilita-one-400.woff2'],
      ['Nunito', 700, '/v-quest/assets/fonts/nunito-700.woff2'],
      ['Nunito', 900, '/v-quest/assets/fonts/nunito-900.woff2'],
    ]);
    expect(added).toEqual(faces);
    expect(timers[0]?.ms).toBe(3000);
    expect(timers[0]?.cleared).toBe(true);
    expect(warnings).toEqual([]);
    expect(fontsReady()).toBe(true);
    expect(fontReports().map((report) => report.status)).toEqual(['loaded', 'loaded', 'loaded']);
    expect(fontFamily('display')).toBe(FONT_DISPLAY);
    expect(fontFamily('body')).toBe(FONT_BODY);
  });

  it('Zeitüberschreitung nach 3 s: Rückfall auf die Systemschrift mit Warnung', async () => {
    const { env, warnings, timers } = environment('hang');
    const pending = loadFonts(env, '/');
    timers[0]?.callback();
    await expect(pending).resolves.toBe(false);
    expect(warnings).toHaveLength(1);
    expect(fontsReady()).toBe(false);
    expect(fontFamily('display')).toBe(FONT_FAMILY);
    expect(fontFamily('body')).toBe(FONT_FAMILY);
  });

  it('Dateien nicht erreichbar: sofort Rückfall mit Warnung, kein Fehler', async () => {
    const { env, warnings } = environment('fail');
    await expect(loadFonts(env, '/')).resolves.toBe(false);
    expect(warnings).toHaveLength(1);
    expect(fontsReady()).toBe(false);
    expect(fontReports().map((report) => report.status)).toEqual(['error', 'error', 'error']);
  });
});
