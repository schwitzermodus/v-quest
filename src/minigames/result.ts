// Prüfen und Umwandeln eines Minispiel-Ergebnisses, frei von Phaser.
// Dieselben Regeln wie der Spielkern (Sterne, Lebenswert-Änderungen), damit der Rahmen nicht doppelt
// rechnet; zusätzlich müssen die Karten-IDs im Inhalt existieren, was der Spielkern nicht kennt.
import type { LevelData } from '../content';
import { isLifeValueKey, isStars, type LifeValueChanges, type ResultInput } from '../core';
import type { MinigameResult } from './types';

export type ResultRejection =
  | 'invalid-shape'
  | 'invalid-stars'
  | 'invalid-life-value-change'
  | 'invalid-cards'
  | 'unknown-card';

export type ValidateResult =
  | { readonly ok: true; readonly result: MinigameResult }
  | { readonly ok: false; readonly reason: ResultRejection };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Prüft ein gemeldetes Ergebnis. Karten-IDs müssen in `knownCardIds` stehen; Wiederholungen
 * entfallen unter Beibehaltung der Reihenfolge.
 */
export function validateMinigameResult(raw: unknown, knownCardIds: ReadonlySet<string>): ValidateResult {
  if (!isRecord(raw)) return { ok: false, reason: 'invalid-shape' };
  const { stars, lifeValueChanges, cardIds } = raw;
  if (!isStars(stars)) return { ok: false, reason: 'invalid-stars' };

  const changes: LifeValueChanges = {};
  if (lifeValueChanges !== undefined) {
    if (!isRecord(lifeValueChanges)) return { ok: false, reason: 'invalid-life-value-change' };
    for (const [key, change] of Object.entries(lifeValueChanges)) {
      if (!isLifeValueKey(key) || typeof change !== 'number' || !Number.isFinite(change)) {
        return { ok: false, reason: 'invalid-life-value-change' };
      }
      changes[key] = change;
    }
  }

  const cards: string[] = [];
  if (cardIds !== undefined) {
    if (!Array.isArray(cardIds)) return { ok: false, reason: 'invalid-cards' };
    for (const id of cardIds as unknown[]) {
      if (typeof id !== 'string' || id === '') return { ok: false, reason: 'invalid-cards' };
      if (!knownCardIds.has(id)) return { ok: false, reason: 'unknown-card' };
      if (!cards.includes(id)) cards.push(id);
    }
  }
  return { ok: true, result: { stars, lifeValueChanges: changes, cardIds: cards } };
}

/** Baut das Eingabeobjekt zum Verbuchen im Spielkern. */
export function toResultInput(
  characterId: string,
  path: readonly string[],
  level: LevelData,
  result: MinigameResult,
): ResultInput {
  return {
    characterId,
    path,
    stationId: level.id,
    stars: result.stars,
    lifeValueChanges: result.lifeValueChanges,
    cardIds: result.cardIds,
  };
}
