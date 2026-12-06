import {
  applyLifeValueChanges,
  DEFAULT_LIFE_VALUES,
  type LifeValueChanges,
  type LifeValues,
} from './lifeValues';
import { getStationStars, isStars, isUnlocked, type Stars, type StationStars } from './progress';

/** Zustand einer Figur: Lebenswerte und beste Sterne je gespielter Station. */
export interface CharacterState {
  readonly lifeValues: LifeValues;
  readonly stars: StationStars;
}

/** Gesamter Spielstand. Wird nie verändert, sondern bei jeder Verbuchung neu erzeugt. */
export interface GameState {
  readonly characters: Readonly<Record<string, CharacterState>>;
  /** IDs der gesehenen Wissenskarten, global, in der Reihenfolge des ersten Sehens. */
  readonly seenCards: readonly string[];
}

/** Ergebnis eines Versuchs an einer Station. */
export interface ResultInput {
  readonly characterId: string;
  /** Geordnete Stations-IDs des Level-Pfads der Figur. */
  readonly path: readonly string[];
  readonly stationId: string;
  /** Wird auf 0, 1, 2 oder 3 geprüft. */
  readonly stars: number;
  /** Wird auf bekannte Schlüssel und endliche Zahlen geprüft. */
  readonly lifeValueChanges?: LifeValueChanges;
  /** IDs der gesehenen Wissenskarten (nicht leere Zeichenketten). Wiederholungen entfallen. */
  readonly cardIds?: readonly string[];
}

/** Ablehnungsgrund für die Entwicklung, kein Text für Spielende. */
export type BookRejectionReason =
  | 'invalid-character'
  | 'invalid-stars'
  | 'invalid-life-value-change'
  | 'invalid-cards'
  | 'unknown-station'
  | 'station-locked';

export type BookResult =
  | { readonly ok: true; readonly state: GameState }
  | { readonly ok: false; readonly reason: BookRejectionReason };

export function createInitialState(): GameState {
  return { characters: {}, seenCards: [] };
}

const NEW_CHARACTER: CharacterState = Object.freeze({
  lifeValues: DEFAULT_LIFE_VALUES,
  stars: Object.freeze({}),
});

/** Zustand einer Figur. Ohne Eintrag gelten Startwerte; der Spielstand bleibt unverändert. */
export function getCharacter(state: GameState, characterId: string): CharacterState {
  return Object.hasOwn(state.characters, characterId)
    ? (state.characters[characterId] ?? NEW_CHARACTER)
    : NEW_CHARACTER;
}

function isValidCharacterId(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isValidCardIds(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((id) => typeof id === 'string' && id !== '');
}

/** Hängt neue IDs hinten an; bereits bekannte (auch innerhalb der Eingabe) entfallen. */
function appendNewCards(seen: readonly string[], cardIds: readonly string[]): readonly string[] {
  const result = [...seen];
  for (const id of cardIds) if (!result.includes(id)) result.push(id);
  return result;
}

/**
 * Verbucht ein Ergebnis als Ganzes oder lehnt es als Ganzes ab. Der übergebene Zustand bleibt
 * immer unverändert. Prüfreihenfolge: Figur, Sterne, Lebenswert-Änderungen, Karten,
 * Station im Pfad, Station offen.
 */
export function bookResult(state: GameState, input: ResultInput): BookResult {
  const { characterId, path, stationId, stars, lifeValueChanges, cardIds = [] } = input;

  if (!isValidCharacterId(characterId)) return { ok: false, reason: 'invalid-character' };
  if (!isStars(stars)) return { ok: false, reason: 'invalid-stars' };

  const character = getCharacter(state, characterId);
  const lifeValues = applyLifeValueChanges(character.lifeValues, lifeValueChanges);
  if (!lifeValues.ok) return { ok: false, reason: 'invalid-life-value-change' };

  if (!isValidCardIds(cardIds)) return { ok: false, reason: 'invalid-cards' };

  if (!Array.isArray(path) || typeof stationId !== 'string' || !path.includes(stationId)) {
    return { ok: false, reason: 'unknown-station' };
  }
  if (!isUnlocked(character.stars, path, stationId)) return { ok: false, reason: 'station-locked' };

  const previousBest = getStationStars(character.stars, stationId);
  const best: Stars = previousBest === undefined ? stars : (Math.max(previousBest, stars) as Stars);

  return {
    ok: true,
    state: {
      characters: {
        ...state.characters,
        [characterId]: {
          lifeValues: lifeValues.values,
          stars: { ...character.stars, [stationId]: best },
        },
      },
      seenCards: appendNewCards(state.seenCards, cardIds),
    },
  };
}
