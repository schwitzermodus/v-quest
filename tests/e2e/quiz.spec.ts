import { expect, test, type Page } from '@playwright/test';
import de from '../../locales/de.json' with { type: 'json' };
import {
  answerQuiz,
  collectErrors,
  continueAfterCards,
  continueToPath,
  hookState,
  QUIZ,
  quizNext,
  quizOf,
  SAVE_KEY,
  startQuiz,
  station,
  tapTarget,
  waitForPhase,
  waitForQuiz,
  waitForScene,
} from './helpers';

const MOBILE = 'mobil-hochkant';
/** Volle Läufe: fünf Fragen mit Tipps, großzügig für ausgelastete CI-Rechner. */
const RUN_MS = 90_000;
const SEED = 7;
const TEXTS = de.quizzes['jonas-05-first-week'];

function onlyMobile(projectName: string): void {
  test.skip(projectName !== MOBILE, 'Läufe der Quiz-Station nur im Touch-Projekt');
}

function texts(state: Awaited<ReturnType<typeof hookState>>): readonly string[] {
  return state.texts ?? [];
}

async function storageSnapshot(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() => {
    const out: Record<string, string> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key !== null) out[key] = window.localStorage.getItem(key) ?? '';
    }
    return out;
  });
}

/** Schlüssel der richtigen Option von Frage 1 laut Quiz-Datensatz. */
function correctKeyOfFirst(): string {
  const question = QUIZ.questions[0];
  return question?.format === 'multiple-choice' ? (question.optionKeys[question.correctIndex] ?? '') : '';
}

/** Beantwortet die Fragen ab der aktuellen bis Frage `rights.length`; `rights[i]` gilt für Frage i + 1. */
async function playQuestions(page: Page, rights: readonly boolean[]): Promise<void> {
  for (let guard = 0; guard < 6; guard++) {
    const game = quizOf(await hookState(page));
    if (game === undefined || game.phase === 'over' || game.questionNumber > rights.length) return;
    const right = rights[game.questionNumber - 1];
    if (right === undefined) throw new Error(`Keine Wahl für Frage ${game.questionNumber}`);
    await answerQuiz(page, right);
    await quizNext(page);
  }
  throw new Error('Quiz endete nicht');
}

test.describe('Quiz-Station „Die erste Woche“ (Touch)', () => {
  test('Fehlerfrei nach Daten: 3 Sterne, keine Karte, keine Lebenswertänderung', { tag: '@smoke' }, async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    const errors = collectErrors(page);
    await startQuiz(page, { seed: SEED });
    const intro = await hookState(page);
    expect(texts(intro)).toContain(de.levels['jonas-05'].title);
    expect(texts(intro)).not.toContain(TEXTS.whey.prompt);
    expect(texts(intro)).not.toContain('Kommt bald!');
    expect(quizOf(intro)).toMatchObject({ phase: 'intro', fields: [] });
    const lifeBefore = intro.save?.characters?.jonas?.lifeValues;

    await tapTarget(page, 'quiz:start');
    const first = await waitForQuiz(page, { phase: 'asking', questionNumber: 1 });
    expect(texts(first)).toEqual(expect.arrayContaining(['Frage 1 von 5', TEXTS.whey.prompt]));
    expect(quizOf(first)?.fields.every((field) => field.mark === 'offen')).toBe(true);

    const answered = await answerQuiz(page, true);
    expect(texts(answered)).toEqual(expect.arrayContaining([de.quiz.feedback.correct, de.quiz.next]));
    expect(quizOf(answered)?.fields.find((field) => field.key === correctKeyOfFirst())?.mark).toBe('richtig');
    const second = await quizNext(page);
    expect(texts(second)).toContain('Frage 2 von 5');
    expect(texts(second)).not.toContain(de.quiz.feedback.correct);

    await playQuestions(page, [true, true, true, true, true]);
    const over = await waitForQuiz(page, { phase: 'over' });
    expect(quizOf(over)).toMatchObject({ correct: 5, fields: [] });
    expect(texts(over)).toContain(de.quiz.end);

    await waitForPhase(page, 'result', 10_000);
    const result = (await hookState(page)).result;
    expect(result?.stars).toBe(3);
    expect(result?.lifeValueRows).toEqual([]);
    await continueToPath(page);
    const path = await hookState(page);
    expect(station(path, 'jonas-05').stars).toBe(3);
    expect(path.save?.characters?.jonas?.lifeValues).toEqual(lifeBefore);
    const saved = JSON.parse((await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)) ?? '{}');
    expect(saved.characters?.jonas?.stars?.['jonas-05']).toBe(3);
    expect(saved.seenCards ?? []).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('Drei richtig: 1 Stern, Karten whey-is-milk und egg-substitutes „Neu im Lexikon“, Lexikon enthält sie', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    const errors = collectErrors(page);
    await startQuiz(page, { seed: SEED, start: true });
    const wrong = await answerQuiz(page, false);
    expect(texts(wrong)).toContain(de.quiz.feedback.wrongOption.replace('{{answer}}', TEXTS.whey.milk));
    expect(quizOf(wrong)?.fields.map((field) => field.mark).sort()).toEqual(['falsch', 'offen', 'richtig']);
    await quizNext(page);
    await playQuestions(page, [false, true, true, false, true]);

    await waitForPhase(page, 'card', 10_000);
    const firstCard = await hookState(page);
    expect(firstCard.card).toMatchObject({ id: 'whey-is-milk', isNew: true, of: 2 });
    expect(texts(firstCard)).toContain('Neu im Lexikon');
    await continueAfterCards(page);
    const result = (await hookState(page)).result;
    expect(result?.stars).toBe(1);
    expect(result?.lifeValueRows).toEqual([]);
    await continueToPath(page);
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    expect([...((await hookState(page)).lexicon?.entries ?? [])].sort()).toEqual(['egg-substitutes', 'whey-is-milk']);
    expect(errors).toEqual([]);
  });

  test('Zwei richtig: 0 Sterne, „Nochmal“ beginnt mit Einführung und Frage 1', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    const errors = collectErrors(page);
    await startQuiz(page, { seed: SEED, start: true });
    await playQuestions(page, [false, false, true, false, true]);
    await waitForPhase(page, 'card', 10_000);
    expect((await hookState(page)).card).toMatchObject({ id: 'whey-is-milk', of: 3 });
    await continueAfterCards(page);
    expect((await hookState(page)).result?.stars).toBe(0);
    await tapTarget(page, 'result:again');
    const again = await waitForQuiz(page, { phase: 'intro' });
    expect(quizOf(again)).toMatchObject({ correct: 0, fields: [] });
    await tapTarget(page, 'quiz:start');
    const first = await waitForQuiz(page, { phase: 'asking', questionNumber: 1 });
    expect(quizOf(first)?.answerCorrect).toBeNull();
    expect(errors).toEqual([]);
  });

  test('Abbruch nach drei Fragen: Zurück im Browser führt zum Pfad, nichts verbucht', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    const errors = collectErrors(page);
    await startQuiz(page, { seed: SEED });
    const saveBefore = (await hookState(page)).save;
    const storageBefore = await storageSnapshot(page);
    await tapTarget(page, 'quiz:start');
    await waitForQuiz(page, { phase: 'asking', questionNumber: 1 });
    for (let i = 0; i < 3; i++) {
      await answerQuiz(page, false);
      await quizNext(page);
    }
    await page.goBack();
    await waitForScene(page, 'path');
    const path = await hookState(page);
    expect(path.save).toEqual(saveBefore);
    expect(path.save?.seenCards ?? []).toEqual([]);
    expect(station(path, 'jonas-05').stars).toBe(0);
    expect(await storageSnapshot(page)).toEqual(storageBefore);
    expect(errors).toEqual([]);
  });

  test('Pause verdeckt Frage und Felder, Paare bleiben erhalten', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    await startQuiz(page, { seed: SEED, start: true });
    await playQuestions(page, [true, true]);
    await waitForQuiz(page, { phase: 'asking', questionNumber: 3 });
    const game = quizOf(await hookState(page));
    const pair = QUIZ.questions[2]?.format === 'matching' ? QUIZ.questions[2].pairs[0] : undefined;
    if (game === undefined || pair === undefined) throw new Error('Zuordnen fehlt');
    await tapTarget(page, game.fields.find((field) => field.key === pair.leftKey)?.id ?? '');
    await tapTarget(page, game.fields.find((field) => field.key === pair.rightKey)?.id ?? '');
    await waitForQuiz(page, { phase: 'asking', questionNumber: 3, pairs: 1 });
    await tapTarget(page, 'quiz:pause');
    const paused = await waitForQuiz(page, { paused: true });
    expect(texts(paused)).toContain(de.quiz.pausedTitle);
    expect(texts(paused)).not.toContain(TEXTS.origins.prompt);
    expect((paused.targets ?? []).some((target) => target.id.startsWith('quiz:left:'))).toBe(false);
    await tapTarget(page, 'quiz:resume');
    const resumed = await waitForQuiz(page, { phase: 'asking', questionNumber: 3, paused: false, pairs: 1 });
    expect(texts(resumed)).toContain(TEXTS.origins.prompt);
  });
});
