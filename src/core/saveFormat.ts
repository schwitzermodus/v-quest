import type { CharacterState, GameState } from './gameState';
import { MAX_LIFE_VALUE, MIN_LIFE_VALUE, type LifeValues } from './lifeValues';
import { isStars, type Stars } from './progress';

/** Aktuelle Version des Spielstandformats. */
export const SAVE_VERSION = 1;

/** Gespeichertes Format, Version 1. */
export interface SaveDataV1 {
  readonly version: typeof SAVE_VERSION;
  readonly characters: Readonly<
    Record<
      string,
      {
        readonly lifeValues: LifeValues;
        readonly stars: Readonly<Record<string, Stars>>;
      }
    >
  >;
  /** Gesehene Wissenskarten in der Reihenfolge des ersten Sehens; fehlt das Feld, gilt eine leere Liste. */
  readonly seenCards?: readonly string[];
}

export function toSaveData(state: GameState): SaveDataV1 {
  return {
    version: SAVE_VERSION,
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, character]) => [
        id,
        { lifeValues: { ...character.lifeValues }, stars: { ...character.stars } },
      ]),
    ),
    seenCards: [...state.seenCards],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLifeValue(value: unknown): value is number {
  return (
    Number.isInteger(value) && (value as number) >= MIN_LIFE_VALUE && (value as number) <= MAX_LIFE_VALUE
  );
}

function parseLifeValues(value: unknown): LifeValues | null {
  if (!isRecord(value)) return null;
  const { relationships, budget, serenity } = value;
  if (!isLifeValue(relationships) || !isLifeValue(budget) || !isLifeValue(serenity)) return null;
  return { relationships, budget, serenity };
}

function parseStars(value: unknown): Record<string, Stars> | null {
  if (!isRecord(value)) return null;
  const entries: [string, Stars][] = [];
  for (const [stationId, stars] of Object.entries(value)) {
    if (!isStars(stars)) return null;
    entries.push([stationId, stars]);
  }
  return Object.fromEntries(entries);
}

function parseCharacter(value: unknown): CharacterState | null {
  if (!isRecord(value)) return null;
  const lifeValues = parseLifeValues(value.lifeValues);
  const stars = parseStars(value.stars);
  if (lifeValues === null || stars === null) return null;
  return { lifeValues, stars };
}

function parseSeenCards(value: unknown): string[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return null;
  const seen = new Set<string>();
  for (const id of value) {
    if (typeof id !== 'string' || id === '' || seen.has(id)) return null;
    seen.add(id);
  }
  return [...seen];
}

/**
 * Prüft gelesene Daten und liefert daraus einen Spielstand. Jeder Verstoß (falsche Version,
 * falsche Typen, Werte außerhalb des Bereichs, Kommazahlen) ergibt `null`.
 * Unbekannte zusätzliche Felder werden ignoriert.
 */
export function parseSaveData(data: unknown): GameState | null {
  if (!isRecord(data) || data.version !== SAVE_VERSION || !isRecord(data.characters)) return null;
  const characters: [string, CharacterState][] = [];
  for (const [id, value] of Object.entries(data.characters)) {
    const character = parseCharacter(value);
    if (character === null) return null;
    characters.push([id, character]);
  }
  const seenCards = parseSeenCards(data.seenCards);
  if (seenCards === null) return null;
  return { characters: Object.fromEntries(characters), seenCards };
}
