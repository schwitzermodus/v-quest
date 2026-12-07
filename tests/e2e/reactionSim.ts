// Simulation des Wocheneinkaufs ohne Browser: wählt Startwerte für E2E-Tests vorab aus, damit kein
// Test an einer zufällig gewählten Zahl hängt (design.md, Entscheidung 7). Nutzt dieselben Regeln wie
// das Spiel (rules.ts, Phaser-frei, ohne Laufzeit-Import aus src/content) und die echten Leveldaten.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { LevelData } from '../../src/content';
import type { LifeValues } from '../../src/core';
import {
  advance,
  CARD_WIDTH,
  createConfig,
  createRound,
  FIELD_RIGHT,
  itemRect,
  start,
  tap,
  type ReactionState,
} from '../../src/minigames/reaction/rules';

const LEVEL_FILE = fileURLToPath(new URL('../../src/content/data/levels/jonas-01.json', import.meta.url));
export const JONAS_01: LevelData = JSON.parse(readFileSync(LEVEL_FILE, 'utf8')) as LevelData;

export const NEW_LIFE_VALUES: LifeValues = Object.freeze({ relationships: 50, budget: 50, serenity: 50 });
const FRAME_MS = 1000 / 60;
/** Der Bot tippt erst, wenn das Kärtchen so weit ganz im Feld liegt (wie der E2E-Bot). */
const VISIBLE_MARGIN = 20;

export interface BotOptions {
  /** Höchstpreis veganer Produkte, die der Bot nimmt. */
  readonly maxPrice: number;
  /** Einmal Whey-Pulver antippen (Fehlgriff mit Karte). */
  readonly tapWhey?: boolean;
  /** Höchstens so viele Produkte in den Wagen, danach nichts mehr antippen. */
  readonly maxItems?: number;
  /** Indizes passender Produkte (in der Reihenfolge des Erscheinens), die der Bot verpasst. */
  readonly skip?: ReadonlySet<number>;
  /** Simulation endet spätestens nach so viel Spielzeit (Standard: Rundenende). */
  readonly untilMs?: number;
}

export interface BotRun {
  readonly state: ReactionState;
  /** Spielzeit, zu der die Liste voll war, sonst `null`. */
  readonly fullAtMs: number | null;
  /** Position (ab 0) des ersten Whey-Pulvers unter allen erschienenen Produkten, sonst `null`. */
  readonly wheyIndex: number | null;
  /** Spielzeit, zu der jede Produkt-ID mindestens einmal ganz sichtbar war, sonst `null`. */
  readonly allSeenAtMs: number | null;
}

function product(state: ReactionState, productId: string) {
  return state.config.products.find((entry) => entry.id === productId);
}

/** Spielt eine Runde mit Bot-Strategie wie `playReactionBot` im Browser. */
export function simulateBot(seed: number, lifeValues: LifeValues, options: BotOptions): BotRun {
  let state = start(createRound(createConfig(JONAS_01, lifeValues), seed));
  const eligibleOrder = new Map<string, number>();
  const seenIds = new Set<string>();
  const allIds = new Set(state.config.products.map((entry) => entry.id));
  let tappedWhey = false;
  let fullAtMs: number | null = null;
  let wheyIndex: number | null = null;
  let allSeenAtMs: number | null = null;
  const until = options.untilMs ?? Number.POSITIVE_INFINITY;

  while (state.phase === 'running' && state.elapsedMs < until) {
    const step = advance(state, FRAME_MS);
    state = step.state;
    for (const event of step.events) {
      if (event.type !== 'spawn') continue;
      const item = state.items.find((entry) => entry.key === event.key);
      if (item?.productId === 'whey' && wheyIndex === null) wheyIndex = Number(event.key.slice(1)) - 1;
    }
    if (state.phase !== 'running') break;
    for (const item of state.items) {
      if (item.state !== 'shelf') continue;
      const rect = itemRect(state, item);
      const visible = rect.x >= 0 && rect.x + CARD_WIDTH <= FIELD_RIGHT - VISIBLE_MARGIN;
      if (!visible) continue;
      seenIds.add(item.productId);
      const info = product(state, item.productId);
      if (info === undefined) continue;
      const wantWhey = options.tapWhey === true && !tappedWhey && info.id === 'whey';
      const wantVegan = info.vegan && info.price <= options.maxPrice;
      if (!wantWhey && !wantVegan) continue;
      if (wantVegan && !eligibleOrder.has(item.key)) eligibleOrder.set(item.key, eligibleOrder.size);
      if (wantVegan && options.skip?.has(eligibleOrder.get(item.key) ?? -1) === true) continue;
      if (wantVegan && options.maxItems !== undefined && state.inCart >= options.maxItems) continue;
      const result = tap(state, rect.x + rect.width / 2, rect.y + rect.height / 2);
      state = result.state;
      if (wantWhey) tappedWhey = true;
      if (state.phase !== 'running') break;
    }
    if (allSeenAtMs === null && [...allIds].every((id) => seenIds.has(id))) allSeenAtMs = state.elapsedMs;
    if (fullAtMs === null && state.endReason === 'goal') fullAtMs = state.elapsedMs;
  }
  if (fullAtMs === null && state.endReason === 'goal') fullAtMs = state.elapsedMs;
  return { state, fullAtMs, wheyIndex, allSeenAtMs };
}

/** Erster Startwert ab 1, der `predicate` erfüllt. */
export function findSeed(predicate: (seed: number) => boolean, maxSeed = 5000): number {
  for (let seed = 1; seed <= maxSeed; seed++) if (predicate(seed)) return seed;
  throw new Error('Kein passender Startwert gefunden');
}

/** Varianten mit zwei verpassten passenden Produkten (Spielraum für Verzögerungen im Browser). */
const SKIP_VARIANTS: ReadonlyArray<ReadonlySet<number>> = [
  new Set([0, 1]),
  new Set([2, 6]),
  new Set([4, 9]),
  new Set([8, 13]),
];

/**
 * Bot nur ≤ 2 € füllt die Liste in ≤ 60 s mit ≥ 5 € Rest, auch wenn er zwei passende Produkte
 * verpasst. `tapWhey`: zusätzlich einmal Whey-Pulver, und zwar unter den ersten 6 Produkten.
 */
export function fullListSeed(lifeValues: LifeValues, options: { readonly tapWhey?: boolean } = {}): number {
  return findSeed((seed) => {
    const ok = (skip?: ReadonlySet<number>): boolean => {
      const run = simulateBot(seed, lifeValues, { maxPrice: 2, tapWhey: options.tapWhey, skip });
      if (options.tapWhey === true && (run.wheyIndex === null || run.wheyIndex >= 6)) return false;
      return run.fullAtMs !== null && run.fullAtMs <= 60_000 && run.state.moneyLeft >= 5 && run.state.failedPurchases === 0;
    };
    return ok() && SKIP_VARIANTS.every((skip) => ok(skip));
  });
}

/** Jede Produkt-ID ist in ≤ 55 s Spielzeit mindestens einmal ganz sichtbar (ohne Tipps). */
export function allProductsSeed(lifeValues: LifeValues = NEW_LIFE_VALUES): number {
  return findSeed((seed) => {
    const run = simulateBot(seed, lifeValues, { maxPrice: 0, untilMs: 55_000 });
    return run.allSeenAtMs !== null && run.allSeenAtMs <= 55_000;
  });
}

/** Whey-Pulver kommt unter den ersten 6 Produkten. */
export function earlyWheySeed(lifeValues: LifeValues = NEW_LIFE_VALUES): number {
  return findSeed((seed) => {
    const run = simulateBot(seed, lifeValues, { maxPrice: 0, untilMs: 10_000 });
    return run.wheyIndex !== null && run.wheyIndex < 6;
  });
}
