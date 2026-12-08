import { expect, test, type Page } from '@playwright/test';
import {
  collectErrors,
  continueAfterCards,
  continueToPath,
  hiddenOf,
  hiddenState,
  hookState,
  playHiddenBot,
  SAVE_KEY,
  startHiddenObject,
  station,
  tapChip,
  tapTarget,
  waitForHidden,
  waitForHiddenPhase,
  waitForPhase,
  waitForScene,
} from './helpers';

const MOBILE = 'mobil-hochkant';
/** Volle Läufe: sechs Listen mit Tipps und Aufdecken, großzügig für ausgelastete CI-Rechner. */
const FULL_RUN_MS = 60_000;
const SEED = 7;
/** Startwert, bei dem die Gelatine-Liste (Fruchtgummis) als erste kommt; bei 7 kommt sie zuletzt. */
const GELATINE_FIRST_SEED = 2;
const AFTER_SHOPPING = { relationships: 50, budget: 50, serenity: 55 };

function onlyMobile(projectName: string): void {
  test.skip(projectName !== MOBILE, 'Pause und volle Läufe nur im Touch-Projekt');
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

/** Wartet, bis eine Runde gestartet ist und mindestens `ms` Bedenkzeit verstrichen sind. */
async function waitElapsed(page: Page, ms: number): Promise<void> {
  await page.waitForFunction(
    (limit) => {
      const game = window.__VQUEST__?.play?.minigame;
      return game?.kind === 'hidden-object' && game.elapsedMs > limit;
    },
    ms,
    { timeout: 10_000 },
  );
}

/**
 * Tippt Liste für Liste alle tierischen Felder, bis die Liste mit `ingredientId` erscheint; dort
 * bleibt diese Zutat ungetippt, es wird geblättert und das Aufdecken abgewartet. Endet in der
 * nächsten laufenden Liste.
 */
async function missIngredient(page: Page, ingredientId: string): Promise<void> {
  for (let guard = 0; guard < 6; guard++) {
    const game = await hiddenState(page);
    const target = game.chips.some((chip) => chip.ingredientId === ingredientId);
    for (const chip of game.chips) {
      if (!chip.animal || chip.ingredientId === ingredientId || chip.state !== 'open') continue;
      await tapChip(page, chip.index);
      await waitForHidden(page, { listIndex: game.listIndex, hint: 'found' });
    }
    await tapTarget(page, 'hidden:next');
    if (target) {
      await waitForHidden(page, { phase: 'reveal', listIndex: game.listIndex, hint: 'missed' });
      await waitForHidden(page, { phase: 'running', listIndex: game.listIndex + 1 });
      return;
    }
    await waitForHidden(page, { phase: 'running', listIndex: game.listIndex + 1 });
  }
  throw new Error(`Zutat ${ingredientId} kam in keiner Liste vor`);
}

test.describe('Kleingedrucktes: Rauchtest (Touch und Maus)', () => {
  test('Station 2: Einführung, ein Fund, ein Fehlgriff, Zurück zum Pfad ohne Verbuchung', { tag: '@smoke' }, async ({ page }) => {
    const errors = collectErrors(page);
    await startHiddenObject(page, { seed: SEED });
    const intro = await hookState(page);
    const introText = texts(intro).find((text) => text.includes('Listen'));
    expect(introText).toContain('6 Listen');
    expect(introText).toContain('1:15');
    const saveBefore = intro.save;
    const storageBefore = await storageSnapshot(page);

    await tapTarget(page, 'hidden:start');
    const running = await waitForHiddenPhase(page, 'running');
    expect(running.chips.length).toBeGreaterThan(0);

    const animal = running.chips.find((chip) => chip.animal);
    const plant = running.chips.find((chip) => !chip.animal);
    if (animal === undefined || plant === undefined) throw new Error('Liste ohne tierische oder ohne pflanzliche Zutat');
    await tapChip(page, animal.index);
    expect(hiddenOf(await waitForHidden(page, { found: 1, hint: 'found' }))?.found).toBe(1);
    await tapChip(page, plant.index);
    const wrong = hiddenOf(await waitForHidden(page, { mistakes: 1, hint: 'notAnimal' }));
    expect(wrong).toMatchObject({ found: 1, mistakes: 1, hint: 'notAnimal' });

    await page.goBack();
    await waitForScene(page, 'path');
    const path = await hookState(page);
    expect(path.save).toEqual(saveBefore);
    expect(path.play ?? null).toBeNull();
    expect(await storageSnapshot(page)).toEqual(storageBefore);
    expect(errors).toEqual([]);
  });
});

test.describe('Kleingedrucktes: Pause (Touch)', () => {
  test('Pause und Weiter: Restzeit bleibt 10 Sekunden lang stehen, Markierungen bleiben', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(FULL_RUN_MS);
    const errors = collectErrors(page);
    await startHiddenObject(page, { seed: SEED, start: true });
    const running = await hiddenState(page);
    const animal = running.chips.find((chip) => chip.animal);
    if (animal === undefined) throw new Error('Liste ohne tierische Zutat');
    await tapChip(page, animal.index);
    await waitElapsed(page, 1_500);
    await tapTarget(page, 'hidden:pause');
    const before = await waitForHiddenPhase(page, 'paused');
    await page.waitForTimeout(10_000);
    const still = await hiddenState(page);
    expect(still.phase).toBe('paused');
    expect(still.elapsedMs).toBe(before.elapsedMs);

    await tapTarget(page, 'hidden:resume');
    const resumed = hiddenOf(await waitForHidden(page, { phase: 'running', listIndex: running.listIndex }));
    expect(Math.abs((resumed?.elapsedMs ?? 0) - before.elapsedMs)).toBeLessThanOrEqual(200);
    expect(resumed?.chips.map((chip) => chip.state)).toEqual(
      running.chips.map((chip) => (chip.index === animal.index ? 'found' : 'open')),
    );
    expect(resumed?.found).toBe(1);
    expect(errors).toEqual([]);
  });

  test('Kein Lesen in der Pause: Etikett verdeckt, keine Felder und kein Blättern bedienbar', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    await startHiddenObject(page, { seed: SEED, start: true });
    const running = await hiddenState(page);
    const labelTexts = (await hookState(page)).textInfo
      ?.filter((info) => info.container === 'hidden:label' || info.container.startsWith('hidden:chip:'))
      .map((info) => info.text) ?? [];
    expect(labelTexts.length).toBeGreaterThan(running.chips.length);
    await tapTarget(page, 'hidden:pause');
    const paused = await waitForHidden(page, { phase: 'paused' });
    expect(hiddenOf(paused)?.chips).toEqual([]);
    expect(texts(paused)).toEqual(expect.arrayContaining(['Kurze Pause', 'Die Zutatenliste läuft nicht weg.', 'Weiter']));
    for (const info of paused.textInfo ?? []) {
      expect(info.container === 'hidden:label' || info.container.startsWith('hidden:chip:'), info.text).toBe(false);
      expect(['hidden:hint', 'hidden:nav'], info.text).not.toContain(info.container);
    }
    const ids = paused.targets?.map((target) => target.id) ?? [];
    expect(ids.some((id) => id.startsWith('hidden:chip:'))).toBe(false);
    expect(ids).not.toContain('hidden:next');
    expect(ids).not.toContain('hidden:pause');
    // Weder Produktname noch Zutatennamen sind in der Pause gemeldet
    for (const text of labelTexts) expect(texts(paused), text).not.toContain(text);

    // Ein Tipp auf die frühere Lage eines Feldes wirkt nicht
    const chip = running.chips[0];
    if (chip !== undefined) {
      const box = await page.locator('canvas').boundingBox();
      const factor = (box?.width ?? 0) / 720;
      await page.mouse.click((box?.x ?? 0) + (chip.x + chip.width / 2) * factor, (box?.y ?? 0) + (chip.y + chip.height / 2) * factor);
    }
    await page.waitForTimeout(500);
    expect(await hiddenState(page)).toMatchObject({ phase: 'paused', found: 0, mistakes: 0 });
  });

  test('Fenster verliert den Fokus: pausiert, bis jemand „Weiter“ wählt', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    await startHiddenObject(page, { seed: SEED, start: true });
    await waitElapsed(page, 1_000);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    const paused = await waitForHiddenPhase(page, 'paused');
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.waitForTimeout(1_000);
    expect(await hiddenState(page)).toMatchObject({ phase: 'paused', elapsedMs: paused.elapsedMs });
    await tapTarget(page, 'hidden:resume');
    await waitForHiddenPhase(page, 'running');
    await waitElapsed(page, paused.elapsedMs + 300);
  });

  test('Abbruch in der Pause: Zurück-Schaltfläche führt zum Pfad, nichts verbucht', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    await startHiddenObject(page, { seed: SEED });
    const saveBefore = (await hookState(page)).save;
    const storageBefore = await storageSnapshot(page);
    await tapTarget(page, 'hidden:start');
    const running = await waitForHiddenPhase(page, 'running');
    const animal = running.chips.find((chip) => chip.animal);
    if (animal !== undefined) await tapChip(page, animal.index);
    await tapTarget(page, 'hidden:pause');
    await waitForHiddenPhase(page, 'paused');
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    expect((await hookState(page)).save).toEqual(saveBefore);
    expect(await storageSnapshot(page)).toEqual(storageBefore);
  });

  test('Abbruch nach Übersehen: Gelatine übersehen, blättern, Zurück → Pfad, nichts verbucht', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(FULL_RUN_MS);
    const errors = collectErrors(page);
    await startHiddenObject(page, { seed: GELATINE_FIRST_SEED });
    const saveBefore = (await hookState(page)).save;
    const storageBefore = await storageSnapshot(page);
    await tapTarget(page, 'hidden:start');
    await waitForHiddenPhase(page, 'running');
    await missIngredient(page, 'gelatine');
    expect((await hiddenState(page)).missed).toBe(1);
    await page.goBack();
    await waitForScene(page, 'path');
    const path = await hookState(page);
    expect(path.save).toEqual(saveBefore);
    expect(path.save?.seenCards ?? []).toEqual([]);
    expect(station(path, 'jonas-02').stars).toBe(0);
    expect(await storageSnapshot(page)).toEqual(storageBefore);
    expect(errors).toEqual([]);
  });
});

test.describe('Kleingedrucktes: vollständige Läufe (Touch)', () => {
  test('Durchspielen nach Hook: alles gelesen, 3 Sterne, Gelassenheit +5, keine Karte, Station 3 offen', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(FULL_RUN_MS);
    const errors = collectErrors(page);
    await startHiddenObject(page, { seed: SEED, start: true });
    const end = await playHiddenBot(page);
    expect(end).toMatchObject({ endReason: 'done', found: 6, mistakes: 0, missed: 0 });
    expect(texts(await hookState(page))).toContain('Alles gelesen!');

    await waitForPhase(page, 'result', 10_000);
    const result = (await hookState(page)).result;
    expect(result?.stars).toBe(3);
    expect(result?.lifeValueRows).toEqual([{ key: 'serenity', delta: 5, value: 55 }]);
    await continueToPath(page);
    const path = await hookState(page);
    expect(station(path, 'jonas-02').stars).toBe(3);
    expect(station(path, 'jonas-03').state).toBe('open');
    const saved = JSON.parse((await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)) ?? '{}');
    expect(saved.characters?.jonas?.stars?.['jonas-02']).toBe(3);
    expect(saved.characters?.jonas?.lifeValues?.serenity).toBe(55);
    expect(saved.seenCards ?? []).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('Gelatine übersehen: Aufdecken, Karte gelatine „Neu im Lexikon“, 2 Sterne, Lexikon enthält sie', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(FULL_RUN_MS);
    const errors = collectErrors(page);
    await startHiddenObject(page, { seed: SEED, start: true });
    // Aufdecken mit genanntem Namen: auf der Gelatine-Liste blättern, ohne sie zu tippen
    const revealSeen = page.waitForFunction(
      () => {
        const state = window.__VQUEST__;
        const game = state?.play?.minigame;
        return game?.kind === 'hidden-object' && game.phase === 'reveal' && (state?.texts ?? []).includes('Übersehen: Gelatine');
      },
      null,
      { timeout: FULL_RUN_MS, polling: 50 },
    );
    const end = await playHiddenBot(page, { skip: ['gelatine'] });
    await revealSeen;
    expect(end).toMatchObject({ endReason: 'done', found: 5, mistakes: 0, missed: 1 });

    await waitForPhase(page, 'card', 10_000);
    const cardState = await hookState(page);
    expect(cardState.card).toMatchObject({ id: 'gelatine', isNew: true, of: 1 });
    expect(texts(cardState)).toContain('Neu im Lexikon');
    await continueAfterCards(page);
    const result = (await hookState(page)).result;
    expect(result?.stars).toBe(2);
    expect(result?.lifeValueRows).toEqual([]);
    await continueToPath(page);
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    expect((await hookState(page)).lexicon?.entries).toEqual(['gelatine']);
    expect(errors).toEqual([]);
  });

  test('Wirkung des Wocheneinkaufs: Gelassenheit 55 → 1:15, nach +5 beginnt „Nochmal“ mit 1:18', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(FULL_RUN_MS);
    await startHiddenObject(page, { seed: SEED, lifeValues: AFTER_SHOPPING });
    expect((await hiddenState(page)).durationMs).toBe(75_000);
    expect(texts(await hookState(page)).some((text) => text.includes('1:15'))).toBe(true);
    await tapTarget(page, 'hidden:start');
    await waitForHiddenPhase(page, 'running');
    await playHiddenBot(page);
    await waitForPhase(page, 'result', 10_000);
    expect((await hookState(page)).result?.lifeValueRows).toEqual([{ key: 'serenity', delta: 5, value: 60 }]);
    await tapTarget(page, 'result:again');
    const again = await waitForHiddenPhase(page, 'intro');
    expect(again).toMatchObject({ durationMs: 78_000, elapsedMs: 0, found: 0 });
    expect(texts(await hookState(page)).some((text) => text.includes('1:18'))).toBe(true);
  });
});
