import { expect, test, type Page } from '@playwright/test';
import de from '../../locales/de.json' with { type: 'json' };
import {
  collectErrors,
  continueAfterCards,
  continueToPath,
  dialogueOf,
  hookState,
  SAVE_KEY,
  startDialogue,
  station,
  tapDialogueAnswer,
  tapDialogueNext,
  tapTarget,
  waitForDialogue,
  waitForPhase,
  waitForScene,
} from './helpers';

const MOBILE = 'mobil-hochkant';
/** Volle Läufe: fünf Runden mit Tipps; mit abgelaufener Bedenkzeit (20 s) großzügig für ausgelastete CI-Rechner. */
const RUN_MS = 90_000;
const SEED = 7;
const TEXTS = de.dialogues['jonas-04-sunday-lunch'];

function onlyMobile(projectName: string): void {
  test.skip(projectName !== MOBILE, 'Läufe des Dialog-Duells nur im Touch-Projekt');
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

/** Spielt die restlichen Runden mit der Antwort des genannten Werts je Runde (Index = Runde − 1). */
async function playRounds(page: Page, choices: readonly number[]): Promise<void> {
  for (let guard = 0; guard < 6; guard++) {
    const game = dialogueOf(await hookState(page));
    if (game === undefined || game.phase === 'done') return;
    const choice = choices[game.roundNumber - 1];
    if (choice === undefined) throw new Error(`Keine Wahl für Runde ${game.roundNumber}`);
    await tapDialogueAnswer(page, choice);
    await tapDialogueNext(page);
  }
  throw new Error('Runde endete nicht');
}

test.describe('Sonntagsessen bei Mias Eltern (Touch)', () => {
  test('Durchspielen nach Hook: immer freundlich, Stimmung 100, 3 Sterne, Beziehungen +5, Gelassenheit +5, keine Karte', { tag: '@smoke' }, async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    const errors = collectErrors(page);
    await startDialogue(page, { seed: SEED });
    const intro = await hookState(page);
    expect(texts(intro)).toContain(de.levels['jonas-04'].title);
    expect(texts(intro)).not.toContain(TEXTS.mother.prompt);
    expect(dialogueOf(intro)).toMatchObject({ phase: 'intro', mood: 45, thinkMs: 25_000, answers: [] });

    await tapTarget(page, 'dialogue:start');
    const first = await waitForDialogue(page, { phase: 'asking', roundNumber: 1 });
    expect(texts(first)).toEqual(expect.arrayContaining(['Runde 1 von 5', 'Stimmung 45', TEXTS.speakers.mother, TEXTS.mother.prompt]));
    expect(dialogueOf(first)?.answers).toHaveLength(3);

    const reacted = await tapDialogueAnswer(page, 20);
    expect(texts(reacted)).toEqual(expect.arrayContaining([TEXTS.mother.friendlyReaction, 'Stimmung 65', de.dialogue.next]));
    expect(dialogueOf(reacted)?.answers.filter((entry) => entry.state === 'chosen')).toHaveLength(1);
    const second = await tapDialogueNext(page);
    expect(dialogueOf(second)).toMatchObject({ roundNumber: 2, roundId: 'round-2', reaction: null });
    expect(texts(second)).toEqual(expect.arrayContaining(['Runde 2 von 5', TEXTS.speakers.uncle, TEXTS.uncle.prompt]));
    expect(texts(second)).not.toContain(TEXTS.mother.friendlyReaction);

    await playRounds(page, [20, 20, 20, 20, 20]);
    const done = await waitForDialogue(page, { phase: 'done' });
    expect(dialogueOf(done)).toMatchObject({ mood: 100, slips: 0, endReason: 'done', answers: [] });
    expect(texts(done)).toContain(de.dialogue.end);

    await waitForPhase(page, 'result', 10_000);
    const result = (await hookState(page)).result;
    expect(result?.stars).toBe(3);
    expect(result?.lifeValueRows).toEqual([
      { key: 'relationships', delta: 5, value: 55 },
      { key: 'serenity', delta: 5, value: 55 },
    ]);
    await continueToPath(page);
    const path = await hookState(page);
    expect(station(path, 'jonas-04').stars).toBe(3);
    expect(station(path, 'jonas-05').state).toBe('open');
    const saved = JSON.parse((await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)) ?? '{}');
    expect(saved.characters?.jonas?.stars?.['jonas-04']).toBe(3);
    expect(saved.seenCards ?? []).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('Proteinfrage verpatzt: Karte plant-protein „Neu im Lexikon“, Lexikon enthält sie', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    const errors = collectErrors(page);
    await startDialogue(page, { seed: SEED, start: true });
    await tapDialogueAnswer(page, 20);
    await tapDialogueNext(page);
    const wrong = await tapDialogueAnswer(page, -15);
    expect(texts(wrong)).toContain(TEXTS.uncle.lecturingReaction);
    expect(dialogueOf(wrong)).toMatchObject({ mood: 50, slips: 1 });
    await tapDialogueNext(page);
    // Rest: 50 → 70 → 70 → 70, also 2 Sterne mit einem Patzer
    await playRounds(page, [20, -15, 20, 0, 0]);

    await waitForPhase(page, 'card', 10_000);
    const cardState = await hookState(page);
    expect(cardState.card).toMatchObject({ id: 'plant-protein', isNew: true, of: 1 });
    expect(texts(cardState)).toContain('Neu im Lexikon');
    await continueAfterCards(page);
    const result = (await hookState(page)).result;
    expect(result?.stars).toBe(2);
    expect(result?.lifeValueRows).toEqual([]);
    await continueToPath(page);
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    expect((await hookState(page)).lexicon?.entries).toEqual(['plant-protein']);
    expect(errors).toEqual([]);
  });

  test('Zeit abgelaufen: Stille am Tisch, Stimmung −10, Felder gesperrt, Weiter führt zur nächsten Runde', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    const errors = collectErrors(page);
    // Gelassenheit 0: kürzeste Bedenkzeit (20 s), echte Zeit ohne Antwort
    await startDialogue(page, { seed: SEED, start: true, lifeValues: { relationships: 50, budget: 50, serenity: 0 } });
    expect((await hookState(page)).texts).toContain('Zeit 0:20');
    const silent = await waitForDialogue(page, { phase: 'reacting', roundNumber: 1, reaction: 'silence' }, 40_000);
    expect(dialogueOf(silent)).toMatchObject({ mood: 35, slips: 1, leftMs: 0, chosenId: null });
    expect(dialogueOf(silent)?.answers.every((entry) => entry.state === 'locked')).toBe(true);
    expect(texts(silent)).toEqual(expect.arrayContaining([de.dialogue.silence, 'Stimmung 35']));
    expect((silent.targets ?? []).some((target) => target.id.startsWith('dialogue:answer:'))).toBe(false);
    const next = await tapDialogueNext(page);
    expect(dialogueOf(next)).toMatchObject({ phase: 'asking', roundNumber: 2, leftMs: 20_000 });
    expect(errors).toEqual([]);
  });

  test('Pause: Spruch und Antworten verschwinden, die Uhr steht, „Weiter geht’s“ setzt fort', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    await startDialogue(page, { seed: SEED, start: true });
    await tapTarget(page, 'dialogue:pause');
    const paused = await waitForDialogue(page, { phase: 'paused' });
    expect(texts(paused)).toContain(de.dialogue.pausedTitle);
    expect(texts(paused)).not.toContain(TEXTS.mother.prompt);
    expect((paused.targets ?? []).some((target) => target.id.startsWith('dialogue:answer:'))).toBe(false);
    const left = dialogueOf(paused)?.leftMs;
    await page.waitForTimeout(1_500);
    expect(dialogueOf(await hookState(page))?.leftMs).toBe(left);
    await tapTarget(page, 'dialogue:resume');
    const resumed = await waitForDialogue(page, { phase: 'asking', roundNumber: 1 });
    expect(texts(resumed)).toContain(TEXTS.mother.prompt);
  });

  test('Abbruch nach negativer Antwort: Zurück im Browser führt zum Pfad, nichts verbucht', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    const errors = collectErrors(page);
    await startDialogue(page, { seed: SEED });
    const saveBefore = (await hookState(page)).save;
    const storageBefore = await storageSnapshot(page);
    await tapTarget(page, 'dialogue:start');
    await waitForDialogue(page, { phase: 'asking', roundNumber: 1 });
    await tapDialogueAnswer(page, 0);
    await tapDialogueNext(page);
    await tapDialogueAnswer(page, -15);
    await page.goBack();
    await waitForScene(page, 'path');
    const path = await hookState(page);
    expect(path.save).toEqual(saveBefore);
    expect(path.save?.seenCards ?? []).toEqual([]);
    expect(station(path, 'jonas-04').stars).toBe(0);
    expect(await storageSnapshot(page)).toEqual(storageBefore);
    expect(errors).toEqual([]);
  });
});
