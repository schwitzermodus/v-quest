// Regeln der Quiz-Station („Die erste Woche“, Mechanik `quiz`), frei von Phaser.
// Zustandsautomat: Einführung → Frage offen → Rückmeldung (wartet auf „Weiter“) → … → fertig.
// Kein Zeitdruck, keine Lebenswerte. Der einzige Zufall (Reihenfolge der Optionen bzw. der rechten
// Spalte je Frage) kommt aus dem Startwert. Aus `content` und `core` nur Typen.
import type { QuizData, QuizQuestion } from '../../content';
import type { Stars } from '../../core';
import { nextRandom, shuffle } from '../shared/random';
import type { MinigameResult } from '../types';

/** Richtige Antworten, ab denen 3, 2 bzw. 1 Stern vergeben werden. */
export const STAR_THRESHOLDS = Object.freeze({ three: 5, two: 4, one: 3 });

// ---------------------------------------------------------------------------------------------
// Typen
// ---------------------------------------------------------------------------------------------

export type QuizPhase = 'intro' | 'asking' | 'feedback' | 'over';
/** Marker eines Feldes im Test-Hook und in der Ansicht. Vor der Antwort nie `richtig`/`falsch`. */
export type FieldMark = 'offen' | 'gewählt' | 'richtig' | 'falsch';
export type AnswerEvent = 'answered' | 'none';
export type PairEvent = 'changed' | 'none';
export type NextEvent = 'next' | 'end' | 'none';

export interface QuizState {
  readonly quiz: QuizData;
  readonly seed: number;
  readonly phase: QuizPhase;
  /** Nummer der aktuellen Frage, ab 0. */
  readonly index: number;
  /**
   * Anzeigereihenfolge je Frage als Plätze in den Daten: Optionen bei Multiple Choice, rechte Spalte
   * beim Zuordnen, leer bei Richtig/Falsch.
   */
  readonly orders: readonly (readonly number[])[];
  /** Gewählte Option (Platz in den Daten) bzw. gewählte Wahrheit der aktuellen Frage. */
  readonly pick: number | boolean | null;
  /** Zuordnen: je linkem Feld (Platz in den Daten) der Platz des gepaarten rechten Feldes oder `null`. */
  readonly pairs: readonly (number | null)[];
  /** Zuordnen: links ausgewähltes Feld, das auf seinen rechten Partner wartet. */
  readonly selectedLeft: number | null;
  /** Wertung je beantworteter Frage in Fragenreihenfolge. */
  readonly marks: readonly boolean[];
}

// ---------------------------------------------------------------------------------------------
// Aufbau
// ---------------------------------------------------------------------------------------------

function identity(length: number): number[] {
  return Array.from({ length }, (_, index) => index);
}

/** Zahl der Felder, deren Reihenfolge gemischt wird (Optionen bzw. rechte Spalte). */
function shuffledCount(question: QuizQuestion): number {
  if (question.format === 'multiple-choice') return question.optionKeys.length;
  if (question.format === 'matching') return question.pairs.length;
  return 0;
}

/**
 * Neue Runde in der Einführung: Optionen und rechte Spalten je Frage aus dem Startwert gemischt,
 * Fragen in Datensatz-Reihenfolge. Beim Zuordnen steht nie jedes rechte Feld neben seinem Partner
 * (sonst verriete die Anordnung die Lösung): eine solche Reihenfolge wird um eins verschoben.
 */
export function createRound(quiz: QuizData, seed: number): QuizState {
  let random = seed >>> 0;
  const orders = quiz.questions.map((question) => {
    const shuffled = shuffle(random, identity(shuffledCount(question)));
    random = nextRandom(shuffled.state).state;
    let order = shuffled.items;
    if (question.format === 'matching' && order.length > 1 && order.every((value, index) => value === index)) {
      order = [...order.slice(1), ...order.slice(0, 1)];
    }
    return Object.freeze(order);
  });
  return {
    quiz,
    seed,
    phase: 'intro',
    index: 0,
    orders,
    pick: null,
    pairs: [],
    selectedLeft: null,
    marks: [],
  };
}

function freshAnswer(quiz: QuizData, index: number): Pick<QuizState, 'pick' | 'pairs' | 'selectedLeft'> {
  const question = quiz.questions[index];
  const pairs = question?.format === 'matching' ? question.pairs.map(() => null) : [];
  return { pick: null, pairs, selectedLeft: null };
}

export function currentQuestion(state: QuizState): QuizQuestion | undefined {
  return state.quiz.questions[state.index];
}

/** Anzeigereihenfolge der aktuellen Frage (Plätze in den Daten). */
export function currentOrder(state: QuizState): readonly number[] {
  return state.orders[state.index] ?? [];
}

/** Anzahl richtiger Antworten bisher. */
export function correctCount(state: QuizState): number {
  return state.marks.filter(Boolean).length;
}

/** Wertung der aktuellen Frage nach der Antwort, sonst `null`. */
export function currentCorrect(state: QuizState): boolean | null {
  if (state.phase !== 'feedback' && state.phase !== 'over') return null;
  return state.marks[state.index] ?? null;
}

// ---------------------------------------------------------------------------------------------
// Ablauf
// ---------------------------------------------------------------------------------------------

/** Einführung → Frage 1. */
export function start(state: QuizState): QuizState {
  if (state.phase !== 'intro') return state;
  return { ...state, phase: 'asking', index: 0, ...freshAnswer(state.quiz, 0) };
}

function answered(state: QuizState, correct: boolean, pick: number | boolean | null): { state: QuizState; event: AnswerEvent } {
  return { state: { ...state, phase: 'feedback', pick, selectedLeft: null, marks: [...state.marks, correct] }, event: 'answered' };
}

/** Multiple Choice: Feld `displayIndex` antippen wertet sofort. Wirkt nur bei offener Frage (Doppeltipp-Schutz). */
export function chooseOption(state: QuizState, displayIndex: number): { state: QuizState; event: AnswerEvent } {
  const question = currentQuestion(state);
  if (state.phase !== 'asking' || question?.format !== 'multiple-choice') return { state, event: 'none' };
  const dataIndex = currentOrder(state)[displayIndex];
  if (dataIndex === undefined) return { state, event: 'none' };
  return answered(state, dataIndex === question.correctIndex, dataIndex);
}

/** Richtig/Falsch: Antippen wertet sofort. Wirkt nur bei offener Frage. */
export function chooseTruth(state: QuizState, value: boolean): { state: QuizState; event: AnswerEvent } {
  const question = currentQuestion(state);
  if (state.phase !== 'asking' || question?.format !== 'true-false') return { state, event: 'none' };
  return answered(state, value === question.correct, value);
}

function matchingOpen(state: QuizState): boolean {
  return state.phase === 'asking' && currentQuestion(state)?.format === 'matching';
}

/** Linkes Feld `left`, an dem das rechte Feld `displayIndex` gepaart ist (oder `null`). */
export function leftOfRight(state: QuizState, displayIndex: number): number | null {
  const dataIndex = currentOrder(state)[displayIndex];
  if (dataIndex === undefined) return null;
  const left = state.pairs.indexOf(dataIndex);
  return left < 0 ? null : left;
}

/** Zuordnen: Paar `left` ↔ rechtes Feld `displayIndex` bilden (beide müssen frei sein). */
export function pairItems(state: QuizState, left: number, displayIndex: number): { state: QuizState; event: PairEvent } {
  const dataIndex = currentOrder(state)[displayIndex];
  if (!matchingOpen(state) || dataIndex === undefined || left < 0 || left >= state.pairs.length) return { state, event: 'none' };
  if (state.pairs[left] !== null || state.pairs.includes(dataIndex)) return { state, event: 'none' };
  const pairs = state.pairs.map((value, index) => (index === left ? dataIndex : value));
  return { state: { ...state, pairs, selectedLeft: null }, event: 'changed' };
}

/** Zuordnen: löst das Paar des linken (`side: 'left'`) bzw. rechten Feldes (Anzeigeplatz). */
export function unpair(state: QuizState, side: 'left' | 'right', index: number): { state: QuizState; event: PairEvent } {
  if (!matchingOpen(state)) return { state, event: 'none' };
  const left = side === 'left' ? index : leftOfRight(state, index);
  if (left === null || state.pairs[left] === undefined || state.pairs[left] === null) return { state, event: 'none' };
  const pairs = state.pairs.map((value, position) => (position === left ? null : value));
  return { state: { ...state, pairs, selectedLeft: null }, event: 'changed' };
}

/** Zuordnen: Tipp links. Gepaart → Paar lösen; frei → auswählen (erneuter Tipp hebt die Auswahl auf). */
export function tapLeft(state: QuizState, left: number): { state: QuizState; event: PairEvent } {
  if (!matchingOpen(state) || left < 0 || left >= state.pairs.length) return { state, event: 'none' };
  if (state.pairs[left] !== null) return unpair(state, 'left', left);
  return { state: { ...state, selectedLeft: state.selectedLeft === left ? null : left }, event: 'changed' };
}

/** Zuordnen: Tipp rechts. Gepaart → Paar lösen; frei und links gewählt → Paar bilden; sonst nichts. */
export function tapRight(state: QuizState, displayIndex: number): { state: QuizState; event: PairEvent } {
  if (!matchingOpen(state)) return { state, event: 'none' };
  if (leftOfRight(state, displayIndex) !== null) return unpair(state, 'right', displayIndex);
  if (state.selectedLeft === null) return { state, event: 'none' };
  return pairItems(state, state.selectedLeft, displayIndex);
}

/** „Prüfen“ ist erst antippbar, wenn alle Paare gebildet sind. */
export function canCheck(state: QuizState): boolean {
  return matchingOpen(state) && state.pairs.length > 0 && state.pairs.every((value) => value !== null);
}

/** Zuordnen prüfen: richtig nur, wenn alle Paare stimmen (Paar i gehört zu rechtem Feld i der Daten). */
export function check(state: QuizState): { state: QuizState; event: AnswerEvent } {
  if (!canCheck(state)) return { state, event: 'none' };
  const correct = state.pairs.every((value, index) => value === index);
  return answered(state, correct, null);
}

/** „Weiter“ nach der Rückmeldung: nächste Frage oder Ende nach der letzten. */
export function next(state: QuizState): { state: QuizState; event: NextEvent } {
  if (state.phase !== 'feedback') return { state, event: 'none' };
  if (state.index >= state.quiz.questions.length - 1) return { state: { ...state, phase: 'over' }, event: 'end' };
  const index = state.index + 1;
  return { state: { ...state, phase: 'asking', index, ...freshAnswer(state.quiz, index) }, event: 'next' };
}

// ---------------------------------------------------------------------------------------------
// Marker
// ---------------------------------------------------------------------------------------------

/** Marker der Option bzw. Wahrheit mit Platz `dataIndex` (Multiple Choice) bzw. Wert (Richtig/Falsch). */
export function choiceMark(state: QuizState, value: number | boolean): FieldMark {
  const question = currentQuestion(state);
  if (state.phase !== 'feedback' || question === undefined) return 'offen';
  const isRight = question.format === 'multiple-choice' ? value === question.correctIndex : question.format === 'true-false' && value === question.correct;
  if (isRight) return 'richtig';
  return state.pick === value ? 'falsch' : 'offen';
}

/** Marker eines linken Feldes beim Zuordnen: offen, gewählt (gepaart oder ausgewählt), nach dem Prüfen richtig/falsch. */
export function leftMark(state: QuizState, left: number): FieldMark {
  if (state.phase === 'feedback') return state.pairs[left] === left ? 'richtig' : 'falsch';
  if (state.selectedLeft === left || (state.pairs[left] ?? null) !== null) return 'gewählt';
  return 'offen';
}

/** Marker des rechten Feldes am Anzeigeplatz `displayIndex` (vor dem Prüfen). */
export function rightMark(state: QuizState, displayIndex: number): FieldMark {
  return leftOfRight(state, displayIndex) === null ? 'offen' : 'gewählt';
}

// ---------------------------------------------------------------------------------------------
// Ergebnis
// ---------------------------------------------------------------------------------------------

/** Sterne aus richtigen Antworten: 5 = 3, 4 = 2, 3 = 1, sonst 0. */
export function starsOf(correct: number): Stars {
  if (correct >= STAR_THRESHOLDS.three) return 3;
  if (correct >= STAR_THRESHOLDS.two) return 2;
  if (correct >= STAR_THRESHOLDS.one) return 1;
  return 0;
}

/** Karten der falsch beantworteten Fragen in Fragenreihenfolge, ohne Wiederholung. */
export function cardIdsOf(state: QuizState): string[] {
  const ids: string[] = [];
  state.marks.forEach((correct, index) => {
    const cardId = state.quiz.questions[index]?.cardId;
    if (!correct && cardId !== undefined && !ids.includes(cardId)) ids.push(cardId);
  });
  return ids;
}

/** Ergebnis (nur in `over`): Sterne, keine Lebenswertänderung, Karten falscher Fragen. */
export function toResult(state: QuizState): MinigameResult {
  if (state.phase !== 'over') throw new Error('Ergebnis gibt es erst nach der letzten Frage');
  return { stars: starsOf(correctCount(state)), lifeValueChanges: {}, cardIds: cardIdsOf(state) };
}
