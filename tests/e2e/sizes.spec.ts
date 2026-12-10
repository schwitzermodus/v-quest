import { expect, test, type Page } from '@playwright/test';
import type { HookRect, VQuestTestState } from '../../src/testHook';
import {
  reactionOf,
  collectErrors,
  continueAfterCards,
  expectLayoutOk,
  expectNoScroll,
  hiddenOf,
  hookState,
  openOverlay,
  openPath,
  playPlaceholder,
  rectsOverlap,
  seedSave,
  startHiddenObject,
  startDialogue,
  startPuzzle,
  startQuiz,
  quizOf,
  answerQuiz,
  waitForQuiz,
  dialogueOf,
  waitForDialogue,
  puzzleOf,
  waitForPuzzle,
  startReaction,
  tapChip,
  tapProduct,
  tapTarget,
  waitForHidden,
  waitForReactionPhase,
  waitForPhase,
  waitForScene,
  waitOverlayClosed,
} from './helpers';
import { allProductsSeed, JONAS_01 } from './reactionSim';

// Sichtbare Fläche von Safari mit Leisten auf einem kleinen iPhone (Faktor ≈ 0,496)
test.use({ viewport: { width: 375, height: 635 } });

const CSS = { minTapCss: 44, minFontCss: 15 } as const;

for (const [name, url] of [
  ['ohne Vorschau', './'],
  ['mit Vorschau', './?vorschau'],
] as const) {
  test(`Touch-Ziele, Schriftgrößen und Texte in ihrer Fläche bei 375 × 635 (${name})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    const errors = collectErrors(page);
    // Je 1 Stern an Station 1 bis 4: ohne Vorschau startet jede Station ihr Spiel (Station 5 das Quiz), mit Vorschau zeigt Station 1 „Bereit?“
    await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1, 'jonas-04': 1 } } }, url);
    const box = await page.locator('canvas').boundingBox();
    expect(box?.height).toBeLessThanOrEqual(636);
    await expectLayoutOk(page, CSS);

    await openPath(page);
    await expectLayoutOk(page, CSS);

    if (url === './') {
      await tapTarget(page, 'station:jonas-05');
      await waitForScene(page, 'play');
      await waitForQuiz(page, { phase: 'intro' });
    } else {
      await openOverlay(page, 'jonas-01');
    }
    await expectLayoutOk(page, CSS);
    expect(errors).toEqual([]);
  });
}

test('Tippen auf den Rand einer Station bei 375 × 635', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
  await page.goto('./');
  await openPath(page);
  await tapTarget(page, 'station:jonas-03');
  await page.waitForFunction(() => window.__VQUEST__?.hint != null);
  const center = (await hookState(page)).hint;
  await page.waitForFunction(() => window.__VQUEST__?.hint === null, null, { timeout: 3_500 });

  await tapTarget(page, 'station:jonas-03', { dx: -70 });
  await page.waitForFunction(() => window.__VQUEST__?.hint != null);
  expect((await hookState(page)).hint).toBe(center);

  // Offene Station: Tipp neben den Kreis startet den Wocheneinkauf wie ein Tipp in die Mitte
  await tapTarget(page, 'station:jonas-01', { dx: 70 });
  await waitForScene(page, 'play');
  await page.waitForFunction(() => window.__VQUEST__?.play?.stationId === 'jonas-01');
});

const ALL_CARDS = ['whey-is-milk', 'vegan-label', 'b12-supplement'];
/** Alle elf Karten des Spiels: Seite 1 voll mit 6 Einträgen, Seite 2 mit fünf. */
const GAME_CARDS = [
  ...ALL_CARDS,
  'gelatine',
  'glazing-agents',
  'carmine',
  'lactose',
  'egg-substitutes',
  'butter-substitutes',
  'milk-substitutes',
  'plant-protein',
];
const CARD_MAX_HEIGHT = 940;
const STATIONS = ['jonas-01', 'jonas-02', 'jonas-03', 'jonas-04', 'jonas-05'];

function rect(state: VQuestTestState, id: string): HookRect {
  const found = state.containers?.[id];
  if (found === undefined) throw new Error(`Fläche ${id} fehlt`);
  return found;
}

/** Sterne unter dem Kreis einer Station (Mitte x des Kreises, 88 darunter, 3 × 42 + 32 breit). */
function starsRect(circle: HookRect): HookRect {
  return { x: circle.x + circle.width / 2 - 58, y: circle.y + circle.height / 2 + 72, width: 116, height: 32 };
}

/**
 * Pfad mit Lexikon-Zeile: Texte aller Stationen (Titel, Nummer), Kreise, Sterne, Lexikon-Zeile und
 * der pulsierende Ring überschneiden sich nicht, alles liegt im Spielfeld.
 */
async function expectPathGeometryOk(page: Page): Promise<void> {
  const state = await hookState(page);
  const row = rect(state, 'lexicon:row');
  const field: HookRect = { x: 0, y: 0, width: 720, height: 1280 };
  type Item = { name: string; rect: HookRect; owner: string };
  const items: Item[] = [{ name: 'lexicon:row', rect: row, owner: 'lexicon' }];
  for (const station of state.stations ?? []) {
    const circle = rect(state, `circle:${station.id}`);
    items.push({ name: `circle:${station.id}`, rect: circle, owner: station.id });
    if (station.stars !== null) items.push({ name: `stars:${station.id}`, rect: starsRect(circle), owner: station.id });
    if (station.next) items.push({ name: `ring:${station.id}`, rect: rect(state, `ring:${station.id}`), owner: station.id });
  }
  for (const info of state.textInfo ?? []) {
    if (!info.container.startsWith('station:')) continue;
    items.push({ name: `Text „${info.text}“`, rect: info.bounds, owner: info.container.slice('station:'.length) });
  }
  for (const item of items) {
    const { x, y, width, height } = item.rect;
    expect(x >= field.x && y >= field.y && x + width <= field.width && y + height <= field.height, `${item.name} im Spielfeld`).toBe(true);
  }
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      if (a === undefined || b === undefined) continue;
      // Teile derselben Station (Kreis, Nummer, Titel, Sterne, Ring) gehören zusammen
      if (a.owner === b.owner && a.owner !== 'lexicon') continue;
      expect(rectsOverlap(a.rect, b.rect), `${a.name} und ${b.name} überlappen`).toBe(false);
    }
  }
  // Der Abstand des Rings zur Lexikon-Zeile beträgt mindestens 24 Spielpixel
  for (const station of state.stations ?? []) {
    if (!station.next) continue;
    const ring = rect(state, `ring:${station.id}`);
    expect(ring.y - (row.y + row.height), 'Abstand Ring zur Lexikon-Zeile').toBeGreaterThanOrEqual(24);
  }
}

for (const [name, url] of [
  ['ohne Vorschau', './'],
  ['mit Vorschau', './?vorschau'],
] as const) {
  test(`Pfad mit Lexikon-Zeile bei 375 × 635 (${name})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    test.setTimeout(90_000);
    const errors = collectErrors(page);
    await page.goto(url);
    await waitForScene(page, 'start');
    await openPath(page);
    await expectLayoutOk(page, CSS);
    await expectPathGeometryOk(page);

    // Weiter oben im Pfad: Station 5 offen (mehr Sterne), die nächste Station wechselt
    if (url.includes('vorschau')) {
      for (const id of STATIONS.slice(0, 4)) {
        await openOverlay(page, id);
        await tapTarget(page, 'preview:1');
        await waitOverlayClosed(page);
        await expectPathGeometryOk(page);
      }
      await expectLayoutOk(page, CSS);
    } else {
      await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1, 'jonas-02': 2, 'jonas-03': 3, 'jonas-04': 0 } } });
      await openPath(page);
      await expectPathGeometryOk(page);
      await expectLayoutOk(page, CSS);
    }
    expect(errors).toEqual([]);
  });
}

test('Overlay mit „Rahmen ausprobieren“: höchstens 1100 hoch, oben mindestens 80 freier Hintergrund (Vorschau, jede offene Station)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
  test.setTimeout(120_000);
  const errors = collectErrors(page);
  await page.goto('./?vorschau');
  await waitForScene(page, 'start');
  await openPath(page);
  for (const id of STATIONS) {
    await openOverlay(page, id);
    const state = await hookState(page);
    const card = rect(state, 'overlay');
    expect(card.height, `Karte von ${id}`).toBeLessThanOrEqual(1100);
    expect(card.y, `freier Hintergrund über ${id}`).toBeGreaterThanOrEqual(48 + 80);
    expect(state.targets?.some((target) => target.id === 'placeholder:try')).toBe(true);
    await expectLayoutOk(page, CSS);
    await tapTarget(page, 'preview:1');
    await waitOverlayClosed(page);
  }
  expect(errors).toEqual([]);
});

{
  test('Platzhalter, jede Wissenskarte und Ergebnis bei 375 × 635 (Vorschau)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await page.goto('./?vorschau');
    await waitForScene(page, 'start');
    await openPath(page);

    await openOverlay(page, 'jonas-01');
    await tapTarget(page, 'placeholder:try');
    await waitForScene(page, 'play');
    await waitForPhase(page, 'playing');
    await expectLayoutOk(page, CSS);
    const area = rect(await hookState(page), 'placeholder');
    expect(area.y).toBeGreaterThanOrEqual(48);
    await tapTarget(page, 'placeholder:option:0');
    await page.waitForFunction(() => window.__VQUEST__?.play?.phase === 'card');
    await waitForPhase(page, 'card');

    // Jede Karte des Spiels (Neu im Lexikon, mit Fortschritt)
    const total = (await hookState(page)).card?.of ?? 0;
    expect(total).toBe(ALL_CARDS.length);
    for (let index = 1; index <= total; index++) {
      await expectLayoutOk(page, CSS);
      const state = await hookState(page);
      const card = rect(state, 'card');
      expect(card.height, `Kartenhöhe ${state.card?.id}`).toBeLessThanOrEqual(CARD_MAX_HEIGHT);
      expect(card.y + card.height).toBeLessThanOrEqual(1280);
      const infos = (state.textInfo ?? []).filter((info) => info.container === 'card');
      const topic = infos.find((info) => info.text.startsWith('Produktwissen') || info.text.startsWith('Ernährung'));
      const flag = infos.find((info) => info.text === 'Neu im Lexikon');
      expect(topic && flag && flag.bounds.y >= topic.bounds.y + topic.bounds.height, 'Thema und Neu-Anzeige in getrennten Zeilen').toBe(true);
      if (index === total) break;
      await tapTarget(page, 'card:next');
      await page.waitForFunction((next) => window.__VQUEST__?.card?.index === next, index + 1);
      await waitForPhase(page, 'card');
    }
    await continueAfterCards(page);
    await expectLayoutOk(page, CSS);
    expect(errors).toEqual([]);
  });
}

test('Ergebnis mit Freischaltung und zwei Lebenswert-Zeilen, auch bei 0 Sternen (langer Titel), bei 375 × 635', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
  test.setTimeout(120_000);
  const errors = collectErrors(page);
  await page.goto('./?vorschau');
  await waitForScene(page, 'start');
  await openPath(page);

  await playPlaceholder(page, 0);
  await continueAfterCards(page);
  await expectLayoutOk(page, CSS);
  expect((await hookState(page)).result?.stars).toBe(0);
  await tapTarget(page, 'result:again');
  await waitForPhase(page, 'playing');
  await tapTarget(page, 'placeholder:option:2');
  await waitForPhase(page, 'card');
  await continueAfterCards(page);
  const state = await hookState(page);
  expect(state.result?.unlockedStationId).toBe('jonas-02');
  expect(state.result?.lifeValueRows).toHaveLength(2);
  await expectLayoutOk(page, CSS);
  expect(errors).toEqual([]);
});

for (const [name, url] of [
  ['ohne Vorschau', './'],
  ['mit Vorschau', './?vorschau'],
] as const) {
  test(`Lexikon leer, gefüllt und Karte im Lexikon bei 375 × 635 (${name})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await page.goto(url);
    await waitForScene(page, 'start');
    await openPath(page);
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    await expectLayoutOk(page, CSS);
    expect((await hookState(page)).lexicon?.total).toBe(0);

    if (url.includes('vorschau')) {
      await tapTarget(page, 'back');
      await waitForScene(page, 'path');
      await playPlaceholder(page, 0);
      await continueAfterCards(page);
      await tapTarget(page, 'result:continue');
      await waitForScene(page, 'path');
    } else {
      await seedSave(page, {}, './', GAME_CARDS);
      await openPath(page);
    }
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    await expectLayoutOk(page, CSS);

    async function checkCards(ids: readonly string[]): Promise<void> {
      for (const id of ids) {
        await tapTarget(page, `lexicon:entry:${id}`);
        await page.waitForFunction((cardId) => window.__VQUEST__?.card?.id === cardId, id);
        await page.waitForFunction(() => window.__VQUEST__?.targets?.some((t) => t.id === 'card:close') === true);
        await expectLayoutOk(page, CSS);
        const card = rect(await hookState(page), 'card');
        expect(card.height, `Kartenhöhe ${id}`).toBeLessThanOrEqual(CARD_MAX_HEIGHT);
        await tapTarget(page, 'card:close');
        await page.waitForFunction(() => window.__VQUEST__?.card == null && window.__VQUEST__?.nav?.view === 'lexicon');
      }
    }

    if (url.includes('vorschau')) {
      expect((await hookState(page)).lexicon?.entries).toEqual(ALL_CARDS);
      await checkCards(ALL_CARDS);
    } else {
      // Alle elf Karten: Seite 1 voll, Seite 2 mit fünf Karten, Blättern bedienbar
      expect((await hookState(page)).lexicon).toMatchObject({ total: 11, page: 1, pages: 2, entries: GAME_CARDS.slice(0, 6) });
      await checkCards(GAME_CARDS.slice(0, 6));
      await tapTarget(page, 'lexicon:next');
      await page.waitForFunction(() => window.__VQUEST__?.lexicon?.page === 2);
      await expectLayoutOk(page, CSS);
      expect((await hookState(page)).lexicon?.entries).toEqual(GAME_CARDS.slice(6));
      expect(GAME_CARDS.slice(6)).toHaveLength(5);
      await checkCards(GAME_CARDS.slice(6));
      await tapTarget(page, 'lexicon:prev');
      await page.waitForFunction(() => window.__VQUEST__?.lexicon?.page === 1);
    }
    expect(errors).toEqual([]);
  });
}

// ---------------------------------------------------------------------------------------------
// Wocheneinkauf bei 375 × 635

const PRODUCTS = JONAS_01.reaction?.products ?? [];
const PRICE_TEXT = /^\d+ €$/;

/** Prüft einen Schnappschuss der laufenden Runde; liefert die IDs der dabei ganz sichtbar gemessenen Produkte. */
function checkProductTexts(state: VQuestTestState): string[] {
  const game = reactionOf(state);
  if (game === undefined) throw new Error('Kein Reaktionsspiel im Hook');
  const measured: string[] = [];
  for (const item of game.items) {
    const container = `product:${item.key}`;
    const texts = (state.textInfo ?? []).filter((info) => info.container === container);
    const fullyVisible = item.x >= 0 && item.x + item.width <= 720;
    if (!fullyVisible) {
      // Teilweise sichtbares Kärtchen: keine Texte
      expect(texts, `Texte von ${item.productId} am Rand`).toEqual([]);
      continue;
    }
    if (texts.length === 0) continue;
    const card = state.containers?.[container];
    expect(card, `Fläche ${container}`).toBeDefined();
    const price = texts.find((info) => PRICE_TEXT.test(info.text));
    const name = texts.find((info) => !PRICE_TEXT.test(info.text));
    if (price === undefined || name === undefined) throw new Error(`Preis oder Name von ${item.productId} fehlt`);
    // Höchstens zwei Zeilen: Höhe des Namens höchstens zwei Zeilenhöhen (eine Zeile = Höhe des Preises)
    expect(Math.round(name.bounds.height / price.bounds.height), `Zeilen von „${name.text}“`).toBeLessThanOrEqual(2);
    // Fester Umbruch nur nach einem Bindestrich; sonst bricht der Name nur an Leerzeichen (ohne useAdvancedWrap)
    for (const line of name.text.split('\n').slice(0, -1)) expect(line.endsWith('-'), `Umbruch in „${name.text}“`).toBe(true);
    measured.push(item.productId);
  }
  return measured;
}

for (const [name, url, preview] of [
  ['ohne Vorschau', './', false],
  ['mit Vorschau', './?vorschau', true],
] as const) {
  test(`Wocheneinkauf: Einführung, jedes Produkt, Hinweise, Pause und Banner bei 375 × 635 (${name})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    test.setTimeout(180_000);
    const errors = collectErrors(page);
    const seed = allProductsSeed();
    await page.goto(url === './' ? `./?seed=${seed}` : `./?vorschau&seed=${seed}`);
    await waitForScene(page, 'start');
    await startReaction(page, { seed, preview, goto: false, start: false });
    await expectLayoutOk(page, CSS);

    await tapTarget(page, 'reaction:start');
    await waitForReactionPhase(page, 'running');

    // Pause zuerst prüfen: Danach bleibt die ganze Rundenzeit für die Messungen, auch unter Last
    // In der Pause melden nur Tafel und Kopfleiste Texte
    await tapTarget(page, 'reaction:pause');
    await waitForReactionPhase(page, 'paused');
    await expectLayoutOk(page, CSS);
    const paused = await hookState(page);
    const reported = new Set((paused.textInfo ?? []).map((info) => info.container).filter((id) => id.startsWith('reaction:') || id.startsWith('product:')));
    expect([...reported].sort()).toEqual(['reaction:bar', 'reaction:pause']);
    await tapTarget(page, 'reaction:resume');
    await waitForReactionPhase(page, 'running');

    const seen = new Set<string>();
    const hints = { notVegan: false, noMoney: false };
    const tried = new Set<string>();
    while (seen.size < PRODUCTS.length || !hints.notVegan || !hints.noMoney) {
      const state = await hookState(page);
      const game = reactionOf(state);
      if (game?.phase !== 'running') throw new Error(`Runde endete vor allen Messungen (gesehen: ${[...seen].join(', ')})`);
      const before = seen.size + Number(hints.notVegan) + Number(hints.noMoney);
      for (const id of checkProductTexts(state)) seen.add(id);
      const hint = (state.textInfo ?? []).find((info) => info.container === 'reaction:hint')?.text ?? '';
      if (hint.startsWith('Huch')) hints.notVegan = true;
      if (hint === 'Dafür reicht das Geld nicht mehr.') hints.noMoney = true;
      // Die volle Layoutprüfung ist teuer: nur, wenn dieser Schnappschuss etwas Neues zeigt, und genau an ihm
      if (seen.size + Number(hints.notVegan) + Number(hints.noMoney) > before) await expectLayoutOk(page, { ...CSS, state });

      // Hinweise auslösen: einmal nicht vegan; Geld bis unter 4 € ausgeben (nie auf 0), dann zu teuer
      const visible = game.items.filter((item) => item.state === 'shelf' && item.x >= 20 && item.x + item.width <= 650 && !tried.has(item.key));
      const info = (id: string) => PRODUCTS.find((entry) => entry.id === id);
      const target =
        (!hints.notVegan ? visible.find((item) => info(item.productId)?.vegan === false) : undefined) ??
        (!hints.noMoney ? visible.find((item) => info(item.productId)?.vegan === true && (info(item.productId)?.price ?? 0) > game.moneyLeft) : undefined) ??
        (!hints.noMoney
          ? visible.find((item) => {
              const product = info(item.productId);
              return product?.vegan === true && product.price >= 2 && game.moneyLeft - product.price >= 1 && game.inCart < 10;
            })
          : undefined);
      if (target !== undefined) {
        tried.add(target.key);
        await tapProduct(page, target.key);
      } else {
        await page.waitForTimeout(120);
      }
    }


    // Abschluss-Banner bei stehender Runde (Zeit läuft ab)
    await waitForReactionPhase(page, 'over', 90_000);
    // Das Banner steht nur 1 s und die Meldung ist gedrosselt: den Schnappschuss mit Banner in einem
    // Schritt lesen und genau diesen prüfen, sonst ist das Banner unter Last schon wieder weg
    const handle = await page.waitForFunction(
      () => {
        const hook = window.__VQUEST__;
        return hook?.textInfo?.some((info) => info.container === 'reaction:banner') === true ? JSON.stringify(hook) : false;
      },
      null,
      { timeout: 5_000, polling: 50 },
    );
    const over = JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
    await expectLayoutOk(page, { ...CSS, state: over });
    expect((over.textInfo ?? []).some((info) => info.container.startsWith('product:'))).toBe(false);
    expect(errors).toEqual([]);
  });
}

// ---------------------------------------------------------------------------------------------
// Das Kleingedruckte bei 375 × 635

/** Wackeldauer nach einem Fehlgriff (wie `WOBBLE_MS` in `src/minigames/hiddenObject/labelView.ts`). */
const WOBBLE_MS = 240;
const CHIP_COLUMN_GAP = 20;

/** Zeilen eines Textes über seine Höhe, gemessen an einer einzeiligen Referenz derselben Szene. */
function lineCount(info: { bounds: HookRect; fontSize: number }, reference: { bounds: HookRect; fontSize: number }): number {
  return Math.round(info.bounds.height / ((reference.bounds.height * info.fontSize) / reference.fontSize));
}

/** Prüft Etikett und Felder eines Schnappschusses: Zeilen, Umbrüche, Spaltenlücke, dann das ganze Layout. */
async function checkLabel(page: Page, state: VQuestTestState): Promise<void> {
  const game = hiddenOf(state);
  if (game === undefined) throw new Error('Kein Kleingedrucktes im Hook');
  const infos = state.textInfo ?? [];
  const label = infos.filter((info) => info.container === 'hidden:label');
  const reference = label.find((info) => info.text === 'Zutaten:');
  const title = label.find((info) => info.text !== 'Zutaten:');
  if (reference === undefined || title === undefined) throw new Error('Produktname oder „Zutaten:“ fehlt');
  expect(lineCount(title, reference), `Zeilen von „${title.text}“`).toBeLessThanOrEqual(2);
  for (const chip of game.chips) {
    const texts = infos.filter((info) => info.container === `hidden:chip:${chip.index}`);
    expect(texts, `Name im Feld ${chip.ingredientId}`).toHaveLength(1);
    const name = texts[0];
    if (name === undefined) continue;
    expect(lineCount(name, reference), `Zeilen von „${name.text}“`).toBeLessThanOrEqual(2);
    // Fester Umbruch nur nach einem Bindestrich; sonst bricht der Name nur an Leerzeichen (ohne useAdvancedWrap)
    for (const line of name.text.split('\n').slice(0, -1)) expect(line.endsWith('-'), `Umbruch in „${name.text}“`).toBe(true);
  }
  for (const left of game.chips) {
    const right = game.chips.find((other) => other.y === left.y && other.x > left.x);
    if (right !== undefined) expect(right.x - (left.x + left.width), 'Spaltenlücke der Felder').toBeGreaterThanOrEqual(CHIP_COLUMN_GAP);
  }
  await expectLayoutOk(page, { ...CSS, state });
}

for (const [name, preview] of [
  ['ohne Vorschau', false],
  ['mit Vorschau', true],
] as const) {
  test(`Kleingedrucktes: Einführung, jede Liste, Hinweise, Aufdecken, Pause und Banner bei 375 × 635 (${name})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    // Ohne Vorschau Gelassenheit 100 (90 s); die Vorschau startet immer mit 50 (75 s)
    await startHiddenObject(page, { seed: 7, preview, lifeValues: { relationships: 50, budget: 50, serenity: 100 } });
    await expectLayoutOk(page, CSS);
    await expectNoScroll(page);
    await tapTarget(page, 'hidden:start');

    // Pause zuerst: In der Pause melden nur Tafel und Kopfleiste Texte
    await waitForHidden(page, { phase: 'running', listIndex: 0 });
    await tapTarget(page, 'hidden:pause');
    const paused = await waitForHidden(page, { phase: 'paused' });
    await expectLayoutOk(page, { ...CSS, state: paused });
    const reported = new Set((paused.textInfo ?? []).map((info) => info.container).filter((id) => id.startsWith('hidden:')));
    expect([...reported].sort()).toEqual(['hidden:bar', 'hidden:pause']);
    await tapTarget(page, 'hidden:resume');

    let reveals = 0;
    for (let index = 0; index < 6; index++) {
      const open = await waitForHidden(page, { phase: 'running', listIndex: index, hint: null });
      await checkLabel(page, open);
      const game = hiddenOf(open);
      const animals = game?.chips.filter((chip) => chip.animal) ?? [];
      const plant = game?.chips.find((chip) => !chip.animal);
      const [first] = animals;
      if (plant === undefined) throw new Error(`Liste ${index + 1} ohne pflanzliche Zutat`);
      // Die Kokos-Curry-Liste hat keine tierische Zutat: dort nur der Fehlgriff
      if (first !== undefined) await tapChip(page, first.index);
      const tappedAt = await page.evaluate(() => performance.now());
      await tapChip(page, plant.index);
      const wrong = await waitForHidden(page, { listIndex: index, hint: 'notAnimal', publishedAfter: tappedAt + WOBBLE_MS });
      await checkLabel(page, wrong);
      await expectNoScroll(page);

      await tapTarget(page, 'hidden:next');
      if (animals.length > 1) {
        // Übrige tierische Zutat bleibt liegen: Aufdecken mit Hinweis
        const reveal = await waitForHidden(page, { phase: 'reveal', listIndex: index, hint: 'missed' });
        await checkLabel(page, reveal);
        reveals += 1;
      }
    }
    expect(reveals, 'mindestens ein Aufdecken').toBeGreaterThan(0);

    // Abschluss-Banner: Schnappschuss mit Banner in einem Schritt lesen und genau diesen prüfen
    const handle = await page.waitForFunction(
      () => {
        const hook = window.__VQUEST__;
        return hook?.textInfo?.some((info) => info.container === 'hidden:banner') === true ? JSON.stringify(hook) : false;
      },
      null,
      { timeout: 10_000, polling: 50 },
    );
    const over = JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
    await expectLayoutOk(page, { ...CSS, state: over });
    expect(errors).toEqual([]);
  });
}

// ---------------------------------------------------------------------------------------------
// Kuchen ohne Ei bei 375 × 635
// ---------------------------------------------------------------------------------------------

/** Wartezeit nach einem Tipp, bis Hüpfen und Wackeln vorbei sind und das Spiel den ruhenden Stand meldet. */
const PUZZLE_SETTLE_MS = 300;

/** Layout eines Schritts im Schnappschuss: Felder 2 × 2 mit Lücken ≥ 20, Texte in ihrer Fläche. */
async function checkPuzzleStep(page: Page, state: VQuestTestState): Promise<void> {
  const tiles = puzzleOf(state)?.tiles ?? [];
  expect(tiles).toHaveLength(4);
  for (const a of tiles) {
    for (const b of tiles) {
      if (a.index >= b.index) continue;
      const gapX = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
      const gapY = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
      expect(Math.max(gapX, gapY), `Lücke Feld ${a.index}/${b.index}`).toBeGreaterThanOrEqual(20);
    }
  }
  const tileTexts = (state.textInfo ?? []).filter((info) => info.container.startsWith('puzzle:tile:'));
  for (const info of tileTexts) expect(info.text.split('\n').length, info.text).toBeLessThanOrEqual(2);
  await expectLayoutOk(page, { ...CSS, state });
  await expectNoScroll(page);
}

/** Tippt die Zutat an und liefert den ruhenden Stand mit dem erwarteten Hinweis. */
async function tapPuzzleSettled(page: Page, optionId: string, wait: Parameters<typeof waitForPuzzle>[1]): Promise<VQuestTestState> {
  const tile = puzzleOf(await hookState(page))?.tiles.find((entry) => entry.optionId === optionId);
  if (tile === undefined) throw new Error(`Zutat ${optionId} fehlt`);
  const tappedAt = await page.evaluate(() => performance.now());
  await tapTarget(page, `puzzle:tile:${tile.index}`);
  return waitForPuzzle(page, { ...wait, publishedAfter: tappedAt + PUZZLE_SETTLE_MS - 20 });
}

for (const [name, preview] of [
  ['ohne Vorschau', false],
  ['mit Vorschau', true],
] as const) {
  test(`Kuchen ohne Ei: Einführung, jeder Schritt mit grauem Feld und Hinweisen, Banner bei 375 × 635 (${name})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await startPuzzle(page, { seed: 7, preview });
    await expectLayoutOk(page, CSS);
    await expectNoScroll(page);
    await tapTarget(page, 'puzzle:start');

    let tooExpensiveSeen = false;
    for (let step = 0; step < 3; step++) {
      const open = await waitForPuzzle(page, { phase: 'picking', stepIndex: step });
      await checkPuzzleStep(page, open);
      const game = puzzleOf(open);
      const wrong = game?.tiles.find((tile) => !tile.fit);
      if (wrong === undefined) throw new Error(`Schritt ${step + 1} ohne nicht passende Zutat`);
      const afterWrong = await tapPuzzleSettled(page, wrong.optionId, { stepIndex: step, hint: 'notFit' });
      expect(puzzleOf(afterWrong)?.tiles.find((tile) => tile.optionId === wrong.optionId)?.state).toBe('wrong');
      await checkPuzzleStep(page, afterWrong);

      const tooExpensive = game?.tiles.find((tile) => tile.fit && !tile.affordable);
      if (tooExpensive !== undefined) {
        const hinted = await tapPuzzleSettled(page, tooExpensive.optionId, { stepIndex: step, hint: 'tooExpensive' });
        await checkPuzzleStep(page, hinted);
        tooExpensiveSeen = true;
      }
      // Teuerste bezahlbare Zutat, damit im letzten Schritt „Zu teuer“ vorkommt
      const pick = [...(game?.tiles ?? [])].filter((tile) => tile.fit && tile.affordable).sort((a, b) => b.price - a.price)[0];
      if (pick === undefined) throw new Error(`Schritt ${step + 1} ohne bezahlbare Zutat`);
      if (step < 2) {
        await tapPuzzleSettled(page, pick.optionId, { stepIndex: step + 1, hint: 'fit' });
      } else {
        await tapTarget(page, `puzzle:tile:${pick.index}`);
      }
    }
    expect(tooExpensiveSeen, 'mindestens einmal „Zu teuer“').toBe(true);

    // Abschluss-Banner: Schnappschuss mit Banner in einem Schritt lesen und genau diesen prüfen
    const handle = await page.waitForFunction(
      () => {
        const hook = window.__VQUEST__;
        return hook?.textInfo?.some((info) => info.container === 'puzzle:banner') === true ? JSON.stringify(hook) : false;
      },
      null,
      { timeout: 10_000, polling: 50 },
    );
    const done = JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
    expect(puzzleOf(done)?.tiles).toEqual([]);
    await expectLayoutOk(page, { ...CSS, state: done });
    await expectNoScroll(page);
    expect(errors).toEqual([]);
  });
}

// ---------------------------------------------------------------------------------------------
// Sonntagsessen bei Mias Eltern bei 375 × 635
// ---------------------------------------------------------------------------------------------

/** Layout einer Runde im Schnappschuss: drei Felder untereinander mit Lücken ≥ 20, Antworten höchstens drei Zeilen. */
async function checkDialogueRound(page: Page, state: VQuestTestState): Promise<void> {
  const game = dialogueOf(state);
  if (game?.phase !== 'paused') {
    const fields = game?.answers ?? [];
    expect(fields).toHaveLength(3);
    for (let i = 1; i < fields.length; i++) {
      const above = fields[i - 1];
      const below = fields[i];
      if (above && below) expect(below.y - (above.y + above.height), 'Lücke der Felder').toBeGreaterThanOrEqual(20);
    }
  }
  const answerTexts = (state.textInfo ?? []).filter((info) => info.container.startsWith('dialogue:answer:'));
  // höchstens drei Zeilen zu je etwa 40 Spielpixeln
  for (const info of answerTexts) expect(info.bounds.height, info.text).toBeLessThanOrEqual(3 * 48);
  await expectLayoutOk(page, { ...CSS, state });
  await expectNoScroll(page);
}

for (const [name, preview] of [
  ['ohne Vorschau', false],
  ['mit Vorschau', true],
] as const) {
  test(`Sonntagsessen: Einführung, jede Runde offen und mit Reaktion, Stille, Pause, Banner bei 375 × 635 (${name})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    test.setTimeout(150_000);
    const errors = collectErrors(page);
    await startDialogue(page, { seed: 7, preview, lifeValues: { relationships: 50, budget: 50, serenity: 0 } });
    await expectLayoutOk(page, CSS);
    await expectNoScroll(page);
    await tapTarget(page, 'dialogue:start');

    // Runde 1: offen, Pause, dann Stille nach abgelaufener Bedenkzeit
    await checkDialogueRound(page, await waitForDialogue(page, { phase: 'asking', roundNumber: 1 }));
    await tapTarget(page, 'dialogue:pause');
    await checkDialogueRound(page, await waitForDialogue(page, { phase: 'paused' }));
    await tapTarget(page, 'dialogue:resume');
    await checkDialogueRound(page, await waitForDialogue(page, { phase: 'reacting', roundNumber: 1, reaction: 'silence' }, 60_000));
    await tapTarget(page, 'dialogue:next');

    // Runden 2 bis 5 offen und mit Reaktion auf jede Art von Antwort
    const choices = [-15, 0, 20, -15];
    for (let round = 2; round <= 5; round++) {
      const open = await waitForDialogue(page, { phase: 'asking', roundNumber: round });
      await checkDialogueRound(page, open);
      const field = dialogueOf(open)?.answers.find((entry) => entry.moodChange === choices[round - 2]);
      if (field === undefined) throw new Error(`Runde ${round} ohne passende Antwort`);
      await tapTarget(page, `dialogue:answer:${field.index}`);
      await checkDialogueRound(page, await waitForDialogue(page, { phase: 'reacting', roundNumber: round, reaction: 'answer' }));
      await tapTarget(page, 'dialogue:next');
    }

    // Abschluss-Banner: Schnappschuss mit Banner in einem Schritt lesen und genau diesen prüfen
    const handle = await page.waitForFunction(
      () => {
        const hook = window.__VQUEST__;
        return hook?.textInfo?.some((info) => info.container === 'dialogue:banner') === true ? JSON.stringify(hook) : false;
      },
      null,
      { timeout: 10_000, polling: 50 },
    );
    const done = JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
    expect(dialogueOf(done)?.answers).toEqual([]);
    await expectLayoutOk(page, { ...CSS, state: done });
    await expectNoScroll(page);
    expect(errors).toEqual([]);
  });
}

/** Quiz-Station: Felder ≥ 100, im Spielfeld, Felder überlappen nicht; Layout-Prüfung mit genau diesem Schnappschuss. */
async function checkQuizView(page: Page, state: VQuestTestState): Promise<void> {
  const game = quizOf(state);
  if (game === undefined) throw new Error('Keine Quiz-Station im Hook');
  const area: HookRect = { x: 0, y: 0, width: 720, height: 1280 };
  const fields = game.fields;
  for (const field of fields) {
    expect(Math.min(field.width, field.height), field.id).toBeGreaterThanOrEqual(100);
    expect(field.x >= area.x && field.y >= area.y && field.x + field.width <= area.width && field.y + field.height <= area.height, field.id).toBe(true);
  }
  for (let i = 0; i < fields.length; i++) {
    for (let j = i + 1; j < fields.length; j++) {
      const a = fields[i];
      const b = fields[j];
      if (a && b) expect(rectsOverlap(a, b), `${a.id} / ${b.id}`).toBe(false);
    }
  }
  // Fragetext höchstens vier Zeilen zu je etwa 44 Spielpixeln
  for (const info of (state.textInfo ?? []).filter((entry) => entry.container === 'quiz:card')) {
    expect(info.bounds.height, info.text).toBeLessThanOrEqual(4 * 50);
  }
  // Zurück-Knopf und (beim Zuordnen) „Prüfen“ gleichzeitig antippbar
  const ids = (state.targets ?? []).map((target) => target.id);
  expect(ids).toContain('back');
  await expectLayoutOk(page, { ...CSS, state });
  await expectNoScroll(page);
}

for (const [name, preview] of [
  ['ohne Vorschau', false],
  ['mit Vorschau', true],
] as const) {
  test(`Quiz-Station: Einführung, jedes Format offen und mit Rückmeldung, Zuordnen vollständig, Pause, Banner bei 375 × 635 (${name})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    test.setTimeout(150_000);
    const errors = collectErrors(page);
    await startQuiz(page, { seed: 7, preview });
    await expectLayoutOk(page, CSS);
    await expectNoScroll(page);
    await tapTarget(page, 'quiz:start');

    for (let number = 1; number <= 5; number++) {
      const open = await waitForQuiz(page, { phase: 'asking', questionNumber: number });
      await checkQuizView(page, open);
      if (number === 1) {
        await tapTarget(page, 'quiz:pause');
        const paused = await waitForQuiz(page, { paused: true });
        await expectLayoutOk(page, { ...CSS, state: paused });
        await tapTarget(page, 'quiz:resume');
        await waitForQuiz(page, { phase: 'asking', questionNumber: 1, paused: false });
      }
      const game = quizOf(open);
      if (game?.format === 'matching') {
        // Zuordnen vollständig (alle Paare gesetzt, „Prüfen“ antippbar), Schnappschuss vor dem Prüfen
        const pairs = game.fields.filter((field) => field.id.startsWith('quiz:left:')).length;
        for (let index = 0; index < pairs; index++) {
          await tapTarget(page, `quiz:left:${index}`);
          await tapTarget(page, `quiz:right:${index}`);
          await waitForQuiz(page, { phase: 'asking', questionNumber: number, pairs: index + 1 });
        }
        const full = await waitForQuiz(page, { phase: 'asking', questionNumber: number, pairs });
        expect(quizOf(full)?.canCheck).toBe(true);
        expect((full.targets ?? []).map((target) => target.id)).toContain('quiz:check');
        await checkQuizView(page, full);
        await tapTarget(page, 'quiz:check');
        await checkQuizView(page, await waitForQuiz(page, { phase: 'feedback', questionNumber: number }));
      } else {
        // Falsch beantworten: längere Rückmeldung mit der richtigen Lösung
        await checkQuizView(page, await answerQuiz(page, false));
      }
      await tapTarget(page, 'quiz:next');
    }

    // Abschluss-Banner: Schnappschuss mit Banner in einem Schritt lesen und genau diesen prüfen
    const handle = await page.waitForFunction(
      () => {
        const hook = window.__VQUEST__;
        return hook?.textInfo?.some((info) => info.container === 'quiz:banner') === true ? JSON.stringify(hook) : false;
      },
      null,
      { timeout: 10_000, polling: 50 },
    );
    const done = JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
    expect(quizOf(done)?.fields).toEqual([]);
    await expectLayoutOk(page, { ...CSS, state: done });
    await expectNoScroll(page);
    expect(errors).toEqual([]);
  });
}
