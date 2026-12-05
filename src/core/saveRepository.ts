import type { GameState } from './gameState';
import { parseSaveData, toSaveData } from './saveFormat';

/** Speicherschlüssel des Spielstands im Browser. */
export const SAVE_KEY = 'vquest.save';

/** Teilmenge des DOM-Typs `Storage`, damit der Kern ohne Browser testbar bleibt. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Meldet Speicherprobleme für die Entwicklung (z. B. `console.warn`), nie an Spielende. */
export type SaveWarning = (message: string, cause?: unknown) => void;

/** Einzige Schnittstelle, über die Spiellogik und Szenen den Spielstand laden und speichern. */
export interface SaveRepository {
  /** `null`, wenn nichts Gültiges vorhanden ist. Wirft nie. */
  load(): GameState | null;
  /** `false`, wenn das Speichern fehlgeschlagen ist. Wirft nie. */
  save(state: GameState): boolean;
}

const ignoreWarning: SaveWarning = () => undefined;

/** Speichert den Spielstand als JSON in einem `Storage`-ähnlichen Speicher. */
export class StorageSaveRepository implements SaveRepository {
  private readonly storage: StorageLike;
  private readonly key: string;
  private readonly warn: SaveWarning;

  constructor(storage: StorageLike, key: string = SAVE_KEY, warn: SaveWarning = ignoreWarning) {
    this.storage = storage;
    this.key = key;
    this.warn = warn;
  }

  load(): GameState | null {
    let raw: string | null;
    try {
      raw = this.storage.getItem(this.key);
    } catch (error) {
      this.warn('Spielstand konnte nicht gelesen werden', error);
      return null;
    }
    if (raw === null) return null;

    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch (error) {
      this.warn('Spielstand ist kein gültiges JSON und wird ersetzt', error);
      return null;
    }
    const state = parseSaveData(data);
    if (state === null) this.warn('Spielstand ist ungültig oder hat eine unbekannte Version und wird ersetzt');
    return state;
  }

  save(state: GameState): boolean {
    try {
      this.storage.setItem(this.key, JSON.stringify(toSaveData(state)));
      return true;
    } catch (error) {
      this.warn('Spielstand konnte nicht gespeichert werden', error);
      return false;
    }
  }
}

/** Hält den Spielstand nur im Arbeitsspeicher: Rückfall ohne Browser-Speicher und für Tests. */
export class InMemorySaveRepository implements SaveRepository {
  private stored: GameState | null;

  constructor(initial: GameState | null = null) {
    this.stored = initial;
  }

  load(): GameState | null {
    return this.stored;
  }

  save(state: GameState): boolean {
    this.stored = state;
    return true;
  }
}
