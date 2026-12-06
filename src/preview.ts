// Vorschau-Modus für die Abnahme, frei von Phaser (testbar mit Vitest).
// Aktiv nur mit dem Parameter `vorschau` in der Adresse; arbeitet mit einem eigenen Spielstand
// im Arbeitsspeicher (siehe src/session.ts).
import type { LevelData } from './content';
import type { LifeValueChanges, ResultInput, Stars } from './core';

export const PREVIEW_PARAM = 'vorschau';

/** `true`, wenn die Adresse den Parameter `vorschau` enthält, mit oder ohne Wert. */
export function isPreviewMode(search: string): boolean {
  return new URLSearchParams(search).has(PREVIEW_PARAM);
}

/** Vorschau-Regel, keine Spielregel: jeder betroffene Lebenswert ändert sich um (Sterne − 1) × 5. */
export function previewLifeValueChanges(level: LevelData, stars: Stars): LifeValueChanges {
  const change = (stars - 1) * 5;
  const changes: LifeValueChanges = {};
  for (const key of level.affectedLifeValues) changes[key] = change;
  return changes;
}

/** Baut ein Ergebnis für `session.bookResult`; verbucht wird nach den echten Regeln des Spielkerns. */
export function previewResult(
  characterId: string,
  stationIds: readonly string[],
  level: LevelData,
  stars: Stars,
): ResultInput {
  return {
    characterId,
    path: stationIds,
    stationId: level.id,
    stars,
    lifeValueChanges: previewLifeValueChanges(level, stars),
  };
}
