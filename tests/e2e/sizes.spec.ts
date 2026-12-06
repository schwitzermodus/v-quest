import { expect, test, type Page } from '@playwright/test';
import type { HookRect, VQuestTestState } from '../../src/testHook';
import {
  collectErrors,
  continueAfterCards,
  expectLayoutOk,
  hookState,
  openOverlay,
  openPath,
  playPlaceholder,
  rectsOverlap,
  seedSave,
  tapTarget,
  waitForPhase,
  waitForScene,
  waitOverlayClosed,
} from './helpers';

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
    await page.goto(url);
    await waitForScene(page, 'start');
    const box = await page.locator('canvas').boundingBox();
    expect(box?.height).toBeLessThanOrEqual(636);
    await expectLayoutOk(page, CSS);

    await openPath(page);
    await expectLayoutOk(page, CSS);

    await openOverlay(page, 'jonas-01');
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

  // Offene Station: Tipp neben den Kreis öffnet das Overlay wie ein Tipp in die Mitte
  await tapTarget(page, 'station:jonas-01', { dx: 70 });
  await page.waitForFunction(() => window.__VQUEST__?.overlay?.stationId === 'jonas-01');
});

const ALL_CARDS = ['whey-is-milk', 'vegan-label', 'b12-supplement'];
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
      await seedSave(page, {}, './', ALL_CARDS);
      await openPath(page);
    }
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    await expectLayoutOk(page, CSS);
    expect((await hookState(page)).lexicon?.entries).toEqual(ALL_CARDS);

    for (const id of ALL_CARDS) {
      await tapTarget(page, `lexicon:entry:${id}`);
      await page.waitForFunction((cardId) => window.__VQUEST__?.card?.id === cardId, id);
      await page.waitForFunction(() => window.__VQUEST__?.targets?.some((t) => t.id === 'card:close') === true);
      await expectLayoutOk(page, CSS);
      const card = rect(await hookState(page), 'card');
      expect(card.height, `Kartenhöhe ${id}`).toBeLessThanOrEqual(CARD_MAX_HEIGHT);
      await tapTarget(page, 'card:close');
      await page.waitForFunction(() => window.__VQUEST__?.card == null && window.__VQUEST__?.nav?.view === 'lexicon');
    }
    expect(errors).toEqual([]);
  });
}
