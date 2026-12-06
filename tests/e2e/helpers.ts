import { expect, test, type Page } from '@playwright/test';
import type { HookRect, VQuestTestState } from '../../src/testHook';

export const SAVE_KEY = 'vquest.save';
const GAME_WIDTH = 720;
const MIN_TAP_SIZE = 100;
const MIN_FONT_SIZE = 32;

/** Aktueller Stand des Test-Hooks (Kopie). */
export async function hookState(page: Page): Promise<VQuestTestState> {
  return (await page.evaluate(() => window.__VQUEST__)) ?? {};
}

/** Wartet, bis die Szene steht und die Navigation bereit und nicht beschäftigt ist. */
export async function waitForScene(
  page: Page,
  scene: 'start' | 'path' | 'play' | 'lexicon',
  timeout = 5_000,
): Promise<void> {
  await page.waitForFunction(
    (name) => {
      const state = window.__VQUEST__;
      return state?.scene === name && state.nav?.ready === true && state.nav.pending === false && (state.targets?.length ?? 0) > 0;
    },
    scene,
    { timeout },
  );
}

/** Wartet, bis ein Ziel bedienbar gemeldet wird. */
export async function waitForTarget(page: Page, id: string, timeout = 5_000): Promise<void> {
  await page.waitForFunction((targetId) => window.__VQUEST__?.targets?.some((t) => t.id === targetId) === true, id, {
    timeout,
  });
}

async function canvasScale(page: Page): Promise<{ x: number; y: number; factor: number }> {
  const box = await page.locator('canvas').boundingBox();
  if (box === null) throw new Error('Canvas nicht sichtbar');
  return { x: box.x, y: box.y, factor: box.width / GAME_WIDTH };
}

/** Rechnet einen Punkt in Spielpixeln in Seitenpixel um. */
export async function toPage(page: Page, x: number, y: number): Promise<{ x: number; y: number }> {
  const scale = await canvasScale(page);
  return { x: scale.x + x * scale.factor, y: scale.y + y * scale.factor };
}

/**
 * Tippt echt auf die Mitte einer Tippfläche (oder um `offset` Spielpixel versetzt):
 * Touch im Projekt mit Touch, sonst Mausklick.
 */
export async function tapTarget(page: Page, id: string, offset: { dx?: number; dy?: number } = {}): Promise<void> {
  await waitForTarget(page, id);
  const target = (await hookState(page)).targets?.find((t) => t.id === id);
  if (target === undefined) throw new Error(`Ziel ${id} nicht gefunden`);
  const point = await toPage(
    page,
    target.x + target.width / 2 + (offset.dx ?? 0),
    target.y + target.height / 2 + (offset.dy ?? 0),
  );
  await tapAt(page, point);
}

/** Tippt auf einen Punkt in Seitenpixeln. */
export async function tapAt(page: Page, point: { x: number; y: number }): Promise<void> {
  if (test.info().project.use.hasTouch === true) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
}

/**
 * Tippt `count`-mal sehr schnell auf denselben Punkt (Seitenpixel). Echte Eingaben über das
 * DevTools-Protokoll, ohne auf jedes einzelne Bild zu warten: Touch im Projekt mit Touch, sonst Maus.
 */
export async function rapidTaps(page: Page, point: { x: number; y: number }, count: number): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const touch = test.info().project.use.hasTouch === true;
  const sends: Array<Promise<unknown>> = [];
  for (let i = 0; i < count; i++) {
    if (touch) {
      sends.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: point.x, y: point.y }] }));
      sends.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }));
    } else {
      const base = { x: point.x, y: point.y, button: 'left' as const, clickCount: 1 };
      sends.push(cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...base }));
      sends.push(cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...base }));
    }
  }
  await Promise.all(sends);
  await cdp.detach();
}

/** Schreibt einen Spielstand wie save.spec.ts in den lokalen Speicher und lädt neu. */
export async function seedSave(
  page: Page,
  characters: Record<string, unknown>,
  url = './',
  seenCards?: readonly string[],
): Promise<void> {
  await page.goto(url);
  await waitForScene(page, 'start');
  await page.evaluate(
    ([key, value]) => window.localStorage.setItem(key, value),
    [SAVE_KEY, JSON.stringify({ version: 1, characters, ...(seenCards === undefined ? {} : { seenCards }) })] as const,
  );
  await page.reload();
  await waitForScene(page, 'start');
}

/** Sammelt Konsolenfehler, Seitenfehler und Warnungen zu fehlenden Sprachschlüsseln. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
    if (msg.type() === 'warning' && msg.text().includes('[i18n]')) errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

function inside(inner: HookRect, outer: HookRect, tolerance = 0.5): boolean {
  return (
    inner.x >= outer.x - tolerance &&
    inner.y >= outer.y - tolerance &&
    inner.x + inner.width <= outer.x + outer.width + tolerance &&
    inner.y + inner.height <= outer.y + outer.height + tolerance
  );
}

function overlaps(a: HookRect, b: HookRect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

export interface LayoutOptions {
  /** Mindestgröße jeder Tippfläche in Bildschirmpixeln. */
  readonly minTapCss?: number;
  /** Mindestschriftgröße in Bildschirmpixeln. */
  readonly minFontCss?: number;
}

/**
 * Prüft den aktuellen Hook-Stand: Tippflächen ≥ 100, Schrift ≥ 32 Spielpixel, jeder Text im
 * Spielfeld und in seiner Fläche, keine Überlappung von Texten derselben Fläche; optional
 * Mindestgrößen in Bildschirmpixeln über den Canvas-Faktor.
 */
export async function expectLayoutOk(page: Page, options: LayoutOptions = {}): Promise<void> {
  const state = await hookState(page);
  const { factor } = await canvasScale(page);
  const field: HookRect = { x: 0, y: 0, width: 720, height: 1280 };
  const textInfo = state.textInfo ?? [];
  const containers = state.containers ?? {};
  const targets = state.targets ?? [];
  expect(textInfo.length, 'gemeldete Texte').toBeGreaterThan(0);
  expect(targets.length, 'gemeldete Tippflächen').toBeGreaterThan(0);

  for (const target of targets) {
    expect(Math.min(target.width, target.height), `Tippfläche ${target.id}`).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
    if (options.minTapCss !== undefined) {
      expect(Math.min(target.width, target.height) * factor, `Tippfläche ${target.id} in Bildschirmpixeln`).toBeGreaterThanOrEqual(
        options.minTapCss,
      );
    }
  }

  for (const info of textInfo) {
    expect(info.fontSize, `Schrift „${info.text}“`).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    if (options.minFontCss !== undefined) {
      expect(info.fontSize * factor, `Schrift „${info.text}“ in Bildschirmpixeln`).toBeGreaterThanOrEqual(options.minFontCss);
    }
    expect(inside(info.bounds, field), `„${info.text}“ liegt im Spielfeld`).toBe(true);
    const container = containers[info.container];
    expect(container, `Fläche ${info.container} für „${info.text}“`).toBeDefined();
    if (container !== undefined) {
      expect(inside(info.bounds, container), `„${info.text}“ liegt in ${info.container}`).toBe(true);
    }
  }

  for (let i = 0; i < textInfo.length; i++) {
    for (let j = i + 1; j < textInfo.length; j++) {
      const a = textInfo[i];
      const b = textInfo[j];
      if (a === undefined || b === undefined || a.container !== b.container) continue;
      expect(overlaps(a.bounds, b.bounds), `„${a.text}“ und „${b.text}“ überlappen in ${a.container}`).toBe(false);
    }
  }
}

/** Seite scrollt nicht. */
export async function expectNoScroll(page: Page): Promise<void> {
  const scrollable = await page.evaluate(
    () => document.documentElement.scrollHeight > window.innerHeight + 1 || document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(scrollable).toBe(false);
}

/** Öffnet von der Stufenwahl aus Jonas’ Pfad per echtem Tipp. */
export async function openPath(page: Page): Promise<void> {
  await waitForScene(page, 'start');
  await tapTarget(page, 'character:jonas');
  await waitForScene(page, 'path');
}

/** Öffnet das Overlay einer offenen Station per echtem Tipp. */
export async function openOverlay(page: Page, stationId: string): Promise<void> {
  await tapTarget(page, `station:${stationId}`);
  await page.waitForFunction((id) => window.__VQUEST__?.overlay?.stationId === id, stationId);
}

/** Wartet, bis das Overlay zu ist und die Stationen wieder bedienbar sind. */
export async function waitOverlayClosed(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const state = window.__VQUEST__;
    return (
      state?.scene === 'path' &&
      (state.overlay ?? null) === null &&
      state.nav?.pending === false &&
      state.targets?.some((t) => t.id.startsWith('station:')) === true
    );
  });
}

/** Seite vor dem Spiel, damit Zurück-Tests sehen, wohin das erste Zurück führt. */
export const PAGE_BEFORE = 'data:text/html,<title>vorher</title><p>vorher</p>';

export function station(state: VQuestTestState, id: string) {
  const found = state.stations?.find((s) => s.id === id);
  if (found === undefined) throw new Error(`Station ${id} fehlt`);
  return found;
}

/** Wartet auf eine Phase der Spielszene. */
export async function waitForPhase(page: Page, phase: 'playing' | 'card' | 'result' | 'error', timeout = 5_000): Promise<void> {
  await page.waitForFunction(
    (name) => {
      const state = window.__VQUEST__;
      return state?.scene === 'play' && state.play?.phase === name && state.nav?.pending === false && (state.targets?.length ?? 0) > 1;
    },
    phase,
    { timeout },
  );
}

/**
 * Vorschau: öffnet das Overlay der Station, startet über „Rahmen ausprobieren“ das Platzhalter-Spiel und
 * wählt den Knopf mit der Sternzahl. Wartet danach auf die erste Karte oder das Ergebnis.
 */
export async function playPlaceholder(page: Page, stars: 0 | 1 | 2 | 3, stationId = 'jonas-01'): Promise<void> {
  await openOverlay(page, stationId);
  await tapTarget(page, 'placeholder:try');
  await waitForScene(page, 'play');
  await waitForPhase(page, 'playing');
  await tapTarget(page, `placeholder:option:${stars}`);
  await page.waitForFunction(() => {
    const phase = window.__VQUEST__?.play?.phase;
    return (phase === 'card' || phase === 'result') && (window.__VQUEST__?.targets?.length ?? 0) > 1;
  });
}

/** Tippt sich durch alle Wissenskarten bis zum Ergebnis. */
export async function continueAfterCards(page: Page): Promise<void> {
  for (let i = 0; i < 10; i++) {
    if ((await hookState(page)).play?.phase !== 'card') break;
    const before = (await hookState(page)).card?.index;
    await tapTarget(page, 'card:next');
    await page.waitForFunction(
      (index) => {
        const state = window.__VQUEST__;
        return state?.play?.phase === 'result' || (state?.play?.phase === 'card' && state.card?.index !== index);
      },
      before,
    );
  }
  await waitForPhase(page, 'result');
}

/** Tippt auf „Weiter“ des Ergebnisses und wartet auf den Pfad. */
export async function continueToPath(page: Page): Promise<void> {
  await tapTarget(page, 'result:continue');
  await waitForScene(page, 'path');
}

/** Rechtecke schneiden sich. */
export function rectsOverlap(a: HookRect, b: HookRect): boolean {
  return overlaps(a, b);
}
