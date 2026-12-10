import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { QuizData } from '../../src/content';
import {
  canCheck,
  cardIdsOf,
  check,
  chooseOption,
  chooseTruth,
  choiceMark,
  correctCount,
  createRound,
  currentOrder,
  leftMark,
  next,
  pairItems,
  rightMark,
  start,
  starsOf,
  tapLeft,
  tapRight,
  toResult,
  unpair,
  type QuizState,
} from '../../src/minigames/quiz/rules';
import quizData from '../../src/content/data/quizzes/jonas-05-first-week.json';

const QUIZ = quizData as QuizData;
const SOURCE = { url: 'https://example.org/quelle', title: 'Testquelle', accessed: '2026-12-10' };

/** Testquiz: MC, R/F, Zuordnen mit drei Paaren, Zuordnen mit zwei Paaren, MC. */
const FIXTURE: QuizData = {
  id: 'test-quiz',
  titleKey: 'quizzes.test.title',
  questions: [
    { format: 'multiple-choice', promptKey: 'q1', optionKeys: ['a', 'b', 'c'], correctIndex: 1, cardId: 'card-1', source: SOURCE },
    { format: 'true-false', promptKey: 'q2', correct: false, cardId: 'card-2', source: SOURCE },
    {
      format: 'matching',
      promptKey: 'q3',
      pairs: [
        { leftKey: 'A', rightKey: '1' },
        { leftKey: 'B', rightKey: '2' },
        { leftKey: 'C', rightKey: '3' },
      ],
      cardId: 'card-3',
      source: SOURCE,
    },
    {
      format: 'matching',
      promptKey: 'q4',
      pairs: [
        { leftKey: 'D', rightKey: '4' },
        { leftKey: 'E', rightKey: '5' },
      ],
      cardId: 'card-1',
      source: SOURCE,
    },
    { format: 'multiple-choice', promptKey: 'q5', optionKeys: ['x', 'y'], correctIndex: 0, cardId: 'card-5', source: SOURCE },
  ],
};

/** Anzeigeplatz einer Option bzw. eines rechten Feldes (Platz in den Daten). */
function displayOf(state: QuizState, dataIndex: number): number {
  return currentOrder(state).indexOf(dataIndex);
}

/** Beantwortet die aktuelle Frage richtig oder falsch. */
function answer(state: QuizState, right: boolean): QuizState {
  const question = state.quiz.questions[state.index];
  if (question === undefined) throw new Error('keine Frage');
  if (question.format === 'multiple-choice') {
    const data = right ? question.correctIndex : (question.correctIndex + 1) % question.optionKeys.length;
    return chooseOption(state, displayOf(state, data)).state;
  }
  if (question.format === 'true-false') return chooseTruth(state, right ? question.correct : !question.correct).state;
  let current = state;
  const n = question.pairs.length;
  for (let left = 0; left < n; left++) {
    const target = right ? left : (left + 1) % n;
    current = pairItems(current, left, displayOf(current, target)).state;
  }
  return check(current).state;
}

/** Spielt alle Fragen; `rights[i]` sagt, ob Frage i richtig beantwortet wird. */
function play(rights: readonly boolean[], quiz: QuizData = FIXTURE, seed = 7): QuizState {
  let state = start(createRound(quiz, seed));
  rights.forEach((right, index) => {
    state = answer(state, right);
    const step = next(state);
    expect(step.event).toBe(index === rights.length - 1 ? 'end' : 'next');
    state = step.state;
  });
  return state;
}

describe('Ablauf', () => {
  it('Einführung → Frage 1 offen; Weiter führt zur nächsten Frage ohne Rückmeldung', () => {
    const intro = createRound(FIXTURE, 7);
    expect(intro.phase).toBe('intro');
    const asking = start(intro);
    expect(asking).toMatchObject({ phase: 'asking', index: 0, pick: null });
    const answered = answer(asking, true);
    expect(answered.phase).toBe('feedback');
    const second = next(answered).state;
    expect(second).toMatchObject({ phase: 'asking', index: 1, pick: null });
    expect(next(second).event).toBe('none');
  });

  it('Ende: nach der fünften Rückmeldung Phase over', () => {
    expect(play([true, true, true, true, true]).phase).toBe('over');
  });
});

describe('Fragenformate', () => {
  it('Multiple Choice: die richtige Option wertet sofort als richtig, Felder gesperrt', () => {
    const state = start(createRound(FIXTURE, 3));
    const result = chooseOption(state, displayOf(state, 1));
    expect(result.event).toBe('answered');
    expect(result.state).toMatchObject({ phase: 'feedback', marks: [true] });
    expect(chooseOption(result.state, displayOf(state, 0)).event).toBe('none');
    expect(choiceMark(result.state, 1)).toBe('richtig');
  });

  it('Multiple Choice falsch: die gewählte ist falsch markiert, die richtige richtig', () => {
    const state = start(createRound(FIXTURE, 3));
    const after = chooseOption(state, displayOf(state, 2)).state;
    expect(after.marks).toEqual([false]);
    expect(choiceMark(after, 2)).toBe('falsch');
    expect(choiceMark(after, 1)).toBe('richtig');
    expect(choiceMark(after, 0)).toBe('offen');
  });

  it('Richtig/Falsch: „Falsch“ bei der Aussage „Auf allem Veganen steht ‚vegan‘ drauf“ ist richtig', () => {
    let state = start(createRound(QUIZ, 7));
    state = next(answer(state, true)).state;
    expect(state.quiz.questions[state.index]?.format).toBe('true-false');
    const result = chooseTruth(state, false);
    expect(result.state.marks).toEqual([true, true]);
    expect(choiceMark(result.state, false)).toBe('richtig');
  });

  it('Zuordnen vollständig richtig', () => {
    let state = start(createRound(FIXTURE, 7));
    state = next(answer(state, true)).state;
    state = next(answer(state, true)).state;
    expect(answer(state, true).marks.at(-1)).toBe(true);
  });

  it('Zuordnen mit einem falschen Paar ist falsch', () => {
    let state = start(createRound(FIXTURE, 7));
    state = next(answer(state, true)).state;
    state = next(answer(state, true)).state;
    // A→1 richtig, nur ein Tausch weg von der Lösung: B→3 und C→2
    state = pairItems(state, 0, displayOf(state, 0)).state;
    state = pairItems(state, 1, displayOf(state, 2)).state;
    state = pairItems(state, 2, displayOf(state, 1)).state;
    const checked = check(state).state;
    expect(checked.marks.at(-1)).toBe(false);
    expect(leftMark(checked, 0)).toBe('richtig');
    expect(leftMark(checked, 1)).toBe('falsch');
  });

  it('Paar lösen: Tipp auf das gepaarte rechte Feld löst das Paar, „Prüfen“ ist nicht antippbar', () => {
    let state = start(createRound(FIXTURE, 7));
    state = next(answer(state, true)).state;
    state = next(answer(state, true)).state;
    state = tapLeft(state, 0).state;
    expect(leftMark(state, 0)).toBe('gewählt');
    state = tapRight(state, displayOf(state, 0)).state;
    expect(state.pairs[0]).toBe(0);
    expect(rightMark(state, displayOf(state, 0))).toBe('gewählt');
    state = tapRight(state, displayOf(state, 0)).state;
    expect(state.pairs[0]).toBeNull();
    expect(canCheck(state)).toBe(false);
    expect(check(state).event).toBe('none');
  });

  it('Paar lösen auch über das linke Feld und per unpair', () => {
    let state = start(createRound(FIXTURE, 7));
    state = next(answer(state, true)).state;
    state = next(answer(state, true)).state;
    state = pairItems(state, 1, 0).state;
    expect(tapLeft(state, 1).state.pairs[1]).toBeNull();
    expect(unpair(state, 'right', 0).state.pairs[1]).toBeNull();
    expect(pairItems(state, 2, 0).event).toBe('none');
  });

  it('Prüfen zu früh: bei drei Paaren mit zwei gebildeten ist „Prüfen“ nicht antippbar', () => {
    let state = start(createRound(FIXTURE, 7));
    state = next(answer(state, true)).state;
    state = next(answer(state, true)).state;
    state = pairItems(state, 0, 0).state;
    state = pairItems(state, 1, 1).state;
    expect(canCheck(state)).toBe(false);
    expect(check(state).event).toBe('none');
    state = pairItems(state, 2, 2).state;
    expect(canCheck(state)).toBe(true);
  });

  it('Tipp rechts ohne Auswahl links bewirkt nichts', () => {
    let state = start(createRound(FIXTURE, 7));
    state = next(answer(state, true)).state;
    state = next(answer(state, true)).state;
    expect(tapRight(state, 0).event).toBe('none');
  });

  it('Doppeltipp: dieselbe Antwort zählt genau einmal', () => {
    const state = start(createRound(FIXTURE, 7));
    const first = chooseOption(state, displayOf(state, 1));
    const second = chooseOption(first.state, displayOf(state, 1));
    expect(second.event).toBe('none');
    expect(correctCount(second.state)).toBe(1);
    expect(chooseTruth(first.state, false).event).toBe('none');
  });

  it('Mischen nach Startwert: gleicher Startwert gleiche Reihenfolge, die richtige Option wandert', () => {
    expect(createRound(QUIZ, 7).orders).toEqual(createRound(QUIZ, 7).orders);
    const positions = new Set<number>();
    let differs = false;
    for (let seed = 0; seed < 50; seed++) {
      const round = createRound(QUIZ, seed);
      positions.add(round.orders[0]?.indexOf(0) ?? -1);
      if (JSON.stringify(round.orders) !== JSON.stringify(createRound(QUIZ, 7).orders)) differs = true;
    }
    expect(positions.size).toBeGreaterThan(1);
    expect(differs).toBe(true);
  });

  it('Zuordnen: die rechte Spalte steht nie schon vollständig neben ihren Partnern', () => {
    for (let seed = 0; seed < 200; seed++) {
      const round = createRound(QUIZ, seed);
      for (const index of [2, 3]) expect(round.orders[index]).not.toEqual([0, 1, 2]);
    }
  });

  it('Vor der Antwort: kein Marker richtig oder falsch', () => {
    const state = start(createRound(FIXTURE, 7));
    for (const index of [0, 1, 2]) expect(choiceMark(state, index)).toBe('offen');
  });
});

describe('Sterne aus richtigen Antworten', () => {
  it.each([
    [[true, true, true, true, true], 3],
    [[true, true, true, true, false], 2],
    [[true, false, true, false, true], 1],
    [[false, true, false, true, false], 0],
    [[false, false, false, false, false], 0],
  ] as const)('%j → %i Sterne, keine Lebenswertänderung', (rights, stars) => {
    const result = toResult(play(rights));
    expect(result.stars).toBe(stars);
    expect(result.lifeValueChanges).toEqual({});
  });

  it('starsOf: 5/4/3/2 → 3/2/1/0', () => {
    expect([5, 4, 3, 2, 1, 0].map(starsOf)).toEqual([3, 2, 1, 0, 0, 0]);
  });

  it('Ergebnis erst nach der letzten Frage', () => {
    expect(() => toResult(start(createRound(FIXTURE, 7)))).toThrow();
  });
});

describe('Wissenskarten nach falschen Antworten', () => {
  it('Frage 1 und 4 falsch → whey-is-milk, egg-substitutes in dieser Reihenfolge', () => {
    expect(toResult(play([false, true, true, false, true], QUIZ)).cardIds).toEqual(['whey-is-milk', 'egg-substitutes']);
  });

  it('Fehlerfrei: keine Karte', () => {
    expect(toResult(play([true, true, true, true, true], QUIZ)).cardIds).toEqual([]);
  });

  it('Keine Wiederholung: gleiche Karte an zwei falschen Fragen erscheint einmal', () => {
    expect(cardIdsOf(play([false, true, true, false, true]))).toEqual(['card-1']);
  });
});

describe('Guardrail', () => {
  it('rules.ts importiert aus content und core nur Typen', () => {
    const source = readFileSync(fileURLToPath(new URL('../../src/minigames/quiz/rules.ts', import.meta.url)), 'utf8');
    const runtimeImports = source.split('\n').filter((line) => /^import (?!type )/.test(line));
    for (const line of runtimeImports) expect(line).not.toMatch(/content|core/);
  });
});
