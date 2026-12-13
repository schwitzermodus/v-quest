import { expect, test, type Page } from '@playwright/test';
import {
  collectErrors,
  continueAfterCards,
  continueToPath,
  hookState,
  openPath,
  PAGE_BEFORE,
  playPlaceholder,
  seedSave,
  tapTarget,
  waitForScene,
} from './helpers';

const PREVIEW = './?vorschau';

let errors: string[] = [];

test.beforeEach(({ page }) => {
  test.setTimeout(90_000);
  errors = collectErrors(page);
});

test.afterEach(() => {
  expect(errors, 'Konsolenfehler oder fehlende Sprachschlüssel').toEqual([]);
});

/** Spielstand mit gesehenen Karten, danach der Pfad von Jonas. */
async function openPathWithCards(page: Page, seenCards: readonly string[]): Promise<void> {
  await seedSave(page, {}, './', seenCards);
  await openPath(page);
}

async function openLexicon(page: Page): Promise<void> {
  await tapTarget(page, 'lexicon:open');
  await waitForScene(page, 'lexicon');
}

async function historyState(page: Page): Promise<unknown> {
  return page.evaluate(() => window.history.state as unknown);
}

test('Neuer Spielstand: Lexikon öffnen, Leer-Satz und 0 sichtbar, Zurück führt zum Pfad', { tag: '@smoke' }, async ({ page }) => {
  await page.goto(PAGE_BEFORE);
  await page.goto('./');
  await waitForScene(page, 'start');
  await openPath(page);
  expect((await hookState(page)).texts).toContain('Lexikon · 0 Karten');
  await openLexicon(page);
  const state = await hookState(page);
  expect(state.texts).toEqual(
    expect.arrayContaining(['Lexikon', '0 Karten', 'Hier landen die Karten, die du unterwegs entdeckst. Noch ist alles ein weißes Blatt!']),
  );
  expect(state.lexicon).toEqual({ total: 0, page: 0, pages: 0, entries: [] });
  expect(state.targets?.some((target) => target.id.startsWith('lexicon:entry:'))).toBe(false);
  await tapTarget(page, 'back');
  await waitForScene(page, 'path');
});

test('Zahl auf der Schaltfläche: zwei Karten „2 Karten“, eine „1 Karte“, identisch zum Lexikon', async ({ page }) => {
  await openPathWithCards(page, ['whey-is-milk', 'vegan-label']);
  let state = await hookState(page);
  expect(state.texts).toContain('Lexikon · 2 Karten');
  expect(state.pathLexiconCount).toBe(2);
  await openLexicon(page);
  state = await hookState(page);
  expect(state.lexicon?.total).toBe(2);
  expect(state.texts).toContain('2 Karten');

  await openPathWithCards(page, ['whey-is-milk']);
  state = await hookState(page);
  expect(state.texts).toContain('Lexikon · 1 Karte');
  expect(state.pathLexiconCount).toBe(1);
});

test('Unbekannte Karte im Spielstand: Schaltfläche und Lexikon nennen beide „1 Karte“', async ({ page }) => {
  await openPathWithCards(page, ['whey-is-milk', 'gibt-es-nicht']);
  let state = await hookState(page);
  expect(state.texts).toContain('Lexikon · 1 Karte');
  await openLexicon(page);
  state = await hookState(page);
  expect(state.texts).toContain('1 Karte');
  expect(state.lexicon?.total).toBe(1);
  expect(state.lexicon?.entries).toEqual(['whey-is-milk']);
});

test('Karten nach dem Spiel: das Lexikon zeigt genau whey-is-milk', async ({ page }) => {
  await page.goto(PREVIEW);
  await waitForScene(page, 'start');
  await openPath(page);
  await playPlaceholder(page, 2);
  await continueAfterCards(page);
  await continueToPath(page);
  expect((await hookState(page)).texts).toContain('Lexikon · 1 Karte');
  await openLexicon(page);
  const state = await hookState(page);
  expect(state.lexicon?.entries).toEqual(['whey-is-milk']);
  expect(state.texts).toEqual(expect.arrayContaining(['Whey kommt aus der Molke', 'Produktwissen']));
});

test('Reihenfolge: vegan-label vor whey-is-milk', async ({ page }) => {
  await openPathWithCards(page, ['vegan-label', 'whey-is-milk']);
  await openLexicon(page);
  expect((await hookState(page)).lexicon?.entries).toEqual(['vegan-label', 'whey-is-milk']);
});

test('Nach dem Neuladen zeigt das Lexikon die gespeicherte Karte', async ({ page }) => {
  await openPathWithCards(page, ['whey-is-milk']);
  await page.reload();
  await waitForScene(page, 'start');
  await openPath(page);
  await openLexicon(page);
  expect((await hookState(page)).lexicon?.entries).toEqual(['whey-is-milk']);
});

test('Eine Seite: alle Karten ohne Blätter-Schaltflächen', async ({ page }) => {
  await openPathWithCards(page, ['whey-is-milk', 'vegan-label', 'b12-supplement']);
  await openLexicon(page);
  const state = await hookState(page);
  expect(state.lexicon).toMatchObject({ total: 3, page: 1, pages: 1 });
  expect(state.targets?.some((target) => target.id === 'lexicon:prev' || target.id === 'lexicon:next')).toBe(false);
  expect(state.texts?.some((text) => text.startsWith('Seite '))).toBe(false);
});

test('Karte öffnen und schließen: Zurück des Browsers führt zum selben Lexikon, ohne „Neu im Lexikon“', async ({ page }) => {
  await openPathWithCards(page, ['whey-is-milk', 'vegan-label']);
  await openLexicon(page);
  await tapTarget(page, 'lexicon:entry:vegan-label');
  await page.waitForFunction(() => window.__VQUEST__?.card?.id === 'vegan-label');
  let state = await hookState(page);
  expect(state.nav?.view).toBe('card');
  expect(state.texts).toEqual(
    expect.arrayContaining([
      'Vegan steht nicht immer drauf',
      'Quelle: Vegetarische und vegane Lebensmittel erkennen: Worauf muss ich achten?',
      // Knöpfe zeigen ihre Beschriftung in Großbuchstaben (docs/stil.md)
      'ALLES KLAR',
    ]),
  );
  expect(state.texts).not.toContain('Neu im Lexikon');
  expect(state.texts).not.toContain('Schon im Lexikon');
  expect(await historyState(page)).toMatchObject({ view: 'card', cardId: 'vegan-label', depth: 3 });

  await page.goBack();
  await page.waitForFunction(() => window.__VQUEST__?.card == null && window.__VQUEST__?.nav?.view === 'lexicon');
  state = await hookState(page);
  expect(state.lexicon?.entries).toEqual(['whey-is-milk', 'vegan-label']);
  expect(state.lexicon?.page).toBe(1);
});

test('Zurück von der Karte über „Alles klar“ und Zurück-Schaltfläche', async ({ page }) => {
  await openPathWithCards(page, ['whey-is-milk']);
  await openLexicon(page);
  await tapTarget(page, 'lexicon:entry:whey-is-milk');
  await page.waitForFunction(() => window.__VQUEST__?.card?.id === 'whey-is-milk');
  await tapTarget(page, 'card:close');
  await page.waitForFunction(() => window.__VQUEST__?.card == null && window.__VQUEST__?.nav?.view === 'lexicon');

  await tapTarget(page, 'lexicon:entry:whey-is-milk');
  await page.waitForFunction(() => window.__VQUEST__?.card?.id === 'whey-is-milk');
  await tapTarget(page, 'back');
  await page.waitForFunction(() => window.__VQUEST__?.card == null && window.__VQUEST__?.nav?.view === 'lexicon');
  expect((await hookState(page)).scene).toBe('lexicon');
});

test('Hin und zurück: Pfad, Lexikon, Zurück des Browsers, Pfad', async ({ page }) => {
  await openPathWithCards(page, ['whey-is-milk']);
  await openLexicon(page);
  expect(await historyState(page)).toMatchObject({ view: 'lexicon', depth: 2 });
  await page.goBack();
  await waitForScene(page, 'path');
});

test('Vorwärts zum Lexikon', async ({ page }) => {
  await openPathWithCards(page, ['whey-is-milk']);
  await openLexicon(page);
  await tapTarget(page, 'back');
  await waitForScene(page, 'path');
  await page.goForward();
  await waitForScene(page, 'lexicon');
});

test('Vorwärts zur Karte öffnet Lexikon mit Karte, Zurück schließt die Karte', async ({ page }) => {
  await openPathWithCards(page, ['whey-is-milk']);
  await openLexicon(page);
  await tapTarget(page, 'lexicon:entry:whey-is-milk');
  await page.waitForFunction(() => window.__VQUEST__?.card?.id === 'whey-is-milk');
  await page.goBack();
  await page.goBack();
  await waitForScene(page, 'path');
  await page.goForward();
  await waitForScene(page, 'lexicon');
  await page.goForward();
  await page.waitForFunction(() => window.__VQUEST__?.card?.id === 'whey-is-milk');
  await page.goBack();
  await page.waitForFunction(() => window.__VQUEST__?.card == null && window.__VQUEST__?.nav?.view === 'lexicon');
});

test('Neuladen im Lexikon: Stufenwahl; das erste Zurück verlässt das Spiel', async ({ page }) => {
  await page.goto(PAGE_BEFORE);
  await seedSave(page, {}, './', ['whey-is-milk']);
  await openPath(page);
  await openLexicon(page);
  await page.reload();
  await waitForScene(page, 'start');
  const state = await historyState(page);
  expect(state === null || typeof state !== 'object' || !('vq' in state)).toBe(true);
  await page.goBack();
  await expect(page).toHaveURL(/^data:/);
});

test('Normale Adresse ohne Karten: das Lexikon bleibt leer, nirgends ein Platzhalter-Zugang', async ({ page }) => {
  await page.goto('./');
  await waitForScene(page, 'start');
  await openPath(page);
  await openLexicon(page);
  const state = await hookState(page);
  expect(state.lexicon?.total).toBe(0);
  expect(state.targets?.some((target) => target.id.startsWith('placeholder'))).toBe(false);
  expect(state.save?.seenCards).toEqual([]);
});
