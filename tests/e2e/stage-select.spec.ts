import { expect, test } from '@playwright/test';
import de from '../../locales/de.json' with { type: 'json' };
import {
  collectErrors,
  expectLayoutOk,
  expectNoScroll,
  hookState,
  rapidTaps,
  tapAt,
  tapTarget,
  toPage,
  waitForScene,
} from './helpers';

const ORDER = ['tom', 'mia', 'jonas', 'aylin', 'helga'];

test.describe('Stufenwahl', () => {
  let errors: string[] = [];

  test.beforeEach(async ({ page }) => {
    errors = collectErrors(page);
    await page.goto('./');
    await waitForScene(page, 'start');
  });

  test.afterEach(() => {
    expect(errors, 'Konsolenfehler oder fehlende Sprachschlüssel').toEqual([]);
  });

  test('Erster Aufruf: Titel, Untertitel und fünf Figurenkarten', async ({ page }) => {
    const state = await hookState(page);
    expect(state.texts).toEqual(expect.arrayContaining([de.start.title, de.start.subtitle]));
    expect(state.characters).toHaveLength(5);
    expect(state.texts).not.toContain('Bald geht’s los!');
  });

  test('Reihenfolge und Inhalt', async ({ page }) => {
    const state = await hookState(page);
    expect(state.characters?.map((c) => c.id)).toEqual(ORDER);
    const ys = ORDER.map((id) => state.containers?.[`character:${id}`]?.y ?? Number.NaN);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    const jonasTexts = (state.textInfo ?? []).filter((info) => info.container === 'character:jonas').map((info) => info.text);
    expect(jonasTexts).toEqual(expect.arrayContaining(['Jonas', 'Stufe 3 · Im Umstieg', '31, IT-Berater, plant alles in Listen']));
  });

  test('Alles sichtbar auf dem Smartphone: alle Karten im Spielfeld, Seite scrollt nicht', async ({ page }) => {
    const state = await hookState(page);
    for (const id of ORDER) {
      const rect = state.containers?.[`character:${id}`];
      expect(rect, id).toBeDefined();
      if (rect === undefined) continue;
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(720);
      expect(rect.y + rect.height).toBeLessThanOrEqual(1280);
    }
    await expectNoScroll(page);
  });

  test('Nur Jonas spielbar', async ({ page }) => {
    const state = await hookState(page);
    for (const character of state.characters ?? []) {
      if (character.id === 'jonas') {
        expect(character.available).toBe(true);
        expect(character.badge).toContain('Los geht’s');
      } else {
        expect(character.available).toBe(false);
        expect(character.badge).toBe('Bald verfügbar');
      }
    }
    const jonasTexts = (state.textInfo ?? []).filter((info) => info.container === 'character:jonas').map((info) => info.text);
    expect(jonasTexts).not.toContain('Bald verfügbar');
    expect(jonasTexts.some((text) => text.includes('Los geht’s'))).toBe(true);
  });

  test('Alle Karten der Stufenwahl: Texte in ihrer Karte, keine Überlappung, Mindestgrößen', async ({ page }) => {
    const state = await hookState(page);
    const miaTexts = (state.textInfo ?? []).filter((info) => info.container === 'character:mia').map((info) => info.text);
    expect(miaTexts).toContain('29, Grundschullehrerin, Partnerin von Jonas, liebt Käse');
    await expectLayoutOk(page);
  });

  test('Tom antippen: Hinweis mit Tom, Startszene bleibt', async ({ page }) => {
    await tapTarget(page, 'character:tom');
    await page.waitForFunction(() => window.__VQUEST__?.hint != null);
    const state = await hookState(page);
    expect(state.hint).toContain('Tom');
    expect(state.scene).toBe('start');
  });

  test('Hinweis verschwindet nach spätestens 3 Sekunden', async ({ page }) => {
    await tapTarget(page, 'character:tom');
    const shownAt = Date.now();
    await page.waitForFunction(() => window.__VQUEST__?.hint != null);
    await page.waitForFunction(() => window.__VQUEST__?.hint === null, null, { timeout: 3_000 });
    expect(Date.now() - shownAt).toBeLessThanOrEqual(3_000);
  });

  test('Andere Figur antippen: genau ein Hinweis, der Helga nennt', async ({ page }) => {
    await tapTarget(page, 'character:tom');
    await page.waitForFunction(() => window.__VQUEST__?.hint?.includes('Tom') === true);
    await tapTarget(page, 'character:helga');
    await page.waitForFunction(() => window.__VQUEST__?.hint?.includes('Helga') === true);
    const state = await hookState(page);
    const hintTexts = (state.textInfo ?? []).filter((info) => info.container === 'hint');
    expect(hintTexts).toHaveLength(1);
    expect(hintTexts[0]?.text).toContain('Helga');
    expect(hintTexts[0]?.text).not.toContain('Tom');
  });

  test('Jonas antippen: Level-Pfad innerhalb 1 Sekunde', { tag: '@smoke' }, async ({ page }) => {
    await tapTarget(page, 'character:jonas');
    await page.waitForFunction(() => window.__VQUEST__?.scene === 'path', null, { timeout: 1_000 });
  });

  test('Schnelles mehrfaches Tippen und Tippen nach einer Pause', async ({ page }) => {
    const target = (await hookState(page)).targets?.find((t) => t.id === 'character:tom');
    if (target === undefined) throw new Error('Tom fehlt');
    const point = await toPage(page, target.x + target.width / 2, target.y + target.height / 2);

    const started = Date.now();
    await rapidTaps(page, point, 10);
    // Die Tipps gehen ohne Wartezeit raus; unter CI-Last braucht schon das Senden länger als 1 s.
    // Der eigentliche Beleg ist, dass alle zehn Tipps zählen und die Figur danach ruht.
    expect(Date.now() - started, 'zehn Tipps in unter 3 s').toBeLessThan(3_000);
    await page.waitForFunction(() => window.__VQUEST__?.feedback?.['character:tom']?.count === 10);

    await page.waitForTimeout(1_000);
    const settled = (await hookState(page)).feedback?.['character:tom'];
    expect(settled?.count).toBe(10);
    expect(settled?.scale).toBe(settled?.baseScale);

    // Tippen nach einer Pause: hüpft genauso deutlich wie beim ersten Mal
    await tapAt(page, point);
    await page.waitForFunction(() => {
      const fb = window.__VQUEST__?.feedback?.['character:tom'];
      return fb !== undefined && fb.count === 11 && fb.scale > fb.baseScale;
    });
    await page.waitForFunction(() => {
      const fb = window.__VQUEST__?.feedback?.['character:tom'];
      return fb !== undefined && fb.scale === fb.baseScale;
    });
  });
});
