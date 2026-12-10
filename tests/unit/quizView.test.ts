import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; das Minispiel nutzt zur Laufzeit nur Ereignisnamen, makeTappable wird ersetzt.
vi.mock('phaser', () => ({
  default: { Scenes: { Events: { UPDATE: 'update' } }, Core: { Events: { HIDDEN: 'hidden', BLUR: 'blur' } } },
}));
vi.mock('../../src/ui/tapTarget', async () => (await import('./fakeScene')).tapTargetMock);
import { MIN_FONT_SIZE, MIN_TAP_SIZE } from '../../src/config';
import { getLevel, getQuiz, type QuizQuestion } from '../../src/content';
import { t } from '../../src/i18n';
import type { QuizHookState } from '../../src/minigames/host';
import { quizMinigame } from '../../src/minigames/quiz';
import de from '../../locales/de.json';
import { createFakeHost, tapTarget, targets, type FakeText } from './fakeScene';

const LEVEL = getLevel('jonas-05');
const QUIZ = getQuiz('jonas-05-first-week');
const TEXTS = de.quizzes['jonas-05-first-week'];

function startGame(seed = 7) {
  if (LEVEL === undefined) throw new Error('jonas-05 fehlt');
  const fake = createFakeHost();
  const handle = quizMinigame.start(fake.host, { characterId: 'jonas', level: LEVEL, lifeValues: { relationships: 50, budget: 50, serenity: 50 }, seed });
  const state = (): QuizHookState => {
    const last = fake.last();
    if (last?.kind !== 'quiz') throw new Error('kein Schnappschuss');
    return last;
  };
  const question = (): QuizQuestion => {
    const entry = QUIZ?.questions[state().questionNumber - 1];
    if (entry === undefined) throw new Error('keine Frage');
    return entry;
  };
  /** Ziel-ID des Feldes mit dem Textschlüssel `key` (nur über den Hook, nie über feste Plätze). */
  const idOf = (key: string, side?: 'left' | 'right'): string => {
    const field = state().fields.find((entry) => entry.key === key && (side === undefined || entry.id.startsWith(`quiz:${side}:`)));
    if (field === undefined) throw new Error(`Feld ${key} fehlt`);
    return field.id;
  };
  /** Beantwortet die offene Frage richtig oder falsch (Zuordnen: falsch durch Verschieben um eins). */
  const answer = (right: boolean): void => {
    const q = question();
    if (q.format === 'multiple-choice') {
      const index = right ? q.correctIndex : (q.correctIndex + 1) % q.optionKeys.length;
      tapTarget(idOf(q.optionKeys[index] ?? ''));
    } else if (q.format === 'true-false') {
      tapTarget(right === q.correct ? 'quiz:true' : 'quiz:false');
    } else {
      q.pairs.forEach((pair, index) => {
        const partner = right ? pair : q.pairs[(index + 1) % q.pairs.length];
        tapTarget(idOf(pair.leftKey, 'left'));
        tapTarget(idOf(partner?.rightKey ?? '', 'right'));
      });
      tapTarget('quiz:check');
    }
  };
  return { fake, handle, state, question, idOf, answer };
}

function fontSize(text: FakeText): number {
  const size = text.style.fontSize;
  return typeof size === 'string' ? Number.parseInt(size, 10) : MIN_FONT_SIZE;
}

function fieldBackground(id: string): unknown[][] {
  const root = targets.get(id)?.object;
  return root?.children.find((child) => child.kind === 'graphics')?.calls ?? [];
}

type R = { x: number; y: number; width: number; height: number };
const overlaps = (a: R, b: R): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('Ablauf in der Ansicht', () => {
  it('Einführung: Titel, Regel, „Los geht’s!“, keine Frage', () => {
    const { fake, state } = startGame();
    expect(fake.visibleTexts()).toEqual(expect.arrayContaining(['Die erste Woche', de.quiz.start]));
    expect(fake.visibleTexts()).not.toContain(TEXTS.whey.prompt);
    expect(state()).toMatchObject({ phase: 'intro', fields: [], format: null, correct: 0 });
  });

  it('Start: „Frage 1 von 5“, Fragetext, drei offene Felder, kein „Weiter“', () => {
    const game = startGame();
    tapTarget('quiz:start');
    const texts = game.fake.visibleTexts();
    expect(texts).toEqual(expect.arrayContaining(['Frage 1 von 5', TEXTS.whey.prompt, TEXTS.whey.milk, TEXTS.whey.peas, TEXTS.whey.soy]));
    expect(texts).not.toContain(de.quiz.next);
    expect(game.state()).toMatchObject({ phase: 'asking', questionNumber: 1, format: 'multiple-choice', answerCorrect: null });
    expect(game.state().fields.map((field) => field.mark)).toEqual(['offen', 'offen', 'offen']);
  });

  it('Multiple Choice richtig: Rückmeldung mit Symbol, richtige Option markiert, Felder gesperrt, „Weiter“', () => {
    const game = startGame();
    tapTarget('quiz:start');
    game.answer(true);
    expect(game.state()).toMatchObject({ phase: 'feedback', answerCorrect: true, correct: 1 });
    expect(game.fake.visibleTexts()).toEqual(expect.arrayContaining([de.quiz.feedback.correct, de.quiz.next, `✓ ${TEXTS.whey.milk}`]));
    expect(game.state().fields.find((field) => field.key.endsWith('.milk'))?.mark).toBe('richtig');
    for (const field of game.state().fields) expect(targets.get(field.id)?.enabled).toBe(false);
  });

  it('Falsch: freundliche Rückmeldung nennt die richtige Lösung, die richtige ist im Feld markiert', () => {
    const game = startGame();
    tapTarget('quiz:start');
    game.answer(false);
    const texts = game.fake.visibleTexts();
    expect(texts).toContain(t('quiz.feedback.wrongOption', { answer: TEXTS.whey.milk }));
    expect(game.state().fields.map((field) => field.mark).sort()).toEqual(['falsch', 'offen', 'richtig']);
  });

  it('Doppeltipp zählt einmal; Weiter zeigt „Frage 2 von 5“ ohne Rückmeldung', () => {
    const game = startGame();
    tapTarget('quiz:start');
    const id = game.idOf('quizzes.jonas-05-first-week.whey.milk');
    tapTarget(id);
    tapTarget(id);
    expect(game.state().correct).toBe(1);
    tapTarget('quiz:next');
    expect(game.state()).toMatchObject({ phase: 'asking', questionNumber: 2, format: 'true-false' });
    expect(game.fake.visibleTexts()).not.toContain(de.quiz.feedback.correct);
    expect(game.fake.visibleTexts()).toEqual(expect.arrayContaining(['Frage 2 von 5', TEXTS.label.prompt, 'Richtig', 'Falsch']));
  });

  it('Richtig/Falsch: „Richtig“ links, „Falsch“ rechts', () => {
    const game = startGame();
    tapTarget('quiz:start');
    game.answer(true);
    tapTarget('quiz:next');
    const [left, right] = game.state().fields;
    expect(left?.id).toBe('quiz:true');
    expect(right?.id).toBe('quiz:false');
    expect((left?.x ?? 0) < (right?.x ?? 0)).toBe(true);
    expect(game.state().fields.map((field) => field.key)).toEqual(['quiz.true', 'quiz.false']);
  });

  it('Zuordnen: Paare mit Nummer, „Prüfen“ erst mit allen Paaren, nach dem Prüfen stehen die Partner nebeneinander', () => {
    const game = startGame();
    tapTarget('quiz:start');
    for (let i = 0; i < 2; i++) {
      game.answer(true);
      tapTarget('quiz:next');
    }
    expect(game.state().format).toBe('matching');
    expect(game.state().canCheck).toBe(false);
    expect(tapTarget('quiz:check')).toBe(false);
    tapTarget(game.idOf('quizzes.jonas-05-first-week.origins.gelatine', 'left'));
    const tissue = game.idOf('quizzes.jonas-05-first-week.origins.tissue', 'right');
    tapTarget(tissue);
    expect(game.state().fields.find((field) => field.id === 'quiz:left:0')?.pairedWith).toBe(tissue);
    expect(game.fake.visibleTexts()).toContain(t('quiz.pairLabel', { number: 1, text: TEXTS.origins.gelatine }));
    tapTarget(tissue);
    expect(game.state().fields.find((field) => field.id === 'quiz:left:0')?.pairedWith).toBeNull();
    game.answer(false);
    expect(game.state()).toMatchObject({ phase: 'feedback', answerCorrect: false });
    expect(game.fake.visibleTexts()).toContain(de.quiz.feedback.wrongMatching);
    const fields = game.state().fields;
    for (const [index, pair] of (QUIZ?.questions[2]?.format === 'matching' ? QUIZ.questions[2].pairs : []).entries()) {
      const left = fields.find((field) => field.key === pair.leftKey);
      const right = fields.find((field) => field.key === pair.rightKey);
      expect(left?.y, String(index)).toBe(right?.y);
    }
  });

  it('Pause verdeckt Frage und Felder und behält die Paare', () => {
    const game = startGame();
    tapTarget('quiz:start');
    for (let i = 0; i < 2; i++) {
      game.answer(true);
      tapTarget('quiz:next');
    }
    tapTarget(game.idOf('quizzes.jonas-05-first-week.origins.carmine', 'left'));
    tapTarget(game.idOf('quizzes.jonas-05-first-week.origins.scaleInsects', 'right'));
    tapTarget('quiz:pause');
    expect(game.state()).toMatchObject({ paused: true, fields: [] });
    const texts = game.fake.visibleTexts();
    expect(texts).toEqual(expect.arrayContaining([de.quiz.pausedTitle, de.quiz.resume]));
    expect(texts).not.toContain(TEXTS.origins.prompt);
    expect(targets.get('quiz:left:0')?.enabled).toBe(false);
    tapTarget('quiz:resume');
    expect(game.state().paused).toBe(false);
    expect(game.state().fields.find((field) => field.id === 'quiz:left:1')?.pairedWith).not.toBeNull();
    expect(game.fake.visibleTexts()).toContain(TEXTS.origins.prompt);
  });

  it('Auto-Pause nur bei offener Frage', () => {
    const game = startGame();
    game.fake.scene.game.events.emit('blur');
    expect(game.state().paused).toBe(false);
    tapTarget('quiz:start');
    game.fake.scene.game.events.emit('hidden');
    expect(game.state().paused).toBe(true);
    tapTarget('quiz:resume');
    game.answer(true);
    game.fake.scene.game.events.emit('blur');
    expect(game.state()).toMatchObject({ phase: 'feedback', paused: false });
  });

  it('Ende mit Banner: nach Frage 5 „Woche geschafft!“, genau ein finish mit 3 Sternen', () => {
    const game = startGame();
    tapTarget('quiz:start');
    for (let i = 0; i < 5; i++) {
      game.answer(true);
      tapTarget('quiz:next');
    }
    expect(game.state()).toMatchObject({ phase: 'over', fields: [], correct: 5 });
    expect(game.fake.visibleTexts()).toContain(de.quiz.end);
    expect(game.fake.results).toEqual([]);
    game.fake.fireTimers();
    game.fake.fireTimers();
    expect(game.fake.results).toEqual([{ stars: 3, lifeValueChanges: {}, cardIds: [] }]);
  });

  it('B12-Frage: Rückmeldung mit Hinweis auf ärztlichen Rat', () => {
    const game = startGame();
    tapTarget('quiz:start');
    for (let i = 0; i < 4; i++) {
      game.answer(true);
      tapTarget('quiz:next');
    }
    game.answer(true);
    expect(game.fake.visibleTexts()).toContain(`${de.quiz.feedback.correct} ${de.quiz.feedback.health}`);
  });

  it('Abbruch nach drei Fragen: destroy() meldet kein Ergebnis und räumt die Flächen ab', () => {
    const game = startGame();
    tapTarget('quiz:start');
    for (let i = 0; i < 3; i++) {
      game.answer(false);
      tapTarget('quiz:next');
    }
    game.handle.destroy();
    game.fake.fireTimers();
    expect(game.fake.results).toEqual([]);
    expect([...game.fake.containers.keys()].filter((id) => id.startsWith('quiz:'))).toEqual([]);
    expect(game.fake.scene.game.events.count('blur')).toBe(0);
  });
});

describe('Darstellung und Lesbarkeit', () => {
  it('Felder ≥ 100 × 100, im Spielfeld, ohne Überlappung mit anderen Flächen, in jedem Format und nach der Antwort', () => {
    const game = startGame();
    tapTarget('quiz:start');
    const bottom = game.fake.host.area.y + game.fake.host.area.height - 48;
    for (let i = 0; i < 5; i++) {
      for (const phase of ['offen', 'beantwortet'] as const) {
        if (phase === 'beantwortet') game.answer(false);
        const rects = [...game.fake.containers.entries()]
          .filter(([id]) => id.startsWith('quiz:'))
          .map(([id, rect]) => [id, rect as R] as const);
        for (const field of game.state().fields) {
          expect(field.width).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
          expect(field.height).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
        }
        for (const [idA, a] of rects) {
          expect(a.x, idA).toBeGreaterThanOrEqual(0);
          expect(a.x + a.width, idA).toBeLessThanOrEqual(720);
          expect(a.y + a.height, `${idA} Frage ${i + 1}`).toBeLessThanOrEqual(bottom);
          for (const [idB, b] of rects) {
            // „Prüfen“ und „Weiter“ teilen sich den Platz, sichtbar ist immer nur eine
            if (idA >= idB || (idA.startsWith('quiz:nav:') && idB.startsWith('quiz:nav:'))) continue;
            expect(overlaps(a, b), `${idA} / ${idB} Frage ${i + 1} ${phase}`).toBe(false);
          }
        }
      }
      tapTarget('quiz:next');
    }
  });

  it('Alle Texte mindestens 32 Spielpixel, in jeder Phase', () => {
    const game = startGame();
    const checkFonts = (): void => {
      for (const text of game.fake.texts) expect(fontSize(text), text.text).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    };
    checkFonts();
    tapTarget('quiz:start');
    checkFonts();
    game.answer(false);
    checkFonts();
    tapTarget('quiz:next');
    tapTarget('quiz:pause');
    checkFonts();
  });

  it('Keine Hinweise vorab: offene Felder sehen bis auf den Text gleich aus, der Hook nennt nur Schlüssel', () => {
    const game = startGame();
    tapTarget('quiz:start');
    const ids = game.state().fields.map((field) => field.id);
    for (const id of ids) expect(fieldBackground(id)).toEqual(fieldBackground(ids[0] ?? ''));
    for (const field of game.state().fields) {
      expect(Object.keys(field).sort()).toEqual(['height', 'id', 'key', 'mark', 'pairedWith', 'width', 'x', 'y']);
      expect(field.mark).toBe('offen');
    }
    expect(game.state().answerCorrect).toBeNull();
  });

  it('Fragetexte passen in höchstens vier Zeilen (Umbruchbreite 620 bei 34 px)', () => {
    for (const question of QUIZ?.questions ?? []) {
      const text = t(question.promptKey);
      expect(Math.ceil((text.length * 18) / 620), text).toBeLessThanOrEqual(4);
    }
  });
});

describe('Rückmeldung für den Ton', () => {
  it('meldet je gewertete Antwort genau eine Rückmeldung, Zuordnen erst beim Prüfen', () => {
    const game = startGame();
    tapTarget('quiz:start');
    game.answer(true);
    expect(game.fake.outcomes).toEqual(['hit']);
    tapTarget('quiz:next');
    game.answer(false);
    expect(game.fake.outcomes).toEqual(['hit', 'miss']);
  });
});
