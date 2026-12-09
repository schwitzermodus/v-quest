import { expect, test, type Page } from '@playwright/test';
import type { ReactionHookState } from '../../src/minigames/host';
import {
  reactionOf,
  collectErrors,
  continueAfterCards,
  continueToPath,
  hookState,
  PAGE_BEFORE,
  playReactionBot,
  reactionState,
  SAVE_KEY,
  seedSave,
  startReaction,
  station,
  tapProduct,
  tapTarget,
  waitForPhase,
  waitForReactionPhase,
  waitForScene,
} from './helpers';
import { earlyWheySeed, fullListSeed, NEW_LIFE_VALUES } from './reactionSim';

const MOBILE = 'mobil-hochkant';
const AFTER_ATTEMPT = { relationships: 50, budget: 55, serenity: 50 };
/** Lange Läufe bis zum Rundenende (45–75 s Echtzeit). */
const LONG_RUN_MS = 180_000;
const ROUND_END_TIMEOUT = 120_000;

function onlyMobile(projectName: string): void {
  test.skip(projectName !== MOBILE, 'vollständige Läufe nur im Touch-Projekt');
}

/** Wartet auf ein ganz sichtbares Produkt, das `match` erfüllt, und liefert seinen Schlüssel. */
async function waitForProduct(page: Page, match: (item: ReactionHookState['items'][number]) => boolean, timeout = 20_000): Promise<string> {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const game = await reactionState(page);
    const item = game.items.find((entry) => entry.state === 'shelf' && entry.x >= 10 && entry.x + entry.width <= 680 && match(entry));
    if (item !== undefined) return item.key;
    await page.waitForTimeout(50);
  }
  throw new Error('Kein passendes Produkt sichtbar');
}

/** Tippt das nächste passende Produkt an, bis ein Tipp wirkt. */
async function tapNext(page: Page, match: (item: ReactionHookState['items'][number]) => boolean): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const key = await waitForProduct(page, match);
    if (await tapProduct(page, key)) return key;
  }
  throw new Error('Kein Tipp hat gewirkt');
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

function texts(state: Awaited<ReturnType<typeof hookState>>): readonly string[] {
  return state.texts ?? [];
}

test.describe('Wocheneinkauf: Rauchtests (Touch und Maus)', () => {
  test('Einführung, Start, ein Kauf per Tipp bzw. Klick, Zurück zum Pfad', { tag: '@smoke' }, async ({ page }) => {
    const errors = collectErrors(page);
    await startReaction(page, { seed: 7, start: false });
    let state = await hookState(page);
    expect(texts(state)).toContain('Der große Wocheneinkauf');
    expect(texts(state).some((text) => text.includes('15') && text.includes('25 €'))).toBe(true);
    expect(texts(state)).toContain('Los geht’s!');
    expect(state.play?.minigame).toMatchObject({ phase: 'intro', elapsedMs: 0, items: [], seed: 7 });

    await tapTarget(page, 'reaction:start');
    await waitForReactionPhase(page, 'running');
    state = await hookState(page);
    const game = reactionOf(state);
    expect(game?.items.length).toBeGreaterThanOrEqual(1);
    if ((game?.elapsedMs ?? 0) < 1000) expect(texts(state)).toContain('Zeit 1:15');
    expect(texts(state)).toContain('Geld 25 €');
    expect(texts(state)).toContain('Im Wagen: 0 von 15');
    expect(state.targets?.some((target) => target.id === 'reaction:pause')).toBe(true);
    // Das erste Produkt erscheint am rechten Rand
    expect(game?.items[0]?.x ?? 0).toBeGreaterThan(500);

    // Bot nimmt ein veganes Produkt: Zähler 1, Geld um dessen Preis gesunken
    const key = await tapNext(page, (item) => item.vegan);
    const after = await reactionState(page);
    const bought = after.items.find((item) => item.key === key);
    expect(after.inCart).toBe(1);
    expect(after.mistakes).toBe(0);
    expect(after.moneyLeft).toBe(25 - (bought?.price ?? 0));
    expect(bought?.state).toBe('taken');
    await page.waitForFunction(() => window.__VQUEST__?.texts?.includes('Im Wagen: 1 von 15') === true);

    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    expect((await hookState(page)).save?.characters.jonas).toBeUndefined();
    expect(errors).toEqual([]);
  });

  test('Tipp in der Vorschau: 48 Spielpixel Versatz, genau dieses Produkt liegt im Wagen', async ({ page }) => {
    const errors = collectErrors(page);
    await startReaction(page, { seed: 7, preview: true });
    expect((await hookState(page)).preview).toBe(true);
    const key = await tapNext(page, (item) => item.vegan);
    const after = await reactionState(page);
    expect(after.items.find((item) => item.key === key)?.state).toBe('taken');
    expect(after.items.filter((item) => item.state === 'taken')).toHaveLength(1);
    expect(after.inCart).toBe(1);
    expect(errors).toEqual([]);
  });

  test('Fehlgriff: Whey-Pulver wackelt zurück ins Regal, freundlicher Hinweis, Geld und Wagen gleich', async ({ page }) => {
    const errors = collectErrors(page);
    await startReaction(page, { seed: earlyWheySeed() });
    const before = await reactionState(page);
    const key = await tapNext(page, (item) => item.productId === 'whey');
    const after = await reactionState(page);
    expect(after.mistakes).toBe(1);
    expect(after.inCart).toBe(before.inCart);
    expect(after.moneyLeft).toBe(before.moneyLeft);
    expect(after.items.find((item) => item.key === key)?.state).toBe('rejected');
    await page.waitForFunction(() =>
      window.__VQUEST__?.texts?.includes('Huch, Whey-Pulver: nicht vegan. Ab zurück ins Regal!') === true,
    );
    // Ein weiterer Tipp auf dasselbe Produkt zählt nicht
    expect(await tapProduct(page, key)).toBe(false);
    expect((await reactionState(page)).mistakes).toBe(1);
    expect(errors).toEqual([]);
  });

  test('Pause und Weiter: Zeit und Produkte stehen still, Produkte sind keine Ziele', async ({ page }, testInfo) => {
    const errors = collectErrors(page);
    await startReaction(page, { seed: 7 });
    await page.waitForFunction(() => (window.__VQUEST__?.play?.minigame?.kind === 'reaction' ? window.__VQUEST__.play.minigame.elapsedMs : 0) > 3_000);
    await tapTarget(page, 'reaction:pause');
    await waitForReactionPhase(page, 'paused');
    const paused = await hookState(page);
    const before = reactionOf(paused);
    expect(texts(paused)).toEqual(expect.arrayContaining(['Kurze Pause', 'Der Einkaufswagen wartet geduldig auf dich.', 'Weiter']));
    // In der Pause nur Tafel und Kopfleiste, keine Kärtchentexte
    for (const info of paused.textInfo ?? []) {
      expect(info.container.startsWith('product:'), info.text).toBe(false);
      expect(['reaction:hint', 'reaction:cart']).not.toContain(info.container);
    }
    expect(paused.targets?.map((target) => target.id)).not.toContain('reaction:pause');

    // Ein Tipp auf ein Produkt wirkt in der Pause nicht
    const item = before?.items.find((entry) => entry.x > 0 && entry.x < 480);
    if (item !== undefined) {
      const box = await page.locator('canvas').boundingBox();
      const factor = (box?.width ?? 0) / 720;
      await page.mouse.click((box?.x ?? 0) + (item.x + 115) * factor, (box?.y ?? 0) + (item.y + 85) * factor);
    }
    await page.waitForTimeout(testInfo.project.name === MOBILE ? 10_000 : 1_000);
    const still = await reactionState(page);
    expect(still.phase).toBe('paused');
    expect(still.elapsedMs).toBe(before?.elapsedMs);
    expect(still.inCart).toBe(0);
    expect(still.mistakes).toBe(0);

    await tapTarget(page, 'reaction:resume');
    await waitForReactionPhase(page, 'running');
    const resumed = await reactionState(page);
    expect(Math.abs(resumed.elapsedMs - (before?.elapsedMs ?? 0))).toBeLessThanOrEqual(200);
    for (const entry of before?.items ?? []) {
      const now = resumed.items.find((other) => other.key === entry.key);
      if (now !== undefined) expect(Math.abs(now.x - entry.x)).toBeLessThanOrEqual(resumed.speed * 0.2);
    }
    expect(errors).toEqual([]);
  });

  test('Abbruch in der laufenden Runde: Whey und zwei Käufe, Zurück des Browsers, nichts verbucht', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(PAGE_BEFORE);
    await page.goto(`./?seed=${earlyWheySeed()}`);
    await waitForScene(page, 'start');
    const storageBefore = await storageSnapshot(page);
    const saveBefore = (await hookState(page)).save;
    await startReaction(page, { seed: earlyWheySeed(), goto: false });
    await tapNext(page, (item) => item.productId === 'whey');
    await tapNext(page, (item) => item.vegan && item.price <= 2);
    await tapNext(page, (item) => item.vegan && item.price <= 2);
    expect(await reactionState(page)).toMatchObject({ inCart: 2, mistakes: 1 });

    await page.goBack();
    await waitForScene(page, 'path');
    const state = await hookState(page);
    expect(state.save).toEqual(saveBefore);
    expect(state.save?.seenCards).toEqual([]);
    expect(station(state, 'jonas-01').stars).toBe(0);
    expect(await storageSnapshot(page)).toEqual(storageBefore);
    expect(errors).toEqual([]);
  });

  test('Ungültiger Startwert: seed=abc startet normal mit zufälligem Startwert, ohne Konsolenfehler', async ({ page }) => {
    const errors = collectErrors(page);
    await startReaction(page, { seed: 'abc' });
    const game = await reactionState(page);
    expect(Number.isInteger(game.seed)).toBe(true);
    expect(game.seed).toBeGreaterThanOrEqual(0);
    expect(game.seed).toBeLessThanOrEqual(4294967295);
    expect(errors).toEqual([]);
  });

  test('Unsichtbar: mit seed=7 erscheint nirgends ein Text oder Bedienelement zum Startwert', async ({ page }) => {
    await startReaction(page, { seed: 7, start: false });
    for (const phase of ['intro', 'running'] as const) {
      if (phase === 'running') {
        await tapTarget(page, 'reaction:start');
        await waitForReactionPhase(page, 'running');
      }
      const state = await hookState(page);
      for (const text of texts(state)) expect(text).not.toMatch(/seed|startwert/i);
      for (const target of state.targets ?? []) expect(target.id).not.toMatch(/seed/i);
    }
  });
});

test.describe('Wocheneinkauf: Pause von selbst (Touch)', () => {
  test('Seite im Hintergrund: pausiert, Spielzeit steht, „Weiter“ wird angeboten', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    const errors = collectErrors(page);
    await startReaction(page, { seed: 7 });
    await page.waitForFunction(() => (window.__VQUEST__?.play?.minigame?.kind === 'reaction' ? window.__VQUEST__.play.minigame.elapsedMs : 0) > 1_500);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForFunction(() => window.__VQUEST__?.play?.minigame?.phase === 'paused');
    const paused = await reactionState(page);
    await page.waitForTimeout(1_500);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(500);
    await waitForReactionPhase(page, 'paused');
    const after = await reactionState(page);
    expect(after.phase).toBe('paused');
    expect(after.elapsedMs).toBe(paused.elapsedMs);
    await tapTarget(page, 'reaction:resume');
    await waitForReactionPhase(page, 'running');
    expect(errors).toEqual([]);
  });

  test('Fenster verliert den Fokus: pausiert, bis jemand „Weiter“ wählt', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    await startReaction(page, { seed: 7 });
    await page.waitForFunction(() => (window.__VQUEST__?.play?.minigame?.kind === 'reaction' ? window.__VQUEST__.play.minigame.elapsedMs : 0) > 1_000);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await waitForReactionPhase(page, 'paused');
    const paused = await reactionState(page);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.waitForTimeout(1_000);
    expect(await reactionState(page)).toMatchObject({ phase: 'paused', elapsedMs: paused.elapsedMs });
    await tapTarget(page, 'reaction:resume');
    await waitForReactionPhase(page, 'running');
    await page.waitForFunction((t) => (window.__VQUEST__?.play?.minigame?.kind === 'reaction' ? window.__VQUEST__.play.minigame.elapsedMs : 0) > t + 300, paused.elapsedMs);
  });

  test('Kein Pausieren außerhalb der Runde: Fokusverlust in der Einführung ändert nichts', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    await startReaction(page, { seed: 7, start: false });
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.waitForTimeout(800);
    expect(await reactionState(page)).toMatchObject({ phase: 'intro', elapsedMs: 0, items: [] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await tapTarget(page, 'reaction:start');
    await waitForReactionPhase(page, 'running');
  });

  test('Abbruch in der Pause: Zurück-Schaltfläche führt zum Pfad, nichts verbucht', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    await startReaction(page, { seed: earlyWheySeed() });
    await tapNext(page, (item) => item.productId === 'whey');
    await tapTarget(page, 'reaction:pause');
    await waitForReactionPhase(page, 'paused');
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    const state = await hookState(page);
    expect(state.save?.characters.jonas).toBeUndefined();
    expect(state.save?.seenCards).toEqual([]);
    expect(await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)).toBeNull();
  });
});

test.describe('Wocheneinkauf: vollständige Läufe (Touch)', () => {
  test('Durchspielen nach Hook: Liste komplett, 3 Sterne, Gelassenheit +5, Budget passend zum Rest', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(LONG_RUN_MS);
    const errors = collectErrors(page);
    await startReaction(page, { seed: fullListSeed(NEW_LIFE_VALUES) });
    await playReactionBot(page, { maxPrice: 2 });
    await page.waitForFunction(() => window.__VQUEST__?.play?.minigame?.phase === 'over', null, { timeout: ROUND_END_TIMEOUT });
    const end = await hookState(page);
    const game = reactionOf(end);
    expect(game?.endReason).toBe('goal');
    expect(game?.mistakes).toBe(0);
    expect(texts(end)).toContain('Liste komplett!');
    expect(game?.items.every((item) => item.state !== 'shelf' || !end.targets?.some((t) => t.id.includes(item.key)))).toBe(true);

    await waitForPhase(page, 'result', 10_000);
    const result = (await hookState(page)).result;
    expect(result?.stars).toBe(3);
    const rest = game?.moneyLeft ?? 0;
    const expectedRows = [
      ...(rest >= 3 ? [{ key: 'budget', delta: 5, value: 55 }] : []),
      { key: 'serenity', delta: 5, value: 55 },
    ];
    expect(result?.lifeValueRows).toEqual(expectedRows);
    expect((await hookState(page)).play?.phase).toBe('result');

    await continueToPath(page);
    const path = await hookState(page);
    expect(path.totalStars?.count).toBe(3);
    expect(station(path, 'jonas-02').state).toBe('open');
    const saved = JSON.parse((await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)) ?? '{}');
    expect(saved.characters?.jonas?.stars?.['jonas-01']).toBe(3);
    expect(saved.seenCards ?? []).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('Whey-Pulver angetippt: Karte whey-is-milk „Neu im Lexikon“, 2 Sterne, Lexikon enthält die Karte', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(LONG_RUN_MS);
    const errors = collectErrors(page);
    await startReaction(page, { seed: fullListSeed(NEW_LIFE_VALUES, { tapWhey: true }) });
    await playReactionBot(page, { maxPrice: 2, tapWhey: true });
    await page.waitForFunction(() => window.__VQUEST__?.play?.minigame?.phase === 'over', null, { timeout: ROUND_END_TIMEOUT });
    expect(await reactionState(page)).toMatchObject({ endReason: 'goal', mistakes: 1 });
    await waitForPhase(page, 'card', 10_000);
    const card = (await hookState(page)).card;
    expect(card).toMatchObject({ id: 'whey-is-milk', isNew: true, of: 1 });
    expect(texts(await hookState(page))).toContain('Neu im Lexikon');
    await continueAfterCards(page);
    expect((await hookState(page)).result?.stars).toBe(2);
    await continueToPath(page);
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    expect((await hookState(page)).lexicon?.entries).toEqual(['whey-is-milk']);
    expect(errors).toEqual([]);
  });

  test('Wirkung nach einem Versuch: Budget 55 → Lauf mit Budget +5 → „Nochmal“ beginnt mit 26 €', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(LONG_RUN_MS);
    const seed = fullListSeed(AFTER_ATTEMPT);
    await seedSave(page, { jonas: { lifeValues: AFTER_ATTEMPT, stars: {} } }, `./?seed=${seed}`);
    await startReaction(page, { seed, goto: false });
    expect((await reactionState(page)).moneyLeft).toBe(25);
    await playReactionBot(page, { maxPrice: 2 });
    await page.waitForFunction(() => window.__VQUEST__?.play?.minigame?.phase === 'over', null, { timeout: ROUND_END_TIMEOUT });
    expect((await reactionState(page)).moneyLeft).toBeGreaterThanOrEqual(3);
    await waitForPhase(page, 'result', 10_000);
    expect((await hookState(page)).result?.lifeValueRows).toContainEqual({ key: 'budget', delta: 5, value: 60 });
    await tapTarget(page, 'result:again');
    await waitForReactionPhase(page, 'intro');
    const state = await hookState(page);
    expect(state.play?.minigame).toMatchObject({ phase: 'intro', inCart: 0, moneyLeft: 26, seed });
    expect(texts(state).some((text) => text.includes('26 €'))).toBe(true);
  });

  test('Vorschau-Ergebnis aus dem echten Spiel: 5 Produkte, Zeit um, 1 Stern, Budget 50, Gelassenheit 45', async ({ page }, testInfo) => {
    onlyMobile(testInfo.project.name);
    test.setTimeout(LONG_RUN_MS);
    const errors = collectErrors(page);
    await page.goto('./?vorschau&seed=7');
    await waitForScene(page, 'start');
    const storageBefore = await storageSnapshot(page);
    await startReaction(page, { seed: 7, preview: true, goto: false });
    await playReactionBot(page, { maxPrice: 2, maxItems: 5 });
    expect((await reactionState(page)).inCart).toBe(5);
    await page.waitForFunction(() => window.__VQUEST__?.play?.minigame?.phase === 'over', null, { timeout: ROUND_END_TIMEOUT });
    expect(await reactionState(page)).toMatchObject({ endReason: 'time', inCart: 5, mistakes: 0, failedPurchases: 0 });
    await waitForPhase(page, 'result', 10_000);
    const result = (await hookState(page)).result;
    expect(result?.stars).toBe(1);
    expect(result?.lifeValueRows).toEqual([{ key: 'serenity', delta: -5, value: 45 }]);
    await continueToPath(page);
    const path = await hookState(page);
    expect(path.lifeValues?.map((entry) => [entry.key, entry.value])).toEqual([
      ['relationships', 50],
      ['budget', 50],
      ['serenity', 45],
    ]);
    expect(station(path, 'jonas-02').state).toBe('open');
    expect(await storageSnapshot(page)).toEqual(storageBefore);
    expect(errors).toEqual([]);
  });
});

test('Nochmal und Startwert: gleiche Abfolge der Produkte bei seed=7', async ({ page }, testInfo) => {
  onlyMobile(testInfo.project.name);
  await startReaction(page, { seed: 7 });
  await page.waitForFunction(() => (window.__VQUEST__?.play?.minigame?.kind === 'reaction' ? window.__VQUEST__.play.minigame.items.length : 0) >= 3, null, { timeout: 10_000 });
  const first = (await reactionState(page)).items.slice(0, 3).map((item) => [item.productId, item.y]);
  await tapTarget(page, 'back');
  await waitForScene(page, 'path');
  await tapTarget(page, 'station:jonas-01');
  await waitForScene(page, 'play');
  await waitForReactionPhase(page, 'intro');
  await tapTarget(page, 'reaction:start');
  await waitForReactionPhase(page, 'running');
  await page.waitForFunction(() => (window.__VQUEST__?.play?.minigame?.kind === 'reaction' ? window.__VQUEST__.play.minigame.items.length : 0) >= 3, null, { timeout: 10_000 });
  expect((await reactionState(page)).items.slice(0, 3).map((item) => [item.productId, item.y])).toEqual(first);
});
