import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { loadContentDir } from '../../../scripts/content/loadContentDir';

const FIXTURE_DATA = fileURLToPath(new URL('../../fixtures/content/valid/data', import.meta.url));

const tempDirs: string[] = [];

/** Legt einen temporären Inhaltsordner mit den angegebenen Dateien an (Pfad → Inhalt). */
function tempContent(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'vquest-content-'));
  tempDirs.push(root);
  for (const [path, content] of Object.entries(files)) {
    const full = join(root, path);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, content, 'utf8');
  }
  return root;
}

const LEVEL = JSON.stringify({
  id: 'test-01',
  titleKey: 'levels.test-01.title',
  mechanic: 'quiz',
  affectedLifeValues: [],
});

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('loadContentDir', () => {
  it('lädt den Beispielsatz vollständig ohne Fehler', () => {
    const { files, errors } = loadContentDir(FIXTURE_DATA);
    expect(errors).toEqual([]);
    expect(files.map((file) => `${file.dir}/${file.file.split('/').pop() ?? ''}`).sort()).toEqual([
      'cards/beispielkarte.json',
      'characters/testfigur.json',
      'dialogues/beispieldialog.json',
      'levels/test-01.json',
      'levels/test-02.json',
      'levels/test-03.json',
      'levels/test-04.json',
      'levels/test-05.json',
      'quizzes/beispielquiz.json',
    ]);
    const level = files.find((file) => file.file.endsWith('test-02.json'));
    expect(level?.data).toMatchObject({ id: 'test-02', mechanic: 'quiz' });
  });

  it('gibt Dateien als Pfad mit Schrägstrichen an', () => {
    const { files } = loadContentDir(FIXTURE_DATA);
    expect(files.every((file) => file.file.endsWith('.json') && !file.file.includes('\\'))).toBe(true);
    expect(files.find((file) => file.dir === 'characters')?.file).toMatch(
      /tests\/fixtures\/content\/valid\/data\/characters\/testfigur\.json$/,
    );
  });

  it('fehlender Typordner gilt als leer', () => {
    const root = tempContent({ 'levels/test-01.json': LEVEL });
    const { files, errors } = loadContentDir(root);
    expect(errors).toEqual([]);
    expect(files).toHaveLength(1);
  });

  it('Inhaltsordner fehlt: Fehler mit Ordnerpfad statt leerer Fehlerliste', () => {
    const root = join(tempContent({}), 'gibt-es-nicht');
    const { files, errors } = loadContentDir(root);
    expect(files).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.message).toContain(root);
  });

  it('Datei direkt im Inhaltsordner ist ein Fehler', () => {
    const root = tempContent({ 'b12.json': LEVEL, 'levels/test-01.json': LEVEL });
    const { files, errors } = loadContentDir(root);
    expect(files).toHaveLength(1);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.file).toMatch(/b12\.json$/);
  });

  it('Datei in einem unbekannten Ordner ist ein Fehler', () => {
    const root = tempContent({ 'recipes/kuchen.json': '{}' });
    const { errors } = loadContentDir(root);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.file).toMatch(/recipes\/kuchen\.json$/);
    expect(errors[0]?.message).toContain('recipes');
  });

  it('Unterordner in einem Typordner ist ein Fehler', () => {
    const root = tempContent({ 'levels/alt/test-01.json': LEVEL });
    const { errors } = loadContentDir(root);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.file).toMatch(/levels\/alt\/test-01\.json$/);
  });

  it('Datei ohne .json ist ein Fehler', () => {
    const root = tempContent({ 'levels/notiz.txt': 'Hallo' });
    const { errors } = loadContentDir(root);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.file).toMatch(/levels\/notiz\.txt$/);
  });

  it('kaputtes JSON ist ein Fehler mit Dateipfad', () => {
    const root = tempContent({ 'levels/test-01.json': '{ "id": "test-01", ' });
    const { files, errors } = loadContentDir(root);
    expect(files).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.file).toMatch(/levels\/test-01\.json$/);
    expect(errors[0]?.message).toContain('JSON');
  });

  it('liest Dateien mit Byte-Order-Mark', () => {
    const root = tempContent({ 'levels/test-01.json': `${String.fromCharCode(0xfeff)}${LEVEL}` });
    const { files, errors } = loadContentDir(root);
    expect(errors).toEqual([]);
    expect(files).toHaveLength(1);
  });
});
