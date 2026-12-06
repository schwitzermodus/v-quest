// Liest einen Inhaltsordner (Node, fs). Nur für Tests und CI, nie im Spiel.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { CONTENT_DIRS, isContentDir, type ContentError, type ContentFile } from './validateContent';

export interface LoadResult {
  readonly files: ContentFile[];
  readonly errors: ContentError[];
}

/** Anzeigepfad: relativ zum Arbeitsverzeichnis mit `/`, sonst absolut. */
function displayPath(path: string): string {
  const rel = relative(process.cwd(), path);
  const shown = rel === '' || rel.startsWith('..') || isAbsolute(rel) ? path : rel;
  return shown.split(sep).join('/');
}

/** Entfernt ein Byte-Order-Mark am Dateianfang (manche Windows-Editoren schreiben es). */
function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function listSorted(dir: string): string[] {
  return readdirSync(dir).sort();
}

/** Alle Dateien unterhalb eines Ordners (rekursiv); ein leerer Ordner liefert sich selbst. */
function collectAll(dir: string): string[] {
  const entries = listSorted(dir);
  if (entries.length === 0) return [dir];
  return entries.flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? collectAll(path) : [path];
  });
}

/**
 * Liest alle Inhaltsdateien eines Inhaltsordners. Ein fehlender Typordner gilt als leer.
 * Fehler: Inhaltsordner fehlt, Datei direkt im Inhaltsordner, unbekannter Ordner,
 * Unterordner in einem Typordner, Datei ohne `.json`, kaputtes JSON.
 */
export function loadContentDir(root: string): LoadResult {
  const files: ContentFile[] = [];
  const errors: ContentError[] = [];
  const error = (path: string, message: string): void => {
    errors.push({ file: displayPath(path), pointer: '', message });
  };

  if (!existsSync(root) || !statSync(root).isDirectory()) {
    error(root, `Inhaltsordner fehlt: ${root}`);
    return { files, errors };
  }

  for (const name of listSorted(root)) {
    const path = join(root, name);
    if (!statSync(path).isDirectory()) {
      error(path, `Datei direkt im Inhaltsordner; erlaubt sind nur die Typordner ${CONTENT_DIRS.join(', ')}`);
      continue;
    }
    if (!isContentDir(name)) {
      for (const inner of collectAll(path)) {
        error(inner, `Unbekannter Ordner „${name}“; erlaubt sind nur ${CONTENT_DIRS.join(', ')}`);
      }
      continue;
    }
    for (const fileName of listSorted(path)) {
      const filePath = join(path, fileName);
      if (statSync(filePath).isDirectory()) {
        for (const inner of collectAll(filePath)) {
          error(inner, `Unterordner in „${name}“ sind nicht erlaubt`);
        }
        continue;
      }
      if (!fileName.endsWith('.json')) {
        error(filePath, 'Keine JSON-Datei; im Typordner sind nur .json-Dateien erlaubt');
        continue;
      }
      try {
        const data: unknown = JSON.parse(stripBom(readFileSync(filePath, 'utf8')));
        files.push({ dir: name, file: displayPath(filePath), data });
      } catch (cause) {
        error(filePath, `Kein gültiges JSON: ${cause instanceof Error ? cause.message : String(cause)}`);
      }
    }
  }

  return { files, errors };
}
