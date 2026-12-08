// Regeln von „Das Kleingedruckte“ (Mechanik Such- & Wimmelbild), frei von Phaser.
// Zustandsautomat mit simulierter Zeit: Einführung → Liste (läuft) ⇄ Pause, Blättern mit Aufdecken,
// Ende nach der letzten Liste oder bei Zeitablauf. Alle Werte aus den Leveldaten und Lebenswerten;
// der einzige Zufall (Reihenfolge der Listen) kommt aus dem Startwert.
import type { HiddenObjectIngredient, LevelData } from '../../content';
import type { LifeValueChanges, LifeValues, Stars } from '../../core';
import { shuffle } from '../shared/random';
import type { MinigameResult } from '../types';

/** Bonus-Sekunden je volle Stufe Gelassenheit. */
export const SECONDS_PER_SERENITY_STEP = 3;
/** Größe einer Gelassenheits-Stufe. */
export const SERENITY_STEP = 10;
/** Dauer des Aufdeckens übersehener Zutaten; die Bedenkzeit steht so lange. */
export const REVEAL_MS = 1500;
/** Ein Bild bringt die Runde höchstens so weit voran (Ruckler). */
export const MAX_STEP_MS = 100;
/** Schritt der Lebenswert-Änderung. */
export const LIFE_VALUE_STEP = 5;
/** Ab so vielen Fehlern (Fehlgriffe plus Übersehene) sinkt die Gelassenheit. */
export const MANY_ERRORS = 3;
/** Höchstens so viele Fehlgriffe für den Gelassenheits-Bonus. */
export const MAX_MISTAKES_FOR_BONUS = 1;

/** Raster der Felder (Spielpixel relativ zur Oberkante der Spielfläche, design.md Entscheidung 5). */
export const CHIP_WIDTH = 320;
export const CHIP_HEIGHT = 110;
export const CHIP_GAP_X = 20;
export const CHIP_GAP_Y = 15;
/** Mitten der zwei Spalten. */
export const CHIP_COLUMNS: readonly number[] = Object.freeze([190, 530]);
/** Umbruchbreite der Zutatennamen im Feld. */
export const CHIP_WRAP = 280;
/** Oberkante der ersten Reihe. */
export const CHIP_GRID_TOP = 330;
/** Höchstens so viele Reihen passen ins Etikett. */
export const MAX_CHIP_ROWS = 4;
/** Etikett (weiße Fläche mit Produktname, „Zutaten:“ und Feldern). */
export const LABEL = Object.freeze({ left: 20, right: 700, top: 130, bottom: 830 });

// ---------------------------------------------------------------------------------------------
// Typen
// ---------------------------------------------------------------------------------------------

export interface HiddenObjectListConfig {
  readonly id: string;
  readonly nameKey: string;
  readonly ingredients: readonly HiddenObjectIngredient[];
}

export interface HiddenObjectConfig {
  readonly durationMs: number;
  /** Maßstab T: Zahl der tierischen Zutaten aller Listen der Runde. */
  readonly total: number;
  readonly lists: readonly HiddenObjectListConfig[];
}

export type HiddenObjectPhase = 'intro' | 'running' | 'reveal' | 'paused' | 'over';
export type ChipMark = 'open' | 'found' | 'notAnimal' | 'missed';
export type HintKind = 'found' | 'notAnimal' | 'missed';
export type HiddenObjectEndReason = 'done' | 'time';

export interface HiddenObjectState {
  readonly config: HiddenObjectConfig;
  readonly seed: number;
  readonly phase: HiddenObjectPhase;
  readonly elapsedMs: number;
  /** Listen-IDs in der Reihenfolge der Runde. */
  readonly order: readonly string[];
  readonly listIndex: number;
  /** Zustand je Feld der aktuellen Liste (Index wie in den Leveldaten). */
  readonly marks: readonly ChipMark[];
  /** Art des stehenden Hinweises; steht bis zum nächsten Tipp bzw. Blättern. */
  readonly hint: HintKind | null;
  readonly hintIngredientIds: readonly string[];
  readonly found: number;
  readonly mistakes: number;
  readonly missed: number;
  /** Karten der übersehenen Zutaten in der Reihenfolge des ersten Übersehens, ohne Wiederholung. */
  readonly missedCardIds: readonly string[];
  readonly revealLeftMs: number;
  readonly endReason: HiddenObjectEndReason | null;
}

export type AdvanceEvent = 'next' | 'end';
export type TapEvent = 'found' | 'notAnimal' | 'none';
export type NextEvent = 'next' | 'reveal' | 'end' | 'none';

// ---------------------------------------------------------------------------------------------
// Aufbau
// ---------------------------------------------------------------------------------------------

/** Bedenkzeit in Sekunden: Grundzeit plus 3 s je volle 10 Punkte Gelassenheit. */
export function thinkingSecondsOf(baseSeconds: number, serenity: number): number {
  return baseSeconds + SECONDS_PER_SERENITY_STEP * Math.floor(serenity / SERENITY_STEP);
}

/** Regelwerte einer Runde aus Leveldaten und Lebenswerten. Wirft, wenn das Level kein Such-Level ist. */
export function createConfig(level: LevelData, lifeValues: LifeValues): HiddenObjectConfig {
  const data = level.hiddenObject;
  if (data === undefined) throw new Error(`Level ${level.id} hat keinen Such-Block`);
  const byId = new Map(data.ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const lists = data.lists.map((list) => ({
    id: list.id,
    nameKey: list.nameKey,
    ingredients: list.ingredients.map((id) => {
      const ingredient = byId.get(id);
      if (ingredient === undefined) throw new Error(`Liste ${list.id} nennt die unbekannte Zutat ${id}`);
      return ingredient;
    }),
  }));
  const total = lists.reduce((sum, list) => sum + list.ingredients.filter((ingredient) => ingredient.animal).length, 0);
  return Object.freeze({
    durationMs: thinkingSecondsOf(data.baseSeconds, lifeValues.serenity) * 1000,
    total,
    lists: Object.freeze(lists),
  });
}

function openMarks(list: HiddenObjectListConfig | undefined): ChipMark[] {
  return (list?.ingredients ?? []).map(() => 'open');
}

/** Neue Runde in der Einführung: Reihenfolge der Listen aus dem Startwert, noch keine Spielzeit. */
export function createRound(config: HiddenObjectConfig, seed: number): HiddenObjectState {
  const order = shuffle(seed, config.lists.map((list) => list.id)).items;
  const first = config.lists.find((list) => list.id === order[0]);
  return {
    config,
    seed,
    phase: 'intro',
    elapsedMs: 0,
    order,
    listIndex: 0,
    marks: openMarks(first),
    hint: null,
    hintIngredientIds: [],
    found: 0,
    mistakes: 0,
    missed: 0,
    missedCardIds: [],
    revealLeftMs: 0,
    endReason: null,
  };
}

/** Aktuelle Liste der Runde. */
export function currentList(state: HiddenObjectState): HiddenObjectListConfig | undefined {
  const id = state.order[state.listIndex];
  return state.config.lists.find((list) => list.id === id);
}

/** Ist die aktuelle Liste die letzte der Runde („Fertig!“ statt „Nächste Liste ›“)? */
export function isLastList(state: HiddenObjectState): boolean {
  return state.listIndex >= state.order.length - 1;
}

// ---------------------------------------------------------------------------------------------
// Ablauf
// ---------------------------------------------------------------------------------------------

/** Einführung → erste Liste, die Bedenkzeit beginnt. */
export function start(state: HiddenObjectState): HiddenObjectState {
  return state.phase === 'intro' ? { ...state, phase: 'running' } : state;
}

/** Pause nur während eine Liste läuft; Einführung, Aufdecken und Ende pausieren nicht. */
export function pause(state: HiddenObjectState): HiddenObjectState {
  return state.phase === 'running' ? { ...state, phase: 'paused' } : state;
}

export function resume(state: HiddenObjectState): HiddenObjectState {
  return state.phase === 'paused' ? { ...state, phase: 'running' } : state;
}

/** Offene tierische Felder der aktuellen Liste als übersehen markieren, Karten merken. */
function markMissed(state: HiddenObjectState): { state: HiddenObjectState; ids: string[] } {
  const list = currentList(state);
  const ids: string[] = [];
  const cardIds = [...state.missedCardIds];
  const marks = state.marks.map((mark, index) => {
    const ingredient = list?.ingredients[index];
    if (mark !== 'open' || ingredient === undefined || !ingredient.animal) return mark;
    ids.push(ingredient.id);
    if (ingredient.cardId !== undefined && !cardIds.includes(ingredient.cardId)) cardIds.push(ingredient.cardId);
    return 'missed' as const;
  });
  return { state: { ...state, marks, missed: state.missed + ids.length, missedCardIds: cardIds }, ids };
}

/** Zur nächsten Liste bzw. Ende „Alles gelesen!“ nach der letzten. */
function goOn(state: HiddenObjectState): { state: HiddenObjectState; event: 'next' | 'end' } {
  if (isLastList(state)) {
    return { state: { ...state, phase: 'over', endReason: 'done', revealLeftMs: 0 }, event: 'end' };
  }
  const next = { ...state, listIndex: state.listIndex + 1, revealLeftMs: 0 };
  return {
    state: { ...next, phase: 'running', marks: openMarks(currentList(next)), hint: null, hintIngredientIds: [] },
    event: 'next',
  };
}

/** Schritt nach echter Zeit; ein Bild zählt höchstens 100 ms. Zeit läuft nur in `running`. */
export function advance(state: HiddenObjectState, dtMs: number): { state: HiddenObjectState; events: AdvanceEvent[] } {
  const dt = Number.isFinite(dtMs) ? Math.min(MAX_STEP_MS, Math.max(0, dtMs)) : 0;
  if (state.phase === 'running') {
    const elapsedMs = Math.min(state.config.durationMs, state.elapsedMs + dt);
    if (elapsedMs < state.config.durationMs) return { state: { ...state, elapsedMs }, events: [] };
    const missed = markMissed({ ...state, elapsedMs });
    return { state: { ...missed.state, phase: 'over', endReason: 'time' }, events: ['end'] };
  }
  if (state.phase === 'reveal') {
    const revealLeftMs = state.revealLeftMs - dt;
    if (revealLeftMs > 0) return { state: { ...state, revealLeftMs }, events: [] };
    const step = goOn(state);
    return { state: step.state, events: [step.event] };
  }
  return { state, events: [] };
}

/** Tipp auf das Feld `index` der aktuellen Liste; nur offene Felder in einer laufenden Liste wirken. */
export function tapIngredient(state: HiddenObjectState, index: number): { state: HiddenObjectState; event: TapEvent } {
  if (state.phase !== 'running' || state.marks[index] !== 'open') return { state, event: 'none' };
  const ingredient = currentList(state)?.ingredients[index];
  if (ingredient === undefined) return { state, event: 'none' };
  const marks = [...state.marks];
  if (ingredient.animal) {
    marks[index] = 'found';
    return {
      state: { ...state, marks, found: state.found + 1, hint: 'found', hintIngredientIds: [ingredient.id] },
      event: 'found',
    };
  }
  marks[index] = 'notAnimal';
  return {
    state: { ...state, marks, mistakes: state.mistakes + 1, hint: 'notAnimal', hintIngredientIds: [ingredient.id] },
    event: 'notAnimal',
  };
}

/** „Nächste Liste ›“ bzw. „Fertig!“: Übersehenes aufdecken (Zeit steht), sonst sofort weiter. */
export function nextList(state: HiddenObjectState): { state: HiddenObjectState; event: NextEvent } {
  if (state.phase !== 'running') return { state, event: 'none' };
  const missed = markMissed(state);
  if (missed.ids.length > 0) {
    return {
      state: { ...missed.state, phase: 'reveal', revealLeftMs: REVEAL_MS, hint: 'missed', hintIngredientIds: missed.ids },
      event: 'reveal',
    };
  }
  return goOn(state);
}

/** Restzeit in ganzen Sekunden, aufgerundet (zu Beginn die volle Bedenkzeit). */
export function remainingSeconds(state: HiddenObjectState): number {
  return Math.max(0, Math.ceil((state.config.durationMs - state.elapsedMs) / 1000 - 1e-9));
}

// ---------------------------------------------------------------------------------------------
// Ergebnis
// ---------------------------------------------------------------------------------------------

/** Punktzahl: Gefundene minus Fehlgriffe. */
export function scoreOf(state: Pick<HiddenObjectState, 'found' | 'mistakes'>): number {
  return state.found - state.mistakes;
}

/** Sterne: ab T 3, ab ⌈2/3 T⌉ 2, ab ⌈1/3 T⌉ 1, sonst 0. */
export function starsOf(score: number, total: number): Stars {
  if (score >= total) return 3;
  if (score >= Math.ceil((2 * total) / 3)) return 2;
  if (score >= Math.ceil(total / 3)) return 1;
  return 0;
}

/** Nur Gelassenheit ändert sich (±5); eine Änderung 0 fehlt. */
export function lifeValueChangesOf(
  state: Pick<HiddenObjectState, 'endReason' | 'missed' | 'mistakes'>,
): LifeValueChanges {
  if (state.endReason === 'done' && state.missed === 0 && state.mistakes <= MAX_MISTAKES_FOR_BONUS) {
    return { serenity: LIFE_VALUE_STEP };
  }
  if (state.endReason === 'time' || state.mistakes + state.missed >= MANY_ERRORS) return { serenity: -LIFE_VALUE_STEP };
  return {};
}

/** Ergebnis der Runde (nur in `over`). */
export function toResult(state: HiddenObjectState): MinigameResult {
  if (state.phase !== 'over') throw new Error('Ergebnis gibt es erst nach dem Rundenende');
  return {
    stars: starsOf(scoreOf(state), state.config.total),
    lifeValueChanges: lifeValueChangesOf(state),
    cardIds: [...state.missedCardIds],
  };
}

// ---------------------------------------------------------------------------------------------
// Raster
// ---------------------------------------------------------------------------------------------

/** Fläche des Feldes `index` (linke obere Ecke, relativ zur Oberkante der Spielfläche). */
export function chipRect(index: number): { x: number; y: number; width: number; height: number } {
  const column = index % 2;
  const row = Math.floor(index / 2);
  return {
    x: (CHIP_COLUMNS[column] ?? 0) - CHIP_WIDTH / 2,
    y: CHIP_GRID_TOP + row * (CHIP_HEIGHT + CHIP_GAP_Y),
    width: CHIP_WIDTH,
    height: CHIP_HEIGHT,
  };
}
