import {
  GameSession,
  InMemorySaveRepository,
  SAVE_KEY,
  StorageSaveRepository,
  type SaveRepository,
  type SaveWarning,
  type StorageLike,
} from './core';

// Meldungen nur für die Entwicklung. Bewusst console.warn statt console.error, damit ein
// beschädigter Spielstand oder gesperrter Speicher nie als Konsolenfehler erscheint.
const warn: SaveWarning = (message, cause) => {
  if (cause === undefined) console.warn(`[Spielstand] ${message}`);
  else console.warn(`[Spielstand] ${message}`, cause);
};

/**
 * Erzeugt die Spielsitzung mit Browser-Speicher. Ist der Speicher nicht erreichbar (der Getter
 * wirft, etwa mit SecurityError), hält die Sitzung den Spielstand nur im Arbeitsspeicher.
 */
export function createBrowserSession(getStorage: () => StorageLike | null | undefined): GameSession {
  let repository: SaveRepository;
  try {
    const storage = getStorage();
    if (storage === null || storage === undefined) throw new Error('Kein lokaler Speicher vorhanden');
    repository = new StorageSaveRepository(storage, SAVE_KEY, warn);
  } catch (error) {
    warn('Lokaler Speicher nicht verfügbar, Spielstand gilt nur für diese Sitzung', error);
    repository = new InMemorySaveRepository();
  }
  return new GameSession(repository);
}

/** Spielsitzung der laufenden Seite. Einzige Stelle im Code mit Zugriff auf `window.localStorage`. */
export const session = createBrowserSession(() => window.localStorage);
