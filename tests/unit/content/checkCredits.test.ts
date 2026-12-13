import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkCredits, parseCredits } from '../../../scripts/content/checkCredits';

const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const HEADER = '| Datei | Quelle | Urheber | Lizenz |\n| --- | --- | --- | --- |\n';
const row = (file: string, license = 'CC0', source = 'https://example.org/pack', author = 'Kenney') =>
  `| ${file} | ${source} | ${author} | ${license} |\n`;

/** Legt Credits-Datei und Asset-Dateien (Pfad → Größe in Byte) in einem temporären Ordner an, unabhängig von den echten Dateien. */
function fixture(credits: string, files: Record<string, number>, raw: Record<string, number> = {}) {
  const root = mkdtempSync(join(tmpdir(), 'vquest-credits-'));
  tempDirs.push(root);
  const write = (base: string, entries: Record<string, number>) => {
    for (const [path, size] of Object.entries(entries)) {
      const full = join(root, base, path);
      mkdirSync(join(full, '..'), { recursive: true });
      writeFileSync(full, Buffer.alloc(size));
    }
  };
  write('public', files);
  write('raw', raw);
  mkdirSync(join(root, 'raw'), { recursive: true });
  const creditsPath = join(root, 'CREDITS.md');
  writeFileSync(creditsPath, credits, 'utf8');
  return { creditsPath, publicDir: join(root, 'public'), rawDir: join(root, 'raw') };
}

describe('Credits-Prüfung', () => {
  it('liest die Tabellenzeilen und überspringt Kopf und Trenner', () => {
    expect(parseCredits(`# Titel\n${HEADER}${row('`a/b.png`')}`)).toEqual([
      { file: 'a/b.png', source: 'https://example.org/pack', author: 'Kenney', license: 'CC0' },
    ]);
  });

  it('besteht, wenn jede Datei einen Eintrag mit URL und Lizenz CC0 oder CC-BY hat', () => {
    const options = fixture(HEADER + row('a.png') + row('sub/b.ogg', 'CC-BY 4.0'), { 'a.png': 10, 'sub/b.ogg': 10 });
    const locale = { credits: { attribution: 'Ton von Kenney' } };
    expect(checkCredits({ ...options, locale })).toEqual([]);
  });

  it('meldet eine Datei ohne Eintrag und nennt sie', () => {
    const options = fixture(HEADER + row('a.png'), { 'a.png': 10, 'fehlt.png': 10 });
    expect(checkCredits(options)).toEqual(['Kein Credits-Eintrag für public/assets/fehlt.png']);
  });

  it('meldet eine unzulässige Lizenz wie CC-BY-NC', () => {
    const options = fixture(HEADER + row('a.png', 'CC-BY-NC 4.0'), { 'a.png': 10 });
    expect(checkCredits(options).join('\n')).toContain('Unzulässige Lizenz „CC-BY-NC 4.0“ bei a.png');
  });

  it('erlaubt OFL für Schriften mit mitgeliefertem Lizenztext', () => {
    const options = fixture(HEADER + row('fonts/lilita.woff2', 'OFL-1.1') + row('fonts/OFL-Lilita.txt', 'OFL-1.1'), {
      'fonts/lilita.woff2': 10,
      'fonts/OFL-Lilita.txt': 10,
    });
    expect(checkCredits(options)).toEqual([]);
  });

  it('meldet eine OFL-Schrift ohne Lizenztext im selben Ordner', () => {
    const options = fixture(HEADER + row('fonts/lilita.woff2', 'OFL-1.1'), { 'fonts/lilita.woff2': 10 });
    expect(checkCredits(options).join('\n')).toContain('OFL-Schrift fonts/lilita.woff2 ohne mitgelieferten Lizenztext');
  });

  it('lässt OFL nur für Schriften zu, nicht für Bilder oder Ton', () => {
    const options = fixture(HEADER + row('a.png', 'OFL-1.1'), { 'a.png': 10 });
    expect(checkCredits(options).join('\n')).toContain('Unzulässige Lizenz „OFL-1.1“ bei a.png');
  });

  it('meldet Gesamtgröße über dem Budget', () => {
    const options = fixture(HEADER + row('a.png') + row('b.png'), { 'a.png': 600, 'b.png': 600 });
    expect(checkCredits({ ...options, budgetBytes: 1000 }).join('\n')).toContain('Assets zu groß');
  });

  it('meldet eine Loop-Datei über 200 KB, auch wenn die Gesamtgröße passt', () => {
    const credits = HEADER + row('audio/loop-a.m4a') + row('audio/loop-a.ogg') + row('audio/hit.ogg');
    const options = fixture(credits, { 'audio/loop-a.m4a': 200_001, 'audio/loop-a.ogg': 200_000, 'audio/hit.ogg': 250_000 });
    expect(checkCredits(options)).toEqual(['Loop zu groß: audio/loop-a.m4a mit 200001 Byte, erlaubt höchstens 200000 Byte']);
  });

  it('verlangt für CC-BY im Einsatz die Namensnennung im Spiel, für CC0 nicht', () => {
    const by = fixture(HEADER + row('a.png', 'CC-BY'), { 'a.png': 10 });
    expect(checkCredits({ ...by, locale: {} }).join('\n')).toContain('credits.attribution');
    const zero = fixture(HEADER + row('a.png', 'CC0'), { 'a.png': 10 });
    expect(checkCredits({ ...zero, locale: {} })).toEqual([]);
  });

  it('verlangt auch für fremde Rohdateien unter assets/ keinen Eintrag automatisch, kennt sie aber', () => {
    const options = fixture(HEADER + row('a.png') + row('assets/roh.json'), { 'a.png': 10 }, { 'roh.json': 10 });
    expect(checkCredits(options)).toEqual([]);
  });

  it('meldet einen Eintrag ohne Datei, fehlende Quelle und fehlenden Urheber', () => {
    const options = fixture(HEADER + row('weg.png', 'CC0', 'kein link', ''), {});
    const text = checkCredits(options).join('\n');
    expect(text).toContain('Quelle ohne URL bei weg.png');
    expect(text).toContain('Urheber fehlt bei weg.png');
    expect(text).toContain('Credits-Eintrag ohne Datei: weg.png');
  });
});
