// Ansichtsmodell des Level-Pfads, frei von Phaser (testbar mit Vitest).
// Offen/gesperrt kommt ausschließlich aus isUnlocked des Spielkerns, damit Anzeige und
// Verbuchung nie auseinanderlaufen.
import type { LevelData, Mechanic } from '../content';
import { getStationStars, isUnlocked, MAX_STARS, type LifeValueKey, type Stars, type StationStars } from '../core';

export type StationKind = 'minigame' | 'quiz';
export type StationState = 'open' | 'locked';

export interface PathStationView {
  readonly id: string;
  /** Position im Pfad, beginnend bei 1. */
  readonly number: number;
  readonly titleKey: string;
  readonly mechanic: Mechanic;
  readonly kind: StationKind;
  readonly state: StationState;
  /** `null` bei gesperrt; bei offen das beste Ergebnis, nicht gespielt = 0. */
  readonly stars: Stars | null;
  /** Erste offene Station mit weniger als einem Stern. */
  readonly next: boolean;
  readonly affectedLifeValues: readonly LifeValueKey[];
}

export interface PathView {
  readonly stations: readonly PathStationView[];
  /** Summe der besten Sterne, nur über Stationen dieses Pfads. */
  readonly totalStars: number;
  /** Anzahl der Stationen × MAX_STARS. */
  readonly maxStars: number;
  /** Ziel des Hinweises bei gesperrten Stationen; `null`, wenn jede Station mindestens 1 Stern hat. */
  readonly nextStationId: string | null;
}

export type LevelLookup = (id: string) => LevelData | undefined;

/** Baut das Ansichtsmodell aus Spielstand und Pfad. Stationen ohne Leveldaten werden übersprungen. */
export function buildPathView(stars: StationStars, stationIds: readonly string[], getLevel: LevelLookup): PathView {
  let nextStationId: string | null = null;
  let total = 0;
  const stations: PathStationView[] = [];

  stationIds.forEach((id, index) => {
    const level = getLevel(id);
    if (level === undefined) return;
    const open = isUnlocked(stars, stationIds, id);
    const best = getStationStars(stars, id);
    total += best ?? 0;
    const shownStars: Stars | null = open ? (best ?? 0) : null;
    const next = open && nextStationId === null && (best ?? 0) < 1;
    if (next) nextStationId = id;
    stations.push({
      id,
      number: index + 1,
      titleKey: level.titleKey,
      mechanic: level.mechanic,
      kind: level.mechanic === 'quiz' ? 'quiz' : 'minigame',
      state: open ? 'open' : 'locked',
      stars: shownStars,
      next,
      affectedLifeValues: level.affectedLifeValues,
    });
  });

  return {
    stations,
    totalStars: total,
    maxStars: stationIds.length * MAX_STARS,
    nextStationId,
  };
}

export type StationAction = 'play' | 'previewPlay' | 'comingSoon' | 'locked';

/**
 * Was ein Tipp auf die Station bewirkt: gesperrt → Hinweis, offen mit registriertem Minispiel →
 * Spiel starten (in der Vorschau `previewPlay`: Overlay mit „Spiel starten“), sonst „Kommt bald!“-Overlay.
 */
export function resolveStationAction(
  level: LevelData,
  getMinigame: (mechanic: Mechanic) => unknown,
  { open, preview = false }: { readonly open: boolean; readonly preview?: boolean },
): StationAction {
  if (!open) return 'locked';
  if (getMinigame(level.mechanic) === undefined) return 'comingSoon';
  return preview ? 'previewPlay' : 'play';
}
