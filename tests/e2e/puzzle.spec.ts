import { expect, test, type Page } from '@playwright/test';
import de from '../../locales/de.json' with { type: 'json' };
import {
  collectErrors,
  continueAfterCards,
  continueToPath,
  hookState,
  puzzleOf,
  puzzleState,
  SAVE_KEY,
  startPuzzle,
  station,
  tapPuzzleOption,
  tapTarget,
  waitForPhase,
  waitForPuzzle,
  waitForScene,
} from './helpers';

const MOBILE = 'mobil-hochkant';
const RUN_MS = 60_000;
const SEED = 7;

function onlyMobile(projectName: string): void {
  test.skip(projectName !== MOBILE, 'Läufe des Backspiels nur im Touch-Projekt');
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

/** Wählt in jedem Schritt die billigste als passend gemeldete Zutat, bis die Runde endet. */
async function bakeCheapest(page: Page): Promise<void> {
  for (let guard = 0; guard < 4; guard++) {
    const game = await puzzleState(page);
    if (game.phase === 'done') return;
    const cheapest = [...game.tiles].filter((tile) => tile.fit).sort((a, b) => a.price - b.price)[0];
    if (cheapest === undefined) throw new Error('Kein passendes Feld');
    await tapPuzzleOption(page, cheapest.optionId, game.stepIndex === game.stepCount - 1 ? 'end' : 'fit');
  }
  throw new Error('Runde endete nicht');
}

test.describe('Kuchen ohne Ei (Touch)', () => {
  test('Durchspielen nach Hook: billigste passende Zutaten, 3 Sterne, Beziehungen +5, Budget +5, keine Karte', { tag: '@smoke' }, async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    const errors = collectErrors(page);
    await startPuzzle(page, { seed: SEED });
    const intro = await hookState(page);
    expect(texts(intro)).toContain('Kuchen ohne Ei');
    expect(texts(intro).some((text) => text.includes('9 €'))).toBe(true);
    expect(puzzleOf(intro)?.tiles).toEqual([]);

    await tapTarget(page, 'puzzle:start');
    const first = await waitForPuzzle(page, { phase: 'picking', stepIndex: 0 });
    expect(texts(first)).toEqual(expect.arrayContaining(['Schritt 1 von 3', 'Geld 9 €', de.puzzle.prompts.egg]));
    expect(puzzleOf(first)?.tiles).toHaveLength(4);

    await tapPuzzleOption(page, 'apple-sauce', 'fit');
    const second = await waitForPuzzle(page, { phase: 'picking', stepIndex: 1 });
    expect(puzzleOf(second)).toMatchObject({ slotId: 'butter', moneyLeft: 8 });
    expect(texts(second)).toEqual(expect.arrayContaining(['Apfelmus', 'Schritt 2 von 3', 'Geld 8 €']));
    await bakeCheapest(page);
    const done = await waitForPuzzle(page, { phase: 'done' });
    expect(puzzleOf(done)).toMatchObject({ mistakes: 0, moneyLeft: 5, tiles: [] });
    expect(texts(done)).toContain(de.puzzle.end);

    await waitForPhase(page, 'result', 10_000);
    const result = (await hookState(page)).result;
    expect(result?.stars).toBe(3);
    expect(result?.lifeValueRows).toEqual([
      { key: 'relationships', delta: 5, value: 55 },
      { key: 'budget', delta: 5, value: 55 },
    ]);
    await continueToPath(page);
    const path = await hookState(page);
    expect(station(path, 'jonas-03').stars).toBe(3);
    expect(station(path, 'jonas-04').state).toBe('open');
    const saved = JSON.parse((await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)) ?? '{}');
    expect(saved.characters?.jonas?.stars?.['jonas-03']).toBe(3);
    expect(saved.seenCards ?? []).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('Fehlgriff Quark: Hinweis, Karte egg-substitutes „Neu im Lexikon“, 2 Sterne, Lexikon enthält sie', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(RUN_MS);
    const errors = collectErrors(page);
    await startPuzzle(page, { seed: SEED, start: true });
    const wrong = await tapPuzzleOption(page, 'quark', 'notFit');
    expect(puzzleOf(wrong)).toMatchObject({ mistakes: 1, moneyLeft: 9, stepIndex: 0 });
    expect(puzzleOf(wrong)?.tiles.find((tile) => tile.optionId === 'quark')?.state).toBe('wrong');
    expect(texts(wrong)).toContain('Nicht ganz: Quark ist ein Milchprodukt. Such weiter, es gibt viele Möglichkeiten.');
    await bakeCheapest(page);

    await waitForPhase(page, 'card', 10_000);
    const cardState = await hookState(page);
    expect(cardState.card).toMatchObject({ id: 'egg-substitutes', isNew: true, of: 1 });
    expect(texts(cardState)).toContain('Neu im Lexikon');
    await continueAfterCards(page);
    expect((await hookState(page)).result?.stars).toBe(2);
    await continueToPath(page);
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    expect((await hookState(page)).lexicon?.entries).toEqual(['egg-substitutes']);
    expect(errors).toEqual([]);
  });

  test('Zu teuer: Seidentofu bei Budget 0, Hinweis, kein Fehlgriff, kein Schrittwechsel', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    await startPuzzle(page, { seed: SEED, start: true, lifeValues: { relationships: 50, budget: 0, serenity: 50 } });
    const state = await tapPuzzleOption(page, 'silken-tofu', 'tooExpensive');
    expect(puzzleOf(state)).toMatchObject({ stepIndex: 0, mistakes: 0, moneyLeft: 4 });
    expect(texts(state)).toEqual(expect.arrayContaining(['Zu teuer: Seidentofu. Dann reicht das Geld nicht für den Rest.', 'Schritt 1 von 3', 'Geld 4 €']));
  });

  test('Abbruch nach Fehlgriff: Zurück im Browser führt zum Pfad, nichts verbucht', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    const errors = collectErrors(page);
    await startPuzzle(page, { seed: SEED });
    const saveBefore = (await hookState(page)).save;
    const storageBefore = await storageSnapshot(page);
    await tapTarget(page, 'puzzle:start');
    await waitForPuzzle(page, { phase: 'picking', stepIndex: 0 });
    await tapPuzzleOption(page, 'quark', 'notFit');
    await page.goBack();
    await waitForScene(page, 'path');
    const path = await hookState(page);
    expect(path.save).toEqual(saveBefore);
    expect(path.save?.seenCards ?? []).toEqual([]);
    expect(station(path, 'jonas-03').stars).toBe(0);
    expect(await storageSnapshot(page)).toEqual(storageBefore);
    expect(errors).toEqual([]);
  });
});
