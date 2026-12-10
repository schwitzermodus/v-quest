import { expect, test, type Page } from '@playwright/test';
import type { QuizData } from '../../src/content';
import quizJson from '../../src/content/data/quizzes/jonas-05-first-week.json' with { type: 'json' };
import type { DialogueHookState, HiddenObjectHookState, PuzzleHookState, QuizHookState, ReactionHookState } from '../../src/minigames/host';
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
  /** Bereits gelesener Schnappschuss, z. B. von einer kurz sichtbaren Anzeige; sonst liest die Prüfung den Hook selbst. */
  readonly state?: VQuestTestState;
}

/**
 * Prüft den aktuellen Hook-Stand: Tippflächen ≥ 100, Schrift ≥ 32 Spielpixel, jeder Text im
 * Spielfeld und in seiner Fläche, keine Überlappung von Texten derselben Fläche; optional
 * Mindestgrößen in Bildschirmpixeln über den Canvas-Faktor.
 */
export async function expectLayoutOk(page: Page, options: LayoutOptions = {}): Promise<void> {
  const state = options.state ?? (await hookState(page));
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
      return (
        state?.scene === 'play' &&
        state.play?.phase === name &&
        state.nav?.pending === false &&
        // Zurück und Ton-Schalter stehen immer da; gewartet wird auf ein Ziel der Phase (Schaltflächen sind kurz gesperrt)
        (state.targets?.filter((t) => t.id !== 'back' && t.id !== 'audio:toggle').length ?? 0) > 0
      );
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
    return (phase === 'card' || phase === 'result') && (window.__VQUEST__?.targets?.filter((t) => t.id !== 'back' && t.id !== 'audio:toggle').length ?? 0) > 0;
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

// ---------------------------------------------------------------------------------------------
// Wocheneinkauf (Reaktion & Geschick)
// ---------------------------------------------------------------------------------------------

export type ReactionPhase = 'intro' | 'running' | 'paused' | 'over';

/** Reaktionsspiel aus einem Hook-Schnappschuss (`kind === 'reaction'`), sonst `undefined`. */
export function reactionOf(state: VQuestTestState): ReactionHookState | undefined {
  const game = state.play?.minigame;
  return game?.kind === 'reaction' ? game : undefined;
}

/** Aktueller Schnappschuss des Reaktionsspiels aus dem Hook. */
export async function reactionState(page: Page): Promise<ReactionHookState> {
  const state = (await hookState(page)).play?.minigame;
  if (state?.kind !== 'reaction') throw new Error('Kein Reaktionsspiel im Hook');
  return state;
}

/** Wartet auf eine Phase des Reaktionsspiels (Einführung: bis „Los geht’s!“ bedienbar ist). */
export async function waitForReactionPhase(page: Page, phase: ReactionPhase, timeout = 10_000): Promise<void> {
  await page.waitForFunction(
    (name) => {
      const state = window.__VQUEST__;
      const game = state?.play?.minigame;
      if (state?.scene !== 'play' || state.play?.phase !== 'playing' || game?.phase !== name) return false;
      if (state.nav?.pending !== false) return false;
      const targets = state.targets ?? [];
      if (name === 'intro') return targets.some((t) => t.id === 'reaction:start');
      if (name === 'running') return targets.some((t) => t.id === 'reaction:pause');
      if (name === 'paused') return targets.some((t) => t.id === 'reaction:resume');
      return true;
    },
    phase,
    { timeout },
  );
}

/**
 * Startet den Wocheneinkauf: Pfad → Station 1 (bzw. in der Vorschau Overlay → „Spiel starten“) →
 * Einführung → „Los geht’s!“. `goto: false`, wenn die Seite (etwa nach `seedSave`) schon geladen ist.
 */
export async function startReaction(
  page: Page,
  options: { readonly seed: number | string; readonly preview?: boolean; readonly goto?: boolean; readonly start?: boolean },
): Promise<void> {
  const url = options.preview === true ? `./?vorschau&seed=${options.seed}` : `./?seed=${options.seed}`;
  if (options.goto !== false) await page.goto(url);
  await openPath(page);
  if (options.preview === true) {
    await openOverlay(page, 'jonas-01');
    await tapTarget(page, 'overlay:play');
  } else {
    await tapTarget(page, 'station:jonas-01');
  }
  await waitForScene(page, 'play');
  await waitForReactionPhase(page, 'intro');
  if (options.start === false) return;
  await tapTarget(page, 'reaction:start');
  await waitForReactionPhase(page, 'running');
}

/** Vorhalt zwischen Rechnung im Browser und Ankunft des Tipps, zuletzt gemessen (Start 30 ms). */
let tapLeadMs = 30;
const CARD_MARGIN = 6;

interface ProductAim {
  readonly x: number;
  readonly y: number;
  readonly now: number;
}

/** Rechnet die Lage eines Kärtchens zum Tippzeitpunkt hoch; `null`, wenn es dann nicht ganz sichtbar ist. */
async function aimAt(page: Page, key: string): Promise<ProductAim | null> {
  return page.evaluate(
    ([itemKey, lead, margin]) => {
      const raw = window.__VQUEST__?.play?.minigame;
      const game = raw?.kind === 'reaction' ? raw : undefined;
      const item = game?.items.find((entry) => entry.key === itemKey);
      const canvas = document.querySelector('canvas');
      if (game === undefined || item === undefined || canvas === null || game.phase !== 'running' || item.state !== 'shelf') return null;
      const now = performance.now();
      const x = item.x - (game.speed * (now - game.publishedAt + lead)) / 1000;
      if (x < margin || x + item.width > 720 - margin) return null;
      const box = canvas.getBoundingClientRect();
      const factor = box.width / 720;
      return { x: box.left + (x + item.width / 2) * factor, y: box.top + (item.y + item.height / 2) * factor, now };
    },
    [key, tapLeadMs, CARD_MARGIN] as const,
  );
}

/** Zähler, an denen ein wirksamer Tipp zu erkennen ist. */
function tapSignature(game: ReactionHookState, key: string): string {
  const item = game.items.find((entry) => entry.key === key);
  return `${game.inCart}|${game.mistakes}|${game.failedPurchases}|${item?.state ?? 'gone'}`;
}

/**
 * Tippt echt auf ein vorbeiziehendes Produkt (Lage aus Hook-Zeitstempel und Tempo hochgerechnet),
 * nur solange es ganz sichtbar ist. Prüft über den Hook, ob der Tipp wirkte, und wiederholt einmal.
 * Liefert `true`, wenn der Tipp wirkte.
 */
export async function tapProduct(page: Page, key: string): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const before = await reactionState(page).catch(() => undefined);
    if (before === undefined || before.phase !== 'running') return false;
    const signature = tapSignature(before, key);
    const aim = await aimAt(page, key);
    if (aim === null) return false;
    await tapAt(page, { x: aim.x, y: aim.y });
    const arrived = await page.evaluate(() => performance.now());
    // Vorhalt: Hälfte der Zeit bis nach dem Tipp, in vernünftigen Grenzen
    tapLeadMs = Math.min(200, Math.max(10, (arrived - aim.now) / 2));
    const worked = await page
      .waitForFunction(
        ([itemKey, sig]) => {
          const raw = window.__VQUEST__?.play?.minigame;
          const game = raw?.kind === 'reaction' ? raw : undefined;
          if (game === undefined) return false;
          const item = game.items.find((entry) => entry.key === itemKey);
          return `${game.inCart}|${game.mistakes}|${game.failedPurchases}|${item?.state ?? 'gone'}` !== sig;
        },
        [key, signature] as const,
        { timeout: 1_000 },
      )
      .then(() => true)
      .catch(() => false);
    if (worked) return true;
  }
  return false;
}

export interface BotOptions {
  /** Höchstpreis der veganen Produkte, die der Bot nimmt. */
  readonly maxPrice: number;
  /** Einmal Whey-Pulver antippen. */
  readonly tapWhey?: boolean;
  /** Höchstens so viele Produkte in den Wagen. */
  readonly maxItems?: number;
}

/**
 * Tippt jedes passende Produkt (vegan bis `maxPrice`, optional einmal Whey), sobald es ganz sichtbar
 * ist, bis die Runde endet oder `maxItems` im Wagen liegen.
 */
export async function playReactionBot(page: Page, options: BotOptions): Promise<ReactionHookState> {
  const tried = new Set<string>();
  let tappedWhey = false;
  for (;;) {
    const game = await reactionState(page);
    if (game.phase === 'over') return game;
    if (options.maxItems !== undefined && game.inCart >= options.maxItems) return game;
    if (game.phase === 'running') {
      const now = await page.evaluate(() => performance.now());
      const candidates = game.items
        .filter((item) => item.state === 'shelf' && !tried.has(item.key))
        .filter((item) => (item.vegan && item.price <= options.maxPrice) || (options.tapWhey === true && !tappedWhey && item.productId === 'whey'))
        .map((item) => ({ item, x: item.x - (game.speed * (now - game.publishedAt)) / 1000 }))
        .filter(({ item, x }) => x >= CARD_MARGIN && x + item.width <= 720 - CARD_MARGIN - 20)
        .sort((a, b) => a.x - b.x);
      const next = candidates[0];
      if (next !== undefined) {
        tried.add(next.item.key);
        const worked = await tapProduct(page, next.item.key);
        if (worked && next.item.productId === 'whey') tappedWhey = true;
        if (!worked && next.item.productId === 'whey') tried.delete(next.item.key);
        continue;
      }
    }
    await page.waitForTimeout(40);
  }
}

// ---------------------------------------------------------------------------------------------
// Das Kleingedruckte (Such- & Wimmelbild)
// ---------------------------------------------------------------------------------------------

export type HiddenPhase = HiddenObjectHookState['phase'];

/** Kleingedrucktes aus einem Hook-Schnappschuss (`kind === 'hidden-object'`), sonst `undefined`. */
export function hiddenOf(state: VQuestTestState): HiddenObjectHookState | undefined {
  const game = state.play?.minigame;
  return game?.kind === 'hidden-object' ? game : undefined;
}

/** Aktueller Schnappschuss des Kleingedruckten aus dem Hook. */
export async function hiddenState(page: Page): Promise<HiddenObjectHookState> {
  const game = hiddenOf(await hookState(page));
  if (game === undefined) throw new Error('Kein Kleingedrucktes im Hook');
  return game;
}

/** Bedingungen für einen Schnappschuss des Kleingedruckten (alle optional). */
export interface HiddenWait {
  readonly phase?: HiddenPhase;
  readonly listIndex?: number;
  readonly hint?: HiddenObjectHookState['hint'];
  /** Meldung frühestens zu diesem `performance.now()` (etwa nach dem Wackeln). */
  readonly publishedAfter?: number;
  readonly found?: number;
  readonly mistakes?: number;
}

/**
 * Wartet auf einen Schnappschuss, der alle Bedingungen erfüllt, und liefert genau diesen ganzen
 * Hook-Stand atomar (JSON im Browser gelesen), damit Layout-Prüfungen am selben Bild messen.
 * Für `intro`/`running`/`paused` wartet es zusätzlich, bis die passende Schaltfläche bedienbar ist.
 */
export async function waitForHidden(page: Page, wait: HiddenWait, timeout = 15_000): Promise<VQuestTestState> {
  const handle = await page.waitForFunction(
    (w) => {
      const state = window.__VQUEST__;
      const game = state?.play?.minigame;
      if (state?.scene !== 'play' || state.play?.phase !== 'playing' || game?.kind !== 'hidden-object') return false;
      if (state.nav?.pending !== false) return false;
      if (w.phase !== undefined && game.phase !== w.phase) return false;
      if (w.listIndex !== undefined && game.listIndex !== w.listIndex) return false;
      if (w.hint !== undefined && game.hint !== w.hint) return false;
      if (w.publishedAfter !== undefined && game.publishedAt < w.publishedAfter) return false;
      if (w.found !== undefined && game.found !== w.found) return false;
      if (w.mistakes !== undefined && game.mistakes !== w.mistakes) return false;
      const targets = state.targets ?? [];
      const has = (id: string): boolean => targets.some((t) => t.id === id);
      if (game.phase === 'intro' && !has('hidden:start')) return false;
      if (game.phase === 'running' && !(has('hidden:pause') && has('hidden:next'))) return false;
      if (game.phase === 'paused' && !has('hidden:resume')) return false;
      return JSON.stringify(state);
    },
    wait,
    { timeout, polling: 50 },
  );
  return JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
}

/** Wartet auf eine Phase des Kleingedruckten. */
export async function waitForHiddenPhase(page: Page, phase: HiddenPhase, timeout = 15_000): Promise<HiddenObjectHookState> {
  const state = await waitForHidden(page, { phase }, timeout);
  const game = hiddenOf(state);
  if (game === undefined) throw new Error('Kein Kleingedrucktes im Hook');
  return game;
}

/**
 * Startet das Kleingedruckte. Ohne Vorschau mit gespeichertem Spielstand (Station 1: 1 Stern,
 * Lebenswerte nach `lifeValues`) → Pfad → Station 2; in der Vorschau Station 1 per 1-Stern-Knopf
 * freischalten → Overlay von Station 2 → „Spiel starten“. Endet in der Einführung oder (mit
 * `start`) in der ersten laufenden Liste.
 */
export async function startHiddenObject(
  page: Page,
  options: {
    readonly seed?: number;
    readonly preview?: boolean;
    readonly start?: boolean;
    readonly lifeValues?: { readonly relationships: number; readonly budget: number; readonly serenity: number };
  } = {},
): Promise<void> {
  const query = options.seed === undefined ? '' : `seed=${options.seed}`;
  if (options.preview === true) {
    await page.goto(`./?vorschau${query === '' ? '' : `&${query}`}`);
    await openPath(page);
    await openOverlay(page, 'jonas-01');
    await tapTarget(page, 'preview:1');
    await waitOverlayClosed(page);
    await openOverlay(page, 'jonas-02');
    await tapTarget(page, 'overlay:play');
  } else {
    const lifeValues = options.lifeValues ?? { relationships: 50, budget: 50, serenity: 50 };
    await seedSave(page, { jonas: { lifeValues, stars: { 'jonas-01': 1 } } }, query === '' ? './' : `./?${query}`);
    await openPath(page);
    await tapTarget(page, 'station:jonas-02');
  }
  await waitForScene(page, 'play');
  await waitForHiddenPhase(page, 'intro');
  if (options.start !== true) return;
  await tapTarget(page, 'hidden:start');
  await waitForHiddenPhase(page, 'running');
}

/** Tippt das Feld `index` an und wartet, bis der Hook den Tipp zeigt (Zustand nicht mehr offen). */
export async function tapChip(page: Page, index: number): Promise<VQuestTestState> {
  const before = await hiddenState(page);
  await tapTarget(page, `hidden:chip:${index}`);
  const handle = await page.waitForFunction(
    ([i, list]) => {
      const game = window.__VQUEST__?.play?.minigame;
      if (game?.kind !== 'hidden-object' || game.listIndex !== list) return false;
      const chip = game.chips.find((c) => c.index === i);
      return chip !== undefined && chip.state !== 'open' ? JSON.stringify(window.__VQUEST__) : false;
    },
    [index, before.listIndex] as const,
    { timeout: 10_000, polling: 50 },
  );
  return JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
}

/**
 * Bot nach Hook: tippt je Liste die als tierisch gemeldeten Felder außer `skip`, dazu die Felder
 * aus `tapNotAnimal`, wartet je Tipp auf den passenden Hinweis, blättert und wartet ein Aufdecken ab.
 * Endet, wenn die Runde vorbei ist.
 */
export async function playHiddenBot(
  page: Page,
  options: { readonly skip?: readonly string[]; readonly tapNotAnimal?: readonly string[] } = {},
): Promise<HiddenObjectHookState> {
  for (let guard = 0; guard < 20; guard++) {
    const game = await hiddenState(page);
    if (game.phase === 'over') return game;
    if (game.phase !== 'running') {
      await waitForHidden(page, { phase: 'running' }).catch(() => undefined);
      continue;
    }
    for (const chip of game.chips) {
      const wanted = chip.animal ? !(options.skip ?? []).includes(chip.ingredientId) : (options.tapNotAnimal ?? []).includes(chip.ingredientId);
      if (!wanted || chip.state !== 'open') continue;
      await tapChip(page, chip.index);
      await waitForHidden(page, { listIndex: game.listIndex, hint: chip.animal ? 'found' : 'notAnimal' });
    }
    await tapTarget(page, 'hidden:next');
    await page.waitForFunction(
      (list) => {
        const g = window.__VQUEST__?.play?.minigame;
        return g?.kind === 'hidden-object' && (g.phase === 'over' || g.listIndex > list);
      },
      game.listIndex,
      { timeout: 15_000 },
    );
  }
  throw new Error('Bot kam nicht ans Ende der Runde');
}

// ---------------------------------------------------------------------------------------------
// Kuchen ohne Ei (Puzzle & Kombinieren)
// ---------------------------------------------------------------------------------------------

/** Backspiel aus einem Hook-Schnappschuss (`kind === 'puzzle'`), sonst `undefined`. */
export function puzzleOf(state: VQuestTestState): PuzzleHookState | undefined {
  const game = state.play?.minigame;
  return game?.kind === 'puzzle' ? game : undefined;
}

/** Bedingungen für einen Schnappschuss des Backspiels (alle optional). */
export interface PuzzleWait {
  readonly phase?: PuzzleHookState['phase'];
  readonly stepIndex?: number;
  readonly hint?: PuzzleHookState['hint'];
  readonly mistakes?: number;
  /** Meldung frühestens zu diesem `performance.now()` (etwa nach dem Wackeln). */
  readonly publishedAfter?: number;
}

/**
 * Wartet auf einen Schnappschuss, der alle Bedingungen erfüllt, und liefert genau diesen ganzen
 * Hook-Stand atomar. In `picking` wartet es zusätzlich, bis die Felder bedienbar sind (`ready`).
 */
export async function waitForPuzzle(page: Page, wait: PuzzleWait, timeout = 10_000): Promise<VQuestTestState> {
  const handle = await page.waitForFunction(
    (w) => {
      const state = window.__VQUEST__;
      const game = state?.play?.minigame;
      if (state?.scene !== 'play' || state.play?.phase !== 'playing' || game?.kind !== 'puzzle') return false;
      if (state.nav?.pending !== false) return false;
      if (w.phase !== undefined && game.phase !== w.phase) return false;
      if (w.stepIndex !== undefined && game.stepIndex !== w.stepIndex) return false;
      if (w.hint !== undefined && game.hint !== w.hint) return false;
      if (w.mistakes !== undefined && game.mistakes !== w.mistakes) return false;
      if (w.publishedAfter !== undefined && game.publishedAt < w.publishedAfter) return false;
      const targets = state.targets ?? [];
      if (game.phase === 'intro' && !targets.some((t) => t.id === 'puzzle:start')) return false;
      if (game.phase === 'picking' && (!game.ready || !targets.some((t) => t.id.startsWith('puzzle:tile:')))) return false;
      return JSON.stringify(state);
    },
    wait,
    { timeout, polling: 50 },
  );
  return JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
}

/** Aktueller Schnappschuss des Backspiels aus dem Hook. */
export async function puzzleState(page: Page): Promise<PuzzleHookState> {
  const game = puzzleOf(await hookState(page));
  if (game === undefined) throw new Error('Kein Backspiel im Hook');
  return game;
}

/**
 * Startet das Backspiel. Ohne Vorschau mit gespeichertem Spielstand (Station 1 und 2: je 1 Stern,
 * Lebenswerte nach `lifeValues`) → Pfad → Station 3; in der Vorschau Station 1 und 2 per
 * 1-Stern-Knopf freischalten → Overlay von Station 3 → „Spiel starten“. Endet in der Einführung
 * oder (mit `start`) im ersten Schritt.
 */
export async function startPuzzle(
  page: Page,
  options: {
    readonly seed?: number;
    readonly preview?: boolean;
    readonly start?: boolean;
    readonly lifeValues?: { readonly relationships: number; readonly budget: number; readonly serenity: number };
  } = {},
): Promise<void> {
  const query = options.seed === undefined ? '' : `seed=${options.seed}`;
  if (options.preview === true) {
    await page.goto(`./?vorschau${query === '' ? '' : `&${query}`}`);
    await openPath(page);
    for (const id of ['jonas-01', 'jonas-02']) {
      await openOverlay(page, id);
      await tapTarget(page, 'preview:1');
      await waitOverlayClosed(page);
    }
    await openOverlay(page, 'jonas-03');
    await tapTarget(page, 'overlay:play');
  } else {
    const lifeValues = options.lifeValues ?? { relationships: 50, budget: 50, serenity: 50 };
    await seedSave(page, { jonas: { lifeValues, stars: { 'jonas-01': 1, 'jonas-02': 1 } } }, query === '' ? './' : `./?${query}`);
    await openPath(page);
    await tapTarget(page, 'station:jonas-03');
  }
  await waitForScene(page, 'play');
  await waitForPuzzle(page, { phase: 'intro' });
  if (options.start !== true) return;
  await tapTarget(page, 'puzzle:start');
  await waitForPuzzle(page, { phase: 'picking', stepIndex: 0 });
}

/** Tippt das Feld der Zutat `optionId` an und wartet auf den Hinweis des Tipps; liefert diesen Hook-Stand. */
export async function tapPuzzleOption(
  page: Page,
  optionId: string,
  expected: NonNullable<PuzzleHookState['hint']> | 'end',
): Promise<VQuestTestState> {
  const before = await puzzleState(page);
  const tile = before.tiles.find((entry) => entry.optionId === optionId);
  if (tile === undefined) throw new Error(`Zutat ${optionId} nicht im Schritt ${before.slotId}`);
  const since = await page.evaluate(() => performance.now());
  await tapTarget(page, `puzzle:tile:${tile.index}`);
  if (expected === 'end') return waitForPuzzle(page, { phase: 'done', publishedAfter: since });
  if (expected === 'fit') return waitForPuzzle(page, { stepIndex: before.stepIndex + 1, publishedAfter: since });
  return waitForPuzzle(page, { stepIndex: before.stepIndex, hint: expected, publishedAfter: since });
}

// ---------------------------------------------------------------------------------------------
// Sonntagsessen bei Mias Eltern (Dialog-Duell)
// ---------------------------------------------------------------------------------------------

/** Dialog-Duell aus einem Hook-Schnappschuss (`kind === 'dialogue'`), sonst `undefined`. */
export function dialogueOf(state: VQuestTestState): DialogueHookState | undefined {
  const game = state.play?.minigame;
  return game?.kind === 'dialogue' ? game : undefined;
}

/** Aktueller Schnappschuss des Dialog-Duells aus dem Hook. */
export async function dialogueState(page: Page): Promise<DialogueHookState> {
  const game = dialogueOf(await hookState(page));
  if (game === undefined) throw new Error('Kein Dialog-Duell im Hook');
  return game;
}

/** Bedingungen für einen Schnappschuss des Dialog-Duells (alle optional). */
export interface DialogueWait {
  readonly phase?: DialogueHookState['phase'];
  readonly roundNumber?: number;
  readonly reaction?: DialogueHookState['reaction'];
  /** Meldung frühestens zu diesem `performance.now()`. */
  readonly publishedAfter?: number;
}

/**
 * Wartet auf einen Schnappschuss, der alle Bedingungen erfüllt, und liefert genau diesen ganzen
 * Hook-Stand atomar. Wartet je Phase zusätzlich auf die passende bedienbare Schaltfläche.
 */
export async function waitForDialogue(page: Page, wait: DialogueWait, timeout = 10_000): Promise<VQuestTestState> {
  const handle = await page.waitForFunction(
    (w) => {
      const state = window.__VQUEST__;
      const game = state?.play?.minigame;
      if (state?.scene !== 'play' || state.play?.phase !== 'playing' || game?.kind !== 'dialogue') return false;
      if (state.nav?.pending !== false) return false;
      if (w.phase !== undefined && game.phase !== w.phase) return false;
      if (w.roundNumber !== undefined && game.roundNumber !== w.roundNumber) return false;
      if (w.reaction !== undefined && game.reaction !== w.reaction) return false;
      if (w.publishedAfter !== undefined && game.publishedAt < w.publishedAfter) return false;
      const targets = state.targets ?? [];
      const has = (id: string): boolean => targets.some((t) => t.id === id);
      if (game.phase === 'intro' && !has('dialogue:start')) return false;
      if (game.phase === 'asking' && !(has('dialogue:pause') && targets.filter((t) => t.id.startsWith('dialogue:answer:')).length === 3)) return false;
      if (game.phase === 'reacting' && !has('dialogue:next')) return false;
      if (game.phase === 'paused' && !has('dialogue:resume')) return false;
      return JSON.stringify(state);
    },
    wait,
    { timeout, polling: 50 },
  );
  return JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
}

/**
 * Startet das Dialog-Duell. Ohne Vorschau mit gespeichertem Spielstand (Station 1 bis 3: je 1 Stern,
 * Lebenswerte nach `lifeValues`) → Pfad → Station 4; in der Vorschau Station 1 bis 3 per
 * 1-Stern-Knopf freischalten → Overlay von Station 4 → „Spiel starten“. Endet in der Einführung
 * oder (mit `start`) in der ersten offenen Runde.
 */
export async function startDialogue(
  page: Page,
  options: {
    readonly seed?: number;
    readonly preview?: boolean;
    readonly start?: boolean;
    readonly lifeValues?: { readonly relationships: number; readonly budget: number; readonly serenity: number };
  } = {},
): Promise<void> {
  const query = options.seed === undefined ? '' : `seed=${options.seed}`;
  if (options.preview === true) {
    await page.goto(`./?vorschau${query === '' ? '' : `&${query}`}`);
    await openPath(page);
    for (const id of ['jonas-01', 'jonas-02', 'jonas-03']) {
      await openOverlay(page, id);
      await tapTarget(page, 'preview:1');
      await waitOverlayClosed(page);
    }
    await openOverlay(page, 'jonas-04');
    await tapTarget(page, 'overlay:play');
  } else {
    const lifeValues = options.lifeValues ?? { relationships: 50, budget: 50, serenity: 50 };
    await seedSave(
      page,
      { jonas: { lifeValues, stars: { 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1 } } },
      query === '' ? './' : `./?${query}`,
    );
    await openPath(page);
    await tapTarget(page, 'station:jonas-04');
  }
  await waitForScene(page, 'play');
  await waitForDialogue(page, { phase: 'intro' });
  if (options.start !== true) return;
  await tapTarget(page, 'dialogue:start');
  await waitForDialogue(page, { phase: 'asking', roundNumber: 1 });
}

/** Tippt in der offenen Runde die Antwort mit dem genannten `moodChange` an und wartet auf die Reaktion. */
export async function tapDialogueAnswer(page: Page, moodChange: number): Promise<VQuestTestState> {
  const before = await dialogueState(page);
  const field = before.answers.find((entry) => entry.moodChange === moodChange);
  if (field === undefined) throw new Error(`Keine Antwort mit ${moodChange} in Runde ${before.roundNumber}`);
  await tapTarget(page, `dialogue:answer:${field.index}`);
  return waitForDialogue(page, { phase: 'reacting', roundNumber: before.roundNumber, reaction: 'answer' });
}

/** Tippt „Weiter“ nach einer Reaktion und wartet auf die nächste offene Runde bzw. das Ende. */
export async function tapDialogueNext(page: Page): Promise<VQuestTestState> {
  const before = await dialogueState(page);
  await tapTarget(page, 'dialogue:next');
  if (before.roundNumber >= before.roundCount) return waitForDialogue(page, { phase: 'done' });
  return waitForDialogue(page, { phase: 'asking', roundNumber: before.roundNumber + 1 });
}

// ---------------------------------------------------------------------------------------------
// Quiz-Station „Die erste Woche“
// ---------------------------------------------------------------------------------------------

/** Quiz-Datensatz von Station 5; daraus bestimmen die Tests die richtigen Schlüssel (design.md, Entscheidung 6). */
export const QUIZ = quizJson as QuizData;

/**
 * Vorschau mit offener Station 5: Station 1 bis 4 per 1-Stern-Knopf freischalten, danach Pfad
 * (ohne offenes Overlay). Mit `before` liegt eine fremde Seite davor im Verlauf.
 */
export async function openPreviewPathWithStation5(page: Page, options: { readonly before?: boolean; readonly seed?: number } = {}): Promise<void> {
  if (options.before === true) await page.goto(PAGE_BEFORE);
  await page.goto(options.seed === undefined ? './?vorschau' : `./?vorschau&seed=${options.seed}`);
  await openPath(page);
  for (const id of ['jonas-01', 'jonas-02', 'jonas-03', 'jonas-04']) {
    await openOverlay(page, id);
    await tapTarget(page, 'preview:1');
    await waitOverlayClosed(page);
  }
}

export function quizOf(state: VQuestTestState): QuizHookState | undefined {
  const game = state.play?.minigame;
  return game?.kind === 'quiz' ? game : undefined;
}

export async function quizState(page: Page): Promise<QuizHookState> {
  const game = quizOf(await hookState(page));
  if (game === undefined) throw new Error('Keine Quiz-Station im Hook');
  return game;
}

/** Bedingungen für einen Schnappschuss der Quiz-Station (alle optional). */
export interface QuizWait {
  readonly phase?: QuizHookState['phase'];
  readonly questionNumber?: number;
  readonly paused?: boolean;
  /** Anzahl gebildeter Paare (Zuordnen). */
  readonly pairs?: number;
}

/** Wartet atomar auf einen passenden Schnappschuss samt bedienbarer Schaltfläche der Phase. */
export async function waitForQuiz(page: Page, wait: QuizWait, timeout = 10_000): Promise<VQuestTestState> {
  const handle = await page.waitForFunction(
    (w) => {
      const state = window.__VQUEST__;
      const game = state?.play?.minigame;
      if (state?.scene !== 'play' || state.play?.phase !== 'playing' || game?.kind !== 'quiz') return false;
      if (state.nav?.pending !== false) return false;
      if (w.phase !== undefined && game.phase !== w.phase) return false;
      if (w.questionNumber !== undefined && game.questionNumber !== w.questionNumber) return false;
      if (w.paused !== undefined && game.paused !== w.paused) return false;
      if (w.pairs !== undefined && game.fields.filter((f) => f.pairedWith !== null).length !== w.pairs) return false;
      const targets = state.targets ?? [];
      const has = (id: string): boolean => targets.some((t) => t.id === id);
      if (game.phase === 'intro' && !has('quiz:start')) return false;
      if (game.phase === 'asking' && !game.paused && !(has('quiz:pause') && game.fields.length > 0 && game.fields.every((f) => has(f.id)))) return false;
      if (game.phase === 'feedback' && !has('quiz:next')) return false;
      if (game.paused && !has('quiz:resume')) return false;
      return JSON.stringify(state);
    },
    wait,
    { timeout, polling: 50 },
  );
  return JSON.parse((await handle.jsonValue()) as string) as VQuestTestState;
}

/**
 * Startet die Quiz-Station. Ohne Vorschau mit gespeichertem Spielstand (Station 1 bis 4: je 1 Stern)
 * → Pfad → Station 5; in der Vorschau Station 1 bis 4 freischalten → „Bereit?“ → „Spiel starten“.
 * Endet in der Einführung oder (mit `start`) bei Frage 1.
 */
export async function startQuiz(
  page: Page,
  options: { readonly seed?: number; readonly preview?: boolean; readonly start?: boolean; readonly seenCards?: readonly string[] } = {},
): Promise<void> {
  if (options.preview === true) {
    await openPreviewPathWithStation5(page, { seed: options.seed });
    await openOverlay(page, 'jonas-05');
    await tapTarget(page, 'overlay:play');
  } else {
    const query = options.seed === undefined ? './' : `./?seed=${options.seed}`;
    await seedSave(
      page,
      { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1, 'jonas-04': 1 } } },
      query,
      options.seenCards,
    );
    await openPath(page);
    await tapTarget(page, 'station:jonas-05');
  }
  await waitForScene(page, 'play');
  await waitForQuiz(page, { phase: 'intro' });
  if (options.start !== true) return;
  await tapTarget(page, 'quiz:start');
  await waitForQuiz(page, { phase: 'asking', questionNumber: 1 });
}

/** Ziel-ID des Feldes mit Textschlüssel `key` (optional nur links bzw. rechts) aus dem Hook. */
export function quizFieldId(game: QuizHookState, key: string, side?: 'left' | 'right'): string {
  const field = game.fields.find((f) => f.key === key && (side === undefined || f.id.startsWith(`quiz:${side}:`)));
  if (field === undefined) throw new Error(`Kein Feld mit Schlüssel ${key}`);
  return field.id;
}

/**
 * Beantwortet die offene Frage richtig oder falsch: richtige Schlüssel aus `QUIZ`, Felder über ihren
 * `key` im Hook (nie feste Plätze). Falsch = ein Feld ohne richtigen Schlüssel bzw. Paare um eins
 * verschoben. Wartet auf die Rückmeldung.
 */
export async function answerQuiz(page: Page, right: boolean): Promise<VQuestTestState> {
  const game = await quizState(page);
  const question = QUIZ.questions[game.questionNumber - 1];
  if (question === undefined || game.phase !== 'asking') throw new Error('Keine offene Frage');
  if (question.format === 'multiple-choice') {
    const correctKey = question.optionKeys[question.correctIndex] ?? '';
    const field = right ? quizFieldId(game, correctKey) : game.fields.find((f) => f.key !== correctKey)?.id;
    if (field === undefined) throw new Error('Kein falsches Feld');
    await tapTarget(page, field);
  } else if (question.format === 'true-false') {
    await tapTarget(page, right === question.correct ? 'quiz:true' : 'quiz:false');
  } else {
    const n = question.pairs.length;
    for (let index = 0; index < n; index++) {
      const pair = question.pairs[index];
      const partner = question.pairs[right ? index : (index + 1) % n];
      if (pair === undefined || partner === undefined) throw new Error('Paar fehlt');
      const current = await quizState(page);
      await tapTarget(page, quizFieldId(current, pair.leftKey, 'left'));
      await tapTarget(page, quizFieldId(current, partner.rightKey, 'right'));
      await waitForQuiz(page, { phase: 'asking', questionNumber: game.questionNumber, pairs: index + 1 });
    }
    await tapTarget(page, 'quiz:check');
  }
  return waitForQuiz(page, { phase: 'feedback', questionNumber: game.questionNumber });
}

/** „Weiter“ nach der Rückmeldung; wartet auf die nächste Frage bzw. das Ende. */
export async function quizNext(page: Page): Promise<VQuestTestState> {
  const before = await quizState(page);
  await tapTarget(page, 'quiz:next');
  if (before.questionNumber >= before.questionCount) return waitForQuiz(page, { phase: 'over' });
  return waitForQuiz(page, { phase: 'asking', questionNumber: before.questionNumber + 1 });
}
