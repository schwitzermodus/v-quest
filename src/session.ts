import { AudioService } from './audio/audioService';
import {
  GameSession,
  InMemorySaveRepository,
  SAVE_KEY,
  StorageSaveRepository,
  type SaveRepository,
  type SaveWarning,
  type StorageLike,
} from './core';
import { isPreviewMode } from './preview';

// Meldungen nur für die Entwicklung. Bewusst console.warn statt console.error, damit ein
// beschädigter Spielstand oder gesperrter Speicher nie als Konsolenfehler erscheint.
const warn: SaveWarning = (message, cause) => {
  if (cause === undefined) console.warn(`[Spielstand] ${message}`);
  else console.warn(`[Spielstand] ${message}`, cause);
};

export interface BrowserSessionOptions {
  /** Vorschau-Modus: eigener Spielstand im Arbeitsspeicher, der Speicher wird nie angefasst. */
  readonly preview?: boolean;
}

/**
 * Erzeugt die Spielsitzung mit Browser-Speicher. Ist der Speicher nicht erreichbar (der Getter
 * wirft, etwa mit SecurityError), hält die Sitzung den Spielstand nur im Arbeitsspeicher.
 * Im Vorschau-Modus wird der Getter gar nicht aufgerufen.
 */
export function createBrowserSession(
  getStorage: () => StorageLike | null | undefined,
  options: BrowserSessionOptions = {},
): GameSession {
  if (options.preview === true) return new GameSession(new InMemorySaveRepository());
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

/** `true`, wenn die laufende Seite mit `?vorschau` geöffnet wurde. Ohne Browser immer `false`. */
export const previewMode = typeof window !== 'undefined' && isPreviewMode(window.location.search);

/** Spielsitzung der laufenden Seite. Einzige Stelle im Code mit Zugriff auf `window.localStorage`. */
export const session = createBrowserSession(() => window.localStorage, { preview: previewMode });

/**
 * Ton der laufenden Seite. Der Zustand liegt unter `vquest.audio`, nicht im Spielstand. Ist der Speicher
 * nicht erreichbar, gilt der Schalter nur für diese Sitzung (ohne Fehlermeldung).
 */
export function createBrowserAudio(getStorage: () => StorageLike | null | undefined): AudioService {
  const storage = ((): StorageLike | null => {
    try {
      return getStorage() ?? null;
    } catch {
      return null;
    }
  })();
  return new AudioService({ storage, warn: (message, cause) => console.warn(`[Ton] ${message}`, cause) });
}

export const audio = createBrowserAudio(() => window.localStorage);
