// Anzeigemodell des Ergebnis-Screens, frei von Phaser (testbar mit Vitest).
// Gezeichnet wird es von src/ui/resultScreen.ts.
import type { LevelData } from '../content';
import {
  getStationStars,
  isUnlocked,
  LIFE_VALUE_KEYS,
  type CharacterState,
  type LifeValueKey,
  type Stars,
} from '../core';
import type { MinigameResult } from '../minigames/types';

/** Höchstens so viele Wissenskarten zeigt das Spiel je Spielende automatisch. */
export const MAX_CARDS_SHOWN = 3;

export interface ResultLifeValueRow {
  readonly key: LifeValueKey;
  /** Tatsächliche Änderung nach Rundung und Begrenzung, nie 0. */
  readonly delta: number;
  /** Neuer Wert. */
  readonly value: number;
}

export interface ResultCard {
  readonly id: string;
  /** Neu im Lexikon (ID war vor dem Verbuchen nicht gesehen). */
  readonly isNew: boolean;
}

export interface ResultView {
  readonly stationId: string;
  readonly stationTitleKey: string;
  /** Sterne des Versuchs. */
  readonly stars: Stars;
  /** Bestwert nach dem Verbuchen. */
  readonly bestStars: Stars;
  readonly titleKey: 'result.title_0' | 'result.title_1' | 'result.title_2' | 'result.title_3';
  /** Nur gesetzt, wenn der Versuch schlechter war als der bisherige Bestwert. */
  readonly bestNoteKey: 'result.bestKept' | null;
  readonly lifeValueRows: readonly ResultLifeValueRow[];
  /** Zuvor gesperrte, jetzt offene Station. */
  readonly unlockedStationId: string | null;
  readonly unlockedTitleKey: string | null;
  readonly cards: readonly ResultCard[];
}

export interface BuildResultViewInput {
  readonly level: LevelData;
  readonly path: readonly string[];
  /** Zustand der Figur vor und nach dem Verbuchen. */
  readonly before: CharacterState;
  readonly after: CharacterState;
  readonly result: MinigameResult;
  /** Gesehene Karten vor dem Verbuchen. */
  readonly seenBefore: readonly string[];
  readonly titleKeyOf: (stationId: string) => string | undefined;
}

export function buildResultView(input: BuildResultViewInput): ResultView {
  const { level, path, before, after, result, seenBefore, titleKeyOf } = input;
  const stars = result.stars as Stars;
  const previousBest = getStationStars(before.stars, level.id);
  const bestStars = getStationStars(after.stars, level.id) ?? stars;

  const lifeValueRows: ResultLifeValueRow[] = [];
  for (const key of LIFE_VALUE_KEYS) {
    const delta = after.lifeValues[key] - before.lifeValues[key];
    if (delta !== 0) lifeValueRows.push({ key, delta, value: after.lifeValues[key] });
  }

  const nextId = path[path.indexOf(level.id) + 1];
  const unlocked =
    nextId !== undefined && !isUnlocked(before.stars, path, nextId) && isUnlocked(after.stars, path, nextId);
  const unlockedStationId = unlocked ? nextId : null;

  return {
    stationId: level.id,
    stationTitleKey: level.titleKey,
    stars,
    bestStars,
    titleKey: `result.title_${stars}`,
    bestNoteKey: previousBest !== undefined && stars < previousBest ? 'result.bestKept' : null,
    lifeValueRows,
    unlockedStationId,
    unlockedTitleKey: unlockedStationId === null ? null : (titleKeyOf(unlockedStationId) ?? null),
    cards: result.cardIds.slice(0, MAX_CARDS_SHOWN).map((id) => ({ id, isNew: !seenBefore.includes(id) })),
  };
}

const MINUS = '\u2212';

/** Änderung mit Vorzeichen („+5“, „−5“, echtes Minuszeichen), ohne Vorzeichen bei 0. */
export function formatDelta(delta: number, locale: string): string {
  return new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' })
    .formatToParts(delta)
    .map((part) => (part.type === 'minusSign' ? MINUS : part.value))
    .join('');
}
