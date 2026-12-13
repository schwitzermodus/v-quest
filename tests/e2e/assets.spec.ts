import { expect, test, type Page } from '@playwright/test';
import de from '../../locales/de.json' with { type: 'json' };
import type { HookRect } from '../../src/testHook';
import {
  collectErrors,
  continueAfterCards,
  expectLayoutOk,
  hookState,
  openPath,
  openPreviewPathWithStation5,
  playPlaceholder,
  rectsOverlap,
  seedSave,
  startQuiz,
  tapTarget,
  waitForPhase,
  waitForReactionPhase,
  waitForScene,
} from './helpers';

const MOBILE = 'mobil-hochkant';
const TOGGLE = 'audio:toggle';
const FIVE = ['jonas', 'tom', 'mia', 'aylin', 'helga'];

/** Ton-Schalter sichtbar, mindestens 100 × 100 Spielpixel, ohne Überlappung mit anderen Tippflächen und Texten. */
async function expectToggleOk(page: Page, options: { readonly css?: number } = {}): Promise<void> {
  const state = await hookState(page);
  const targets = state.targets ?? [];
  const toggle = targets.find((target) => target.id === TOGGLE);
  expect(toggle, 'Ton-Schalter gemeldet').toBeDefined();
  if (toggle === undefined) return;
  expect(toggle.width).toBeGreaterThanOrEqual(100);
  expect(toggle.height).toBeGreaterThanOrEqual(100);
  if (options.css !== undefined) {
    const box = await page.locator('canvas').boundingBox();
    const factor = (box?.width ?? 0) / 720;
    expect(Math.min(toggle.width, toggle.height) * factor).toBeGreaterThanOrEqual(options.css);
  }
  for (const other of targets) {
    if (other.id === TOGGLE) continue;
    expect(rectsOverlap(toggle, other), `Ton-Schalter überlappt ${other.id}`).toBe(false);
  }
  for (const info of state.textInfo ?? []) {
    if (info.container === TOGGLE) continue;
    expect(rectsOverlap(toggle, info.bounds as HookRect), `Ton-Schalter überlappt „${info.text}“`).toBe(false);
  }
  const label = state.audio?.label;
  expect([de.audio.on, de.audio.off]).toContain(label);
  // Der Schalter zeigt seine Beschriftung in Großbuchstaben (docs/stil.md)
  expect(state.texts).toContain(label?.toLocaleUpperCase('de'));
}

test.describe('Figurengrafik und Ton-Schalter', () => {
  test('Start: alle fünf Karten, Schalter vorhanden, keine Konsolenfehler, Layout grün', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('./');
    await waitForScene(page, 'start');
    const state = await hookState(page);
    for (const id of FIVE) expect(state.targets?.some((target) => target.id === `character:${id}`), `Karte ${id}`).toBe(true);
    expect(state.characters?.filter((c) => !c.available)).toHaveLength(4);
    await expectLayoutOk(page);
    await expectToggleOk(page);
    // Vor der ersten Eingabe: kein Effekt, kein Loop
    expect(state.audio?.effects).toEqual({ hit: 0, miss: 0, star: 0, tap: 0 });
    expect(state.audio?.loop).toBeNull();
    expect(errors).toEqual([]);
  });

  test('Rückfall: ohne ladbare Grafik und Sounds erscheinen Formen, das Spiel bleibt bedienbar', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    // Nur Grafik und Ton sperren, nicht das Spielpaket (liegt ebenfalls unter assets/)
    await page.route(/\/assets\/(characters|audio)\//, (route) => route.abort());
    await page.goto('./');
    await waitForScene(page, 'start');
    const state = await hookState(page);
    // Buchstabe der Form statt Grafik, Texte und Tippflächen unverändert
    expect(state.texts).toContain('J');
    for (const id of FIVE) expect(state.targets?.some((target) => target.id === `character:${id}`)).toBe(true);
    await expectLayoutOk(page);
    await openPath(page);
    await tapTarget(page, 'station:jonas-01');
    await waitForScene(page, 'play');
    await waitForReactionPhase(page, 'intro');
    await tapTarget(page, TOGGLE);
    expect(pageErrors).toEqual([]);
  });

  test('Schalter auf Start, Pfad, Minispiel, Quiz, Ergebnis und Lexikon im Fenster 375 × 635', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== MOBILE, 'nur im Mobil-Projekt');
    await page.setViewportSize({ width: 375, height: 635 });
    const errors = collectErrors(page);
    const css = { css: 44 };
    await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1 } } });
    await expectToggleOk(page, css);
    await expectLayoutOk(page, { minTapCss: 44, minFontCss: 15 });

    await openPath(page);
    await expectToggleOk(page, css);
    await expectLayoutOk(page, { minTapCss: 44, minFontCss: 15 });
    const path = await hookState(page);
    const back = path.targets?.find((target) => target.id === 'back');
    const toggle = path.targets?.find((target) => target.id === TOGGLE);
    expect(back && toggle && back.x + back.width <= toggle.x, 'Schalter rechts neben dem Zurück-Knopf').toBe(true);

    // Lexikon und zurück
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    await expectToggleOk(page, css);
    await expectLayoutOk(page, { minTapCss: 44, minFontCss: 15 });
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');

    // Minispiel (Einführung des Wimmelbilds)
    await tapTarget(page, 'station:jonas-02');
    await waitForScene(page, 'play');
    await page.waitForFunction(() => window.__VQUEST__?.play?.minigame?.kind === 'hidden-object');
    await expectToggleOk(page, css);
    await expectLayoutOk(page, { minTapCss: 44, minFontCss: 15 });
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    expect(errors).toEqual([]);
  });

  test('Schalter in Quiz-Station und Ergebnis-Screen, Titel bleibt lesbar', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== MOBILE, 'nur im Mobil-Projekt');
    await page.setViewportSize({ width: 375, height: 635 });
    const errors = collectErrors(page);
    await startQuiz(page, { seed: 7 });
    await expectToggleOk(page, { css: 44 });
    await expectLayoutOk(page, { minTapCss: 44, minFontCss: 15 });
    // Ergebnis der Station mit dem längsten Titel (Sonntagsessen bei Mias Eltern)
    await openPreviewPathWithStation5(page);
    await playPlaceholder(page, 3, 'jonas-04');
    await continueAfterCards(page);
    await waitForPhase(page, 'result');
    await expectToggleOk(page, { css: 44 });
    await expectLayoutOk(page, { minTapCss: 44, minFontCss: 15 });
    expect(errors).toEqual([]);
  });
});
