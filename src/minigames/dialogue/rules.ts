// Regeln des Dialog-Duells („Sonntagsessen bei Mias Eltern“, Mechanik `dialogue`), frei von Phaser.
// Zustandsautomat: Einführung → Runde offen (Uhr läuft) → Reaktion (wartet auf „Weiter“) → … → fertig.
// Die Uhr zählt simulierte Millisekunden; alle Werte kommen aus Dialogdaten und Lebenswerten, der
// einzige Zufall (Reihenfolge der Antworten je Runde) aus dem Startwert.
import type { DialogueAnswer, DialogueData, DialogueRound } from '../../content';
import type { LifeValueChanges, LifeValues, Stars } from '../../core';
import { nextRandom, shuffle } from '../shared/random';
import type { MinigameResult } from '../types';

/** Startstimmung ohne Beziehungs-Bonus. */
export const BASE_MOOD = 40;
/** Größe einer Stufe der Lebenswerte (Beziehungen für die Stimmung, Gelassenheit für die Zeit). */
export const LIFE_VALUE_STAGE = 10;
/** Bedenkzeit je Runde ohne Gelassenheits-Bonus. */
export const BASE_THINK_MS = 20_000;
/** Zusätzliche Bedenkzeit je volle Stufe Gelassenheit. */
export const THINK_MS_PER_STAGE = 1_000;
/** Stimmungsänderung, wenn die Bedenkzeit abläuft (Stille). */
export const SILENCE_MOOD_CHANGE = -10;
/** Grenzen der Stimmung. */
export const MOOD_MIN = 0;
export const MOOD_MAX = 100;
/** Endstimmung ab der 3, 2 bzw. 1 Stern vergeben werden. */
export const STAR_THRESHOLDS = Object.freeze({ three: 90, two: 65, one: 40 });
/** Schritt der Lebenswert-Änderung. */
export const LIFE_VALUE_STEP = 5;
/** Ab so vielen Patzern sinkt die Gelassenheit. */
export const MANY_SLIPS = 2;
/** Längster Zeitschritt eines Bildes, damit ein Ruckler die Uhr nicht springen lässt. */
export const MAX_STEP_MS = 100;

/** Antwortfelder untereinander (Spielpixel relativ zur Oberkante der Spielfläche, design.md Entscheidung 4). */
export const ANSWER_WIDTH = 640;
export const ANSWER_HEIGHT = 150;
export const ANSWER_GAP = 20;
export const ANSWER_LEFT = 40;
export const ANSWER_TOP = 410;

// ---------------------------------------------------------------------------------------------
// Typen
// ---------------------------------------------------------------------------------------------

export interface DialogueConfig {
  /** Startstimmung: 40 plus 1 je volle 10 Punkte Beziehungen. */
  readonly startMood: number;
  /** Bedenkzeit je Runde: 20 s plus 1 s je volle 10 Punkte Gelassenheit. */
  readonly thinkMs: number;
  readonly rounds: readonly DialogueRound[];
}

export type DialoguePhase = 'intro' | 'asking' | 'paused' | 'reacting' | 'done';
/** Art der stehenden Reaktion: auf eine Antwort oder Stille nach abgelaufener Zeit. */
export type ReactionKind = 'answer' | 'silence';
export type AnswerMark = 'open' | 'chosen' | 'locked';
export type AnswerEvent = 'answered' | 'none';
export type TickEvent = 'silence' | 'none';
export type NextEvent = 'next' | 'end' | 'none';

/** Antwort einer Runde mit stabiler ID (`answer-<n>`, n = Platz in den Daten ab 1). */
export interface OrderedAnswer extends DialogueAnswer {
  readonly id: string;
}

export interface DialogueState {
  readonly config: DialogueConfig;
  readonly seed: number;
  readonly phase: DialoguePhase;
  /** Platz der Antworten in den Daten je Runde, in der Reihenfolge der Felder. */
  readonly order: readonly (readonly number[])[];
  /** Nummer der aktuellen Runde, ab 0. */
  readonly roundIndex: number;
  readonly mood: number;
  /** Restliche Bedenkzeit der aktuellen Runde. */
  readonly leftMs: number;
  /** Patzer: Antworten mit negativem `moodChange` und abgelaufene Bedenkzeiten. */
  readonly slips: number;
  /** ID der gewählten Antwort der aktuellen Runde (nur in `reacting` nach einer Antwort). */
  readonly chosenId: string | null;
  readonly reaction: ReactionKind | null;
  /** Karten negativer Antworten in der Reihenfolge des Auftretens, ohne Wiederholung. */
  readonly cardIds: readonly string[];
  readonly endReason: 'done' | null;
}

// ---------------------------------------------------------------------------------------------
// Aufbau
// ---------------------------------------------------------------------------------------------

/** Startstimmung: 40 plus 1 je volle 10 Punkte Beziehungen. */
export function startMoodOf(relationships: number): number {
  return clampMood(BASE_MOOD + Math.floor(relationships / LIFE_VALUE_STAGE));
}

/** Bedenkzeit je Runde: 20 s plus 1 s je volle 10 Punkte Gelassenheit. */
export function thinkMsOf(serenity: number): number {
  return BASE_THINK_MS + THINK_MS_PER_STAGE * Math.floor(Math.max(0, serenity) / LIFE_VALUE_STAGE);
}

export function clampMood(mood: number): number {
  return Math.min(MOOD_MAX, Math.max(MOOD_MIN, mood));
}

/** Regelwerte einer Runde aus Dialogdaten und Lebenswerten. */
export function createConfig(dialogue: DialogueData, lifeValues: LifeValues): DialogueConfig {
  return Object.freeze({
    startMood: startMoodOf(lifeValues.relationships),
    thinkMs: thinkMsOf(lifeValues.serenity),
    rounds: dialogue.rounds,
  });
}

/** Neue Runde in der Einführung: Reihenfolge der Antworten je Runde aus dem Startwert, Runden wie in den Daten. */
export function createRound(config: DialogueConfig, seed: number): DialogueState {
  let random = seed >>> 0;
  const order = config.rounds.map((round) => {
    const shuffled = shuffle(random, round.answers.map((_, index) => index));
    random = nextRandom(shuffled.state).state;
    return Object.freeze(shuffled.items);
  });
  return {
    config,
    seed,
    phase: 'intro',
    order,
    roundIndex: 0,
    mood: config.startMood,
    leftMs: config.thinkMs,
    slips: 0,
    chosenId: null,
    reaction: null,
    cardIds: [],
    endReason: null,
  };
}

/** ID einer Runde (`round-<n>`, n ab 1). */
export function roundId(roundIndex: number): string {
  return `round-${roundIndex + 1}`;
}

/** ID einer Antwort nach ihrem Platz in den Daten (`answer-<n>`, n ab 1). */
export function answerId(dataIndex: number): string {
  return `answer-${dataIndex + 1}`;
}

export function currentRound(state: DialogueState): DialogueRound | undefined {
  return state.config.rounds[state.roundIndex];
}

/** Antworten der aktuellen Runde in der Reihenfolge der Felder. */
export function currentAnswers(state: DialogueState): OrderedAnswer[] {
  const round = currentRound(state);
  const order = state.order[state.roundIndex] ?? [];
  return order.flatMap((dataIndex) => {
    const answer = round?.answers[dataIndex];
    return answer === undefined ? [] : [{ ...answer, id: answerId(dataIndex) }];
  });
}

/** Zustand eines Feldes nach der Phase: offen beim Antworten, sonst gesperrt bzw. gewählt. */
export function markOf(state: DialogueState, id: string): AnswerMark {
  if (state.phase === 'asking' || state.phase === 'paused') return 'open';
  return state.chosenId === id ? 'chosen' : 'locked';
}

/** Restzeit in ganzen Sekunden (aufgerundet) für die Anzeige. */
export function remainingSeconds(state: DialogueState): number {
  return Math.ceil(state.leftMs / 1000);
}

// ---------------------------------------------------------------------------------------------
// Ablauf
// ---------------------------------------------------------------------------------------------

/** Einführung → erste Runde. */
export function start(state: DialogueState): DialogueState {
  return state.phase === 'intro' ? { ...state, phase: 'asking' } : state;
}

/**
 * Antwort `id` der offenen Runde: ändert die Stimmung (begrenzt), zählt Patzer, merkt Karten und zeigt
 * die Reaktion. Wirkt nur in `asking`; ein Doppeltipp trifft die Reaktions-Phase und zählt nicht.
 */
export function answer(state: DialogueState, id: string): { state: DialogueState; event: AnswerEvent } {
  if (state.phase !== 'asking') return { state, event: 'none' };
  const chosen = currentAnswers(state).find((entry) => entry.id === id);
  if (chosen === undefined) return { state, event: 'none' };
  const negative = chosen.moodChange < 0;
  const cardIds =
    negative && chosen.cardId !== undefined && !state.cardIds.includes(chosen.cardId) ? [...state.cardIds, chosen.cardId] : state.cardIds;
  return {
    state: {
      ...state,
      phase: 'reacting',
      mood: clampMood(state.mood + chosen.moodChange),
      slips: state.slips + (negative ? 1 : 0),
      chosenId: chosen.id,
      reaction: 'answer',
      cardIds,
    },
    event: 'answered',
  };
}

/** Uhr um `dtMs` weiter (höchstens `MAX_STEP_MS`); läuft nur in `asking`. Läuft sie ab: Stille. */
export function tick(state: DialogueState, dtMs: number): { state: DialogueState; event: TickEvent } {
  if (state.phase !== 'asking') return { state, event: 'none' };
  const dt = Number.isFinite(dtMs) ? Math.min(MAX_STEP_MS, Math.max(0, dtMs)) : 0;
  const leftMs = Math.max(0, state.leftMs - dt);
  if (leftMs > 0) return { state: { ...state, leftMs }, event: 'none' };
  return {
    state: {
      ...state,
      leftMs: 0,
      phase: 'reacting',
      mood: clampMood(state.mood + SILENCE_MOOD_CHANGE),
      slips: state.slips + 1,
      chosenId: null,
      reaction: 'silence',
    },
    event: 'silence',
  };
}

/** „Weiter“ nach der Reaktion: nächste Runde mit voller Bedenkzeit oder Ende nach der letzten. */
export function next(state: DialogueState): { state: DialogueState; event: NextEvent } {
  if (state.phase !== 'reacting') return { state, event: 'none' };
  if (state.roundIndex >= state.config.rounds.length - 1) {
    return { state: { ...state, phase: 'done', endReason: 'done' }, event: 'end' };
  }
  return {
    state: {
      ...state,
      phase: 'asking',
      roundIndex: state.roundIndex + 1,
      leftMs: state.config.thinkMs,
      chosenId: null,
      reaction: null,
    },
    event: 'next',
  };
}

export function pause(state: DialogueState): DialogueState {
  return state.phase === 'asking' ? { ...state, phase: 'paused' } : state;
}

export function resume(state: DialogueState): DialogueState {
  return state.phase === 'paused' ? { ...state, phase: 'asking' } : state;
}

// ---------------------------------------------------------------------------------------------
// Ergebnis
// ---------------------------------------------------------------------------------------------

/** Sterne aus der Endstimmung: ab 90 = 3, ab 65 = 2, ab 40 = 1, sonst 0. */
export function starsOf(mood: number): Stars {
  if (mood >= STAR_THRESHOLDS.three) return 3;
  if (mood >= STAR_THRESHOLDS.two) return 2;
  if (mood >= STAR_THRESHOLDS.one) return 1;
  return 0;
}

/** Nur Beziehungen (nach Sternen) und Gelassenheit (nach Patzern) ändern sich um ±5; 0 fehlt, Budget nie. */
export function lifeValueChangesOf(stars: Stars, slips: number): LifeValueChanges {
  const changes: { relationships?: number; serenity?: number } = {};
  if (stars === 3) changes.relationships = LIFE_VALUE_STEP;
  else if (stars === 0) changes.relationships = -LIFE_VALUE_STEP;
  if (slips === 0) changes.serenity = LIFE_VALUE_STEP;
  else if (slips >= MANY_SLIPS) changes.serenity = -LIFE_VALUE_STEP;
  return changes;
}

/** Ergebnis der Runde (nur in `done`). */
export function toResult(state: DialogueState): MinigameResult {
  if (state.phase !== 'done') throw new Error('Ergebnis gibt es erst nach dem Rundenende');
  const stars = starsOf(state.mood);
  return {
    stars,
    lifeValueChanges: lifeValueChangesOf(stars, state.slips),
    cardIds: [...state.cardIds],
  };
}

// ---------------------------------------------------------------------------------------------
// Felder
// ---------------------------------------------------------------------------------------------

/** Fläche des Feldes `index` (linke obere Ecke, relativ zur Oberkante der Spielfläche). */
export function answerRect(index: number): { x: number; y: number; width: number; height: number } {
  return {
    x: ANSWER_LEFT,
    y: ANSWER_TOP + index * (ANSWER_HEIGHT + ANSWER_GAP),
    width: ANSWER_WIDTH,
    height: ANSWER_HEIGHT,
  };
}
