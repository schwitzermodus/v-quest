// Regeln von „Kuchen ohne Ei“ (Mechanik Puzzle & Kombinieren), frei von Phaser.
// Zustandsautomat ohne Uhr: Einführung → Schritte (je eine Zutat wählen) → fertig. Alle Werte aus den
// Leveldaten und Lebenswerten; der einzige Zufall (Reihenfolge der Felder je Schritt) kommt aus dem Startwert.
import type { LevelData, PuzzleOption, PuzzleSlot } from '../../content';
import type { LifeValueChanges, LifeValues, Stars } from '../../core';
import { nextRandom, shuffle } from '../shared/random';
import type { MinigameResult } from '../types';

/** Bonus-Euro je volle Stufe Budget. */
export const MONEY_PER_BUDGET_STEP = 1;
/** Größe einer Budget-Stufe. */
export const BUDGET_STEP = 10;
/** Schritt der Lebenswert-Änderung. */
export const LIFE_VALUE_STEP = 5;
/** Ab so vielen Fehlgriffen sinken die Beziehungen. */
export const MANY_MISTAKES = 3;
/** Ab so viel Rest-Geld steigt das Budget. */
export const GOOD_REST = 3;
/** Höchstzahl der Sterne. */
const MAX_STARS = 3;

/** Raster der Felder (Spielpixel relativ zur Oberkante der Spielfläche, design.md Entscheidung 1). */
export const TILE_WIDTH = 320;
export const TILE_HEIGHT = 150;
export const TILE_GAP = 20;
/** Mitten der zwei Spalten. */
export const TILE_COLUMNS: readonly number[] = Object.freeze([190, 530]);
/** Oberkante der ersten Reihe. */
export const TILE_GRID_TOP = 590;

// ---------------------------------------------------------------------------------------------
// Typen
// ---------------------------------------------------------------------------------------------

export interface PuzzleConfig {
  /** Geld der Runde: Grundgeld plus 1 € je volle 10 Punkte Budget. */
  readonly money: number;
  readonly slots: readonly PuzzleSlot[];
}

export type PuzzlePhase = 'intro' | 'picking' | 'done';
export type TileMark = 'open' | 'wrong';
export type PuzzleHint = 'fit' | 'notFit' | 'tooExpensive';
export type PickEvent = 'fit' | 'notFit' | 'tooExpensive' | 'end' | 'none';

export interface PuzzleChoice {
  readonly slotId: string;
  readonly optionId: string;
}

export interface PuzzleState {
  readonly config: PuzzleConfig;
  readonly seed: number;
  readonly phase: PuzzlePhase;
  /** Zutaten-IDs je Schritt in der Reihenfolge der Felder. */
  readonly order: readonly (readonly string[])[];
  /** Nummer des aktuellen Schritts, ab 0. */
  readonly stepIndex: number;
  readonly moneyLeft: number;
  /** Zustand je Feld des aktuellen Schritts (Index wie in `order[stepIndex]`). */
  readonly marks: readonly TileMark[];
  readonly chosen: readonly PuzzleChoice[];
  readonly mistakes: number;
  /** Art des stehenden Hinweises; steht bis zum nächsten wirksamen Tipp. */
  readonly hint: PuzzleHint | null;
  readonly hintOptionId: string | null;
  /** Karten der Fehlgriffe in der Reihenfolge des ersten Fehlgriffs, ohne Wiederholung. */
  readonly cardIds: readonly string[];
  readonly endReason: 'done' | null;
}

// ---------------------------------------------------------------------------------------------
// Aufbau
// ---------------------------------------------------------------------------------------------

/** Geld der Runde: Grundgeld plus 1 € je volle 10 Punkte Budget. */
export function moneyOf(baseMoney: number, budget: number): number {
  return baseMoney + MONEY_PER_BUDGET_STEP * Math.floor(budget / BUDGET_STEP);
}

/** Regelwerte einer Runde aus Leveldaten und Lebenswerten. Wirft, wenn das Level kein Puzzle-Level ist. */
export function createConfig(level: LevelData, lifeValues: LifeValues): PuzzleConfig {
  const data = level.puzzle;
  if (data === undefined) throw new Error(`Level ${level.id} hat keinen Puzzle-Block`);
  return Object.freeze({ money: moneyOf(data.baseMoney, lifeValues.budget), slots: data.slots });
}

/** Neue Runde in der Einführung: Feldreihenfolge je Schritt aus dem Startwert, Schritte wie in den Daten. */
export function createRound(config: PuzzleConfig, seed: number): PuzzleState {
  let random = seed >>> 0;
  const order = config.slots.map((slot) => {
    const shuffled = shuffle(random, slot.options.map((option) => option.id));
    random = nextRandom(shuffled.state).state;
    return Object.freeze(shuffled.items);
  });
  return {
    config,
    seed,
    phase: 'intro',
    order,
    stepIndex: 0,
    moneyLeft: config.money,
    marks: openMarks(order[0]),
    chosen: [],
    mistakes: 0,
    hint: null,
    hintOptionId: null,
    cardIds: [],
    endReason: null,
  };
}

function openMarks(ids: readonly string[] | undefined): TileMark[] {
  return (ids ?? []).map(() => 'open');
}

/** Aktueller Schritt der Runde. */
export function currentSlot(state: PuzzleState): PuzzleSlot | undefined {
  return state.config.slots[state.stepIndex];
}

/** Zutaten des aktuellen Schritts in der Reihenfolge der Felder. */
export function currentOptions(state: PuzzleState): PuzzleOption[] {
  const slot = currentSlot(state);
  const ids = state.order[state.stepIndex] ?? [];
  return ids.flatMap((id) => slot?.options.find((option) => option.id === id) ?? []);
}

/** Zutat zur ID über alle Schritte. */
export function optionById(config: PuzzleConfig, id: string): PuzzleOption | undefined {
  for (const slot of config.slots) {
    const option = slot.options.find((entry) => entry.id === id);
    if (option !== undefined) return option;
  }
  return undefined;
}

/** Preis der billigsten passenden Zutat eines Schritts. */
function cheapestFit(slot: PuzzleSlot): number {
  const prices = slot.options.filter((option) => option.fit).map((option) => option.price);
  return prices.length === 0 ? 0 : Math.min(...prices);
}

/** Was im aktuellen Schritt höchstens ausgegeben werden darf: Geld minus Rücklage für die offenen Schritte danach. */
export function spendableNow(state: PuzzleState): number {
  const reserve = state.config.slots.slice(state.stepIndex + 1).reduce((sum, slot) => sum + cheapestFit(slot), 0);
  return state.moneyLeft - reserve;
}

/** Bezahlbar: danach bleibt für jeden offenen Schritt mindestens die billigste passende Zutat bezahlbar. */
export function isAffordable(state: PuzzleState, option: PuzzleOption): boolean {
  return option.price <= spendableNow(state);
}

// ---------------------------------------------------------------------------------------------
// Ablauf
// ---------------------------------------------------------------------------------------------

/** Einführung → erster Schritt. */
export function start(state: PuzzleState): PuzzleState {
  return state.phase === 'intro' ? { ...state, phase: 'picking' } : state;
}

/**
 * Tipp auf die Zutat `optionId` des aktuellen Schritts. Nur offene Felder des aktuellen Schritts in
 * `picking` wirken; ein zweiter Tipp auf eine schon gewählte Zutat findet sie nicht mehr (Doppeltipp).
 */
export function pick(state: PuzzleState, optionId: string): { state: PuzzleState; event: PickEvent } {
  if (state.phase !== 'picking') return { state, event: 'none' };
  const ids = state.order[state.stepIndex] ?? [];
  const index = ids.indexOf(optionId);
  const option = currentOptions(state)[index];
  if (index < 0 || option === undefined || state.marks[index] !== 'open') return { state, event: 'none' };

  if (!option.fit) {
    const marks = [...state.marks];
    marks[index] = 'wrong';
    const cardIds = option.cardId !== undefined && !state.cardIds.includes(option.cardId) ? [...state.cardIds, option.cardId] : state.cardIds;
    return {
      state: { ...state, marks, mistakes: state.mistakes + 1, cardIds, hint: 'notFit', hintOptionId: option.id },
      event: 'notFit',
    };
  }
  if (!isAffordable(state, option)) {
    return { state: { ...state, hint: 'tooExpensive', hintOptionId: option.id }, event: 'tooExpensive' };
  }

  const slot = currentSlot(state);
  const chosen = [...state.chosen, { slotId: slot?.id ?? '', optionId: option.id }];
  const moneyLeft = state.moneyLeft - option.price;
  const base = { ...state, chosen, moneyLeft, hint: 'fit' as const, hintOptionId: option.id };
  if (state.stepIndex >= state.config.slots.length - 1) {
    return { state: { ...base, phase: 'done', endReason: 'done' }, event: 'end' };
  }
  const stepIndex = state.stepIndex + 1;
  return { state: { ...base, stepIndex, marks: openMarks(state.order[stepIndex]) }, event: 'fit' };
}

// ---------------------------------------------------------------------------------------------
// Ergebnis
// ---------------------------------------------------------------------------------------------

/** Sterne: 3 minus Fehlgriffe, mindestens 0. */
export function starsOf(mistakes: number): Stars {
  return Math.max(0, MAX_STARS - mistakes) as Stars;
}

/** Nur Beziehungen und Budget ändern sich (±5); eine Änderung 0 fehlt, Gelassenheit nie. */
export function lifeValueChangesOf(state: Pick<PuzzleState, 'mistakes' | 'moneyLeft'>): LifeValueChanges {
  const changes: { relationships?: number; budget?: number } = {};
  if (state.mistakes === 0) changes.relationships = LIFE_VALUE_STEP;
  else if (state.mistakes >= MANY_MISTAKES) changes.relationships = -LIFE_VALUE_STEP;
  if (state.moneyLeft >= GOOD_REST) changes.budget = LIFE_VALUE_STEP;
  else if (state.moneyLeft === 0) changes.budget = -LIFE_VALUE_STEP;
  return changes;
}

/** Ergebnis der Runde (nur in `done`). */
export function toResult(state: PuzzleState): MinigameResult {
  if (state.phase !== 'done') throw new Error('Ergebnis gibt es erst nach dem Rundenende');
  return {
    stars: starsOf(state.mistakes),
    lifeValueChanges: lifeValueChangesOf(state),
    cardIds: [...state.cardIds],
  };
}

// ---------------------------------------------------------------------------------------------
// Raster
// ---------------------------------------------------------------------------------------------

/** Fläche des Feldes `index` (linke obere Ecke, relativ zur Oberkante der Spielfläche). */
export function tileRect(index: number): { x: number; y: number; width: number; height: number } {
  const column = index % 2;
  const row = Math.floor(index / 2);
  return {
    x: (TILE_COLUMNS[column] ?? 0) - TILE_WIDTH / 2,
    y: TILE_GRID_TOP + row * (TILE_HEIGHT + TILE_GAP),
    width: TILE_WIDTH,
    height: TILE_HEIGHT,
  };
}
