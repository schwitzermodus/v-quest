// Pop-Comic-Stil am echten Ergebnis (Specs visual-style, comic-ui, result-screen): geladene Schriften
// in document.fonts, Rasterhintergrund, Sticker-Flächen aus dem Zeichenzustand, gedrückte Knöpfe,
// Puls und Wackeln auf dem Pfad, eingestempelte Sterne und reduzierte Bewegung.
import { expect, test, type Page } from '@playwright/test';
import type { HookPanel, HookStyle } from '../../src/testHook';
import {
  collectErrors,
  continueAfterCards,
  expectLayoutOk,
  hookState,
  openOverlay,
  openPath,
  playPlaceholder,
  seedSave,
  startReaction,
  tapAt,
  tapTarget,
  toPage,
  waitForPhase,
  waitForScene,
  waitForTarget,
} from './helpers';

const ORDER = ['tom', 'mia', 'jonas', 'aylin', 'helga'];
const FONTS = [
  { family: 'Lilita One', weight: '400' },
  { family: 'Nunito', weight: '700' },
  { family: 'Nunito', weight: '900' },
];

/**
 * Was wirklich hinter dem Spiel liegt: Farbe und Rasterkachel am body (gilt für den ganzen sichtbaren
 * Bereich, html selbst ist durchsichtig), Kachelgröße im Verhältnis zum Canvas und Lage am Canvas.
 */
async function pageBackground(page: Page): Promise<{ color: string; image: boolean; htmlClear: boolean; gridOk: boolean; alignedOk: boolean }> {
  return page.evaluate(() => {
    const canvas = document.querySelector('#game canvas');
    const css = getComputedStyle(document.body);
    const html = getComputedStyle(document.documentElement);
    if (canvas === null) return { color: '', image: false, htmlClear: false, gridOk: false, alignedOk: false };
    const rect = canvas.getBoundingClientRect();
    const tile = (22 * rect.width) / 720;
    const [width = 0, height = 0] = css.backgroundSize.split(' ').map((v) => parseFloat(v));
    const [left = 0, top = 0] = css.backgroundPosition.split(' ').map((v) => parseFloat(v));
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.5;
    return {
      color: css.backgroundColor,
      image: css.backgroundImage.startsWith('url("data:image/png') && css.backgroundRepeat === 'repeat',
      htmlClear: html.backgroundColor === 'rgba(0, 0, 0, 0)' && html.backgroundImage === 'none',
      gridOk: near(width, tile) && near(height, tile),
      alignedOk: near(left, rect.left) && near(top, rect.top),
    };
  });
}

const FULL = { image: true, htmlClear: true, gridOk: true, alignedOk: true };

async function styleOf(page: Page): Promise<HookStyle> {
  const style = (await hookState(page)).style;
  if (style === undefined) throw new Error('style fehlt im Test-Hook');
  return style;
}

function panel(style: HookStyle, id: string): HookPanel {
  const found = style.panels.find((entry) => entry.id === id);
  if (found === undefined) throw new Error(`Fläche ${id} fehlt in style.panels`);
  return found;
}

/** Hält Finger oder Maustaste auf einem Punkt (Seitenpixel); Bewegen und Loslassen danach. */
async function hold(page: Page, point: { x: number; y: number }) {
  if (test.info().project.use.hasTouch === true) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: point.x, y: point.y }] });
    return {
      moveTo: async (to: { x: number; y: number }) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: to.x, y: to.y }] });
      },
      release: async () => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await cdp.detach();
      },
    };
  }
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  return {
    moveTo: async (to: { x: number; y: number }) => page.mouse.move(to.x, to.y, { steps: 4 }),
    release: async () => page.mouse.up(),
  };
}

async function targetCenter(page: Page, id: string): Promise<{ x: number; y: number }> {
  await waitForTarget(page, id);
  const target = (await hookState(page)).targets?.find((entry) => entry.id === id);
  if (target === undefined) throw new Error(`Ziel ${id} fehlt`);
  return toPage(page, target.x + target.width / 2, target.y + target.height / 2);
}

/** Zeichnet im Browser alle 20 ms `stamped` und `shakes` mit Zeitstempel auf. */
async function recordStamps(page: Page): Promise<void> {
  await page.evaluate(() => {
    const log: Array<[number, number, number]> = [];
    (window as unknown as { __stampLog: typeof log }).__stampLog = log;
    window.setInterval(() => {
      const style = window.__VQUEST__?.style;
      if (window.__VQUEST__?.play?.phase === 'result' && style !== undefined) log.push([performance.now(), style.stamped, style.shakes]);
    }, 20);
  });
}

async function stampLog(page: Page): Promise<Array<[number, number, number]>> {
  return page.evaluate(() => (window as unknown as { __stampLog: Array<[number, number, number]> }).__stampLog);
}

test.describe('Schriften', () => {
  test('Lilita One 400, Nunito 700 und 900 sind geladen, bevor die Startszene steht; nichts von fremden Servern', { tag: '@smoke' }, async ({ page, baseURL }) => {
    const errors = collectErrors(page);
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.goto('./');
    await waitForScene(page, 'start');

    // Echte FontFace-Objekte (document.fonts.check meldet auch für unbekannte Familien wahr)
    const faces = await page.evaluate(() =>
      Array.from(document.fonts as unknown as Iterable<FontFace>).map((face) => ({
        family: face.family.replace(/"/g, ''),
        weight: face.weight,
        status: face.status,
      })),
    );
    for (const font of FONTS) {
      expect(faces, `${font.family} ${font.weight}`).toContainEqual({ ...font, status: 'loaded' });
    }
    const style = await styleOf(page);
    expect(style.fontsReady).toBe(true);
    expect(style.fonts).toEqual(FONTS.map((font) => ({ family: font.family, weight: Number(font.weight), status: 'loaded' })));

    // Lilita One ist messbar anders breit als die Rückfallschrift
    const [lilita, fallback] = await page.evaluate(() => {
      const context = document.createElement('canvas').getContext('2d');
      if (context === null) return [0, 0];
      context.font = '40px "Lilita One"';
      const a = context.measureText('V Quest Lexikon Nochmal').width;
      context.font = '40px "Trebuchet MS", Arial, "Liberation Sans", sans-serif';
      return [a, context.measureText('V Quest Lexikon Nochmal').width];
    });
    expect(Math.abs((lilita ?? 0) - (fallback ?? 0))).toBeGreaterThan(5);

    const origin = new URL(baseURL ?? page.url()).origin;
    const foreign = requests.filter((url) => !url.startsWith('data:') && new URL(url).origin !== origin);
    expect(foreign).toEqual([]);
    expect(requests.filter((url) => url.endsWith('.woff2')).length).toBeGreaterThanOrEqual(3);
    expect(errors).toEqual([]);
  });

  test('Kein Schriftwechsel nach dem ersten Bild: Textmaße nach 1 s unverändert', async ({ page }) => {
    await page.goto('./');
    await waitForScene(page, 'start');
    const first = (await hookState(page)).textInfo?.map((info) => [info.text, info.bounds.width, info.bounds.height]);
    await page.waitForTimeout(1000);
    const later = (await hookState(page)).textInfo?.map((info) => [info.text, info.bounds.width, info.bounds.height]);
    expect(later).toEqual(first);
  });

  test('Schriftdateien nicht erreichbar: Startszene trotzdem in 5 s mit Systemschrift, fontsReady falsch', async ({ page }) => {
    await page.route('**/*.woff2', (route) => route.abort());
    const started = Date.now();
    await page.goto('./');
    await waitForScene(page, 'start', 5_000);
    expect(Date.now() - started).toBeLessThan(5_000);
    const style = await styleOf(page);
    expect(style.fontsReady).toBe(false);
    expect((await hookState(page)).characters).toHaveLength(5);
  });
});

test.describe('Startszene im Pop-Comic-Stil', () => {
  test('Gelb mit Raster, fünf weiße schräge Sticker-Karten, gerade Texte; Tipp auf eine Karte über dem Raster wirkt', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('./');
    await waitForScene(page, 'start');
    const style = await styleOf(page);
    expect(style.background).toEqual({ color: '#FFE97A', grid: true, spacing: 22 });
    expect(await pageBackground(page)).toEqual({ color: 'rgb(255, 233, 122)', ...FULL });
    // Knopf „Los geht’s ›“ mit Kontur und Schatten, „Bald verfügbar“ als flaches Etikett
    expect(panel(style, 'badge:jonas')).toMatchObject({ outline: 6, shadow: 8 });
    expect(panel(style, 'badge:tom')).toMatchObject({ outline: 3, shadow: 0, fill: '#F4EFDF' });
    for (const id of ORDER) {
      const card = panel(style, `character:${id}`);
      expect(card.fill, id).toBe('#FFFFFF');
      expect(card.outline, id).toBe(6);
      expect(card.radius, id).toBeGreaterThanOrEqual(24);
      expect(card.radius, id).toBeLessThanOrEqual(30);
      expect(Math.abs(card.angle), id).toBeGreaterThanOrEqual(1);
      expect(Math.abs(card.angle), id).toBeLessThanOrEqual(5);
    }
    // Standardkarte Schatten 8, die spielbare Figur ist hervorgehoben (12)
    expect(panel(style, 'character:tom').shadow).toBe(8);
    expect(panel(style, 'character:jonas').shadow).toBe(12);
    const texts = (await hookState(page)).textInfo ?? [];
    expect(texts.length).toBeGreaterThan(10);
    for (const info of texts) expect(info.angle, info.text).toBe(0);

    await tapTarget(page, 'character:jonas');
    await waitForScene(page, 'path');
    expect((await styleOf(page)).background?.color).toBe('#FFE97A');
    expect(errors).toEqual([]);
  });

  test('Figuren hüpfen im Leerlauf, ihre Tippflächen bleiben ruhig', async ({ page }) => {
    await page.goto('./');
    await waitForScene(page, 'start');
    const read = async () => {
      const state = await hookState(page);
      return {
        idle: Object.fromEntries((state.style?.idle ?? []).map((entry) => [entry.id, entry.offsetY])),
        targets: (state.targets ?? []).filter((target) => target.id.startsWith('character:')),
      };
    };
    const first = await read();
    expect(Object.keys(first.idle)).toHaveLength(5);
    let changed = false;
    for (let i = 0; i < 8 && !changed; i++) {
      await page.waitForTimeout(250);
      const next = await read();
      changed = ORDER.some((id) => next.idle[`character:${id}`] !== first.idle[`character:${id}`]);
      expect(next.targets).toEqual(first.targets);
    }
    expect(changed).toBe(true);
    for (const offset of Object.values((await read()).idle)) {
      expect(offset).toBeLessThanOrEqual(0.01);
      expect(offset).toBeGreaterThanOrEqual(-8.01);
    }
  });

  test('Layout bleibt in 375 × 635 und 390 × 844', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    for (const size of [
      { width: 375, height: 635 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size);
      await page.goto('./');
      await waitForScene(page, 'start');
      await expectLayoutOk(page, { minTapCss: 44, minFontCss: 15 });
    }
    // Größenwechsel ohne Neuladen: Raster folgt dem Spielfeld
    await page.setViewportSize({ width: 430, height: 700 });
    await expect.poll(async () => pageBackground(page), { timeout: 3_000 }).toEqual({ color: 'rgb(255, 233, 122)', ...FULL });
  });

  test('Hinweis-Sprechblase mit Kontur und Schatten fängt keine Tipps ab', async ({ page }) => {
    await page.goto('./');
    await waitForScene(page, 'start');
    await tapTarget(page, 'character:tom');
    await page.waitForFunction(() => typeof window.__VQUEST__?.hint === 'string');
    const state = await hookState(page);
    const bubble = panel(await styleOf(page), 'hint');
    expect([bubble.outline, bubble.shadow]).toEqual([6, 8]);
    const hint = state.containers?.hint;
    const mia = state.targets?.find((target) => target.id === 'character:mia');
    if (hint === undefined || mia === undefined) throw new Error('Hinweis oder Karte fehlt');
    // Punkt, der in der Sprechblase und in Mias Karte liegt
    const top = Math.max(hint.y, mia.y);
    const bottom = Math.min(hint.y + hint.height, mia.y + mia.height);
    expect(bottom).toBeGreaterThan(top);
    const before = state.feedback?.['character:mia']?.count ?? 0;
    await tapAt(page, await toPage(page, mia.x + mia.width / 2, (top + bottom) / 2));
    await page.waitForFunction((count) => (window.__VQUEST__?.feedback?.['character:mia']?.count ?? 0) === count + 1, before);
    await page.waitForFunction(() => window.__VQUEST__?.hint?.includes('Mia') === true);
  });
});

test.describe('Reduzierte Bewegung', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('Start: reducedMotion gemeldet, keine Figur hüpft', async ({ page }) => {
    await page.goto('./');
    await waitForScene(page, 'start');
    const style = await styleOf(page);
    expect(style.reducedMotion).toBe(true);
    expect(style.idle).toEqual([]);
  });

  test('Pfad: kein Puls, gesperrte Station wackelt nicht, die Sprechblase erscheint trotzdem', async ({ page }) => {
    await page.goto('./');
    await openPath(page);
    const style = await styleOf(page);
    expect(style.pulse).toBeNull();
    await tapTarget(page, 'station:jonas-03');
    await page.waitForFunction(() => typeof window.__VQUEST__?.hint === 'string');
    expect((await styleOf(page)).lockedShakes).toBe(0);
  });

  test('Ergebnis: Sterne ohne Wackeln und ohne Jubeln, Ton bleibt, Endzustand 3 Sterne bei Skalierung 1', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('./?vorschau');
    await openPath(page);
    await playPlaceholder(page, 3);
    await continueAfterCards(page);
    await page.waitForFunction(() => window.__VQUEST__?.style?.stamped === 3, undefined, { timeout: 5_000 });
    await page.waitForTimeout(400);
    const style = await styleOf(page);
    expect(style.shakes).toBe(0);
    expect(style.cheers).toBe(0);
    expect(style.stars).toEqual([1, 1, 1].map((scale) => ({ filled: true, scale })));
  });
});

test.describe('Level-Pfad im Pop-Comic-Stil', () => {
  test('Nächste Station mit Schatten 12 pulsiert (1,0 bis 1,05), übrige 8, gesperrte in Creme; Leiste mit Kontur', async ({ page }) => {
    const errors = collectErrors(page);
    await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 2 } } });
    await openPath(page);
    const style = await styleOf(page);
    expect(style.background?.color).toBe('#FFE97A');
    expect(panel(style, 'station:jonas-02').shadow).toBe(12);
    expect(panel(style, 'station:jonas-01').shadow).toBe(8);
    expect(panel(style, 'station:jonas-01').fill).toBe('#FFFFFF');
    expect(panel(style, 'station:jonas-03')).toMatchObject({ shadow: 8, fill: '#F4EFDF', outline: 6 });
    expect(style.pulse?.id).toBe('jonas-02');
    const scales: number[] = [];
    for (let i = 0; i < 10; i++) {
      scales.push((await styleOf(page)).pulse?.scale ?? Number.NaN);
      await page.waitForTimeout(110);
    }
    expect(Math.min(...scales)).toBeGreaterThanOrEqual(0.999);
    expect(Math.max(...scales)).toBeLessThanOrEqual(1.0501);
    expect(Math.max(...scales) - Math.min(...scales)).toBeGreaterThan(0.005);

    const state = await hookState(page);
    expect(state.lifeValues).toEqual([
      { key: 'relationships', value: 50, fill: 0.5 },
      { key: 'budget', value: 50, fill: 0.5 },
      { key: 'serenity', value: 50, fill: 0.5 },
    ]);
    expect(panel(style, 'lifeValues')).toMatchObject({ outline: 6, shadow: 8, fill: '#FFFFFF' });
    expect(errors).toEqual([]);
  });

  test('Gesperrte Station wackelt (lockedShakes + 1) und zeigt die freundliche Sprechblase', async ({ page }) => {
    await page.goto('./');
    await openPath(page);
    const before = (await styleOf(page)).lockedShakes;
    await tapTarget(page, 'station:jonas-04');
    await page.waitForFunction((count) => window.__VQUEST__?.style?.lockedShakes === count + 1, before);
    await page.waitForFunction(() => typeof window.__VQUEST__?.hint === 'string');
  });

  test('Overlay als Sticker-Fläche mit Kontur und Schatten', async ({ page }) => {
    await page.goto('./?vorschau');
    await openPath(page);
    await openOverlay(page, 'jonas-01');
    expect(panel(await styleOf(page), 'overlay')).toMatchObject({ outline: 6, shadow: 8, fill: '#FFFFFF' });
    expect(panel(await styleOf(page), 'overlay:close')).toMatchObject({ pressed: false, offsetY: 0 });
  });
});

test.describe('Ergebnis-Screen', () => {
  test.beforeEach(() => {
    test.setTimeout(90_000);
  });

  test('Drei Sterne stempeln nacheinander ein (Abstand etwa 300 ms), Wackeln je Stern, Figur jubelt, Gelb', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('./?vorschau');
    await openPath(page);
    await recordStamps(page);
    await playPlaceholder(page, 3);
    await continueAfterCards(page);
    await page.waitForFunction(() => window.__VQUEST__?.style?.stamped === 3, undefined, { timeout: 5_000 });
    await page.waitForTimeout(1500);
    const log = await stampLog(page);
    const firstAt = (count: number): number => log.find(([, stamped]) => stamped >= count)?.[0] ?? Number.NaN;
    const times = [1, 2, 3].map(firstAt);
    // Nacheinander, nicht gleichzeitig: 1, dann 2, dann 3 (Puffer für ausgelastete CI-Rechner)
    expect(log.some(([, stamped]) => stamped === 1)).toBe(true);
    expect(log.some(([, stamped]) => stamped === 2)).toBe(true);
    for (const gap of [(times[1] ?? 0) - (times[0] ?? 0), (times[2] ?? 0) - (times[1] ?? 0)]) {
      expect(gap).toBeGreaterThan(150);
      expect(gap).toBeLessThan(900);
    }
    const style = await styleOf(page);
    expect(style.shakes).toBe(3);
    expect(style.cheers).toBe(1);
    expect(style.wobbles).toBe(0);
    expect(style.stars).toEqual([1, 1, 1].map((scale) => ({ filled: true, scale })));
    expect(style.background?.color).toBe('#FFE97A');
    expect(await pageBackground(page)).toEqual({ color: 'rgb(255, 233, 122)', ...FULL });
    expect(panel(style, 'result:again').shadow).toBe(8);
    // „Nochmal“ ist der größte Knopf
    const targets = (await hookState(page)).targets ?? [];
    const again = targets.find((target) => target.id === 'result:again');
    const next = targets.find((target) => target.id === 'result:continue');
    expect((again?.width ?? 0) * (again?.height ?? 0)).toBeGreaterThan((next?.width ?? 0) * (next?.height ?? 0));
    await expectLayoutOk(page);
    expect(errors).toEqual([]);
  });

  test('Null Sterne: nichts eingestempelt, kein Wackeln, drei leere Plätze, die Figur wippt einmal', async ({ page }) => {
    await page.goto('./?vorschau');
    await openPath(page);
    await playPlaceholder(page, 0);
    await continueAfterCards(page);
    await page.waitForFunction(() => window.__VQUEST__?.style?.wobbles === 1, undefined, { timeout: 5_000 });
    const style = await styleOf(page);
    expect([style.stamped, style.shakes, style.cheers]).toEqual([0, 0, 0]);
    expect(style.stars).toEqual([1, 1, 1].map(() => ({ filled: false, scale: 1 })));
  });

  test('„Weiter“ während des Stempelns: Pfad ohne Konsolenfehler und ohne weitere Wackler', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('./?vorschau');
    await openPath(page);
    await playPlaceholder(page, 3);
    await continueAfterCards(page);
    await tapTarget(page, 'result:continue');
    await waitForScene(page, 'path');
    await page.waitForTimeout(1200);
    const style = await styleOf(page);
    expect([style.stamped, style.shakes]).toEqual([0, 0]);
    expect(errors).toEqual([]);
  });

  test('„Nochmal“ gedrückt halten: 2 nach unten, Schatten 2; Wegziehen setzt zurück und löst nichts aus', async ({ page }) => {
    await page.goto('./?vorschau');
    await openPath(page);
    await playPlaceholder(page, 2);
    await continueAfterCards(page);
    await waitForPhase(page, 'result');
    const center = await targetCenter(page, 'result:again');
    const finger = await hold(page, center);
    await page.waitForFunction(() => window.__VQUEST__?.style?.panels.some((p) => p.id === 'result:again' && p.pressed) === true);
    expect(panel(await styleOf(page), 'result:again')).toMatchObject({ pressed: true, offsetY: 2, shadow: 2 });
    await finger.moveTo({ x: center.x, y: center.y - 300 });
    await finger.release();
    await page.waitForFunction(() => window.__VQUEST__?.style?.panels.some((p) => p.id === 'result:again' && !p.pressed) === true);
    expect(panel(await styleOf(page), 'result:again')).toMatchObject({ pressed: false, offsetY: 0, shadow: 8 });
    await page.waitForTimeout(300);
    const state = await hookState(page);
    expect(state.play?.phase).toBe('result');
    expect(state.targets?.some((target) => target.id === 'result:again')).toBe(true);
  });

  test('Knopf loslassen: Aktion löst aus, Fläche kehrt zurück (Ton-Schalter)', async ({ page }) => {
    await page.goto('./');
    await waitForScene(page, 'start');
    const center = await targetCenter(page, 'audio:toggle');
    const finger = await hold(page, center);
    await page.waitForFunction(() => window.__VQUEST__?.style?.panels.some((p) => p.id === 'audio:toggle' && p.pressed) === true);
    await finger.release();
    await page.waitForFunction(() => window.__VQUEST__?.audio?.muted === true);
    expect(panel(await styleOf(page), 'audio:toggle')).toMatchObject({ pressed: false, offsetY: 0, shadow: 8 });
  });
});

test('Minispiel erbt Hellblau mit Raster, ohne dafür Code zu kennen', async ({ page }) => {
  test.setTimeout(60_000);
  await startReaction(page, { seed: 1, preview: true });
  expect((await styleOf(page)).background).toEqual({ color: '#CFEAF4', grid: true, spacing: 22 });
  expect(await pageBackground(page)).toEqual({ color: 'rgb(207, 234, 244)', ...FULL });
});
