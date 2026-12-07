// Regeln von Reaktion & Geschick („Der große Wocheneinkauf“) als Zustandsmaschine mit simulierter
// Zeit, frei von Phaser. Jede Funktion liefert eine neue Kopie des Zustands.
// Nur `import type` aus src/content: Dort steht `import.meta.glob`, das ohne Vite nicht läuft. So
// laufen die Regeln auch in Vitest und in Playwright-Hilfen (Simulation zur Wahl des Startwerts).
import type { LevelData, ReactionProduct } from '../../content';
import type { LifeValueChanges, LifeValues, Stars } from '../../core';
import type { MinigameResult } from '../types';
import { nextRandom } from './random';

// ---------------------------------------------------------------------------------------------
// Mechanik-Konstanten (Werte des Levels stehen in den Leveldaten)
// ---------------------------------------------------------------------------------------------

/** Grundtempo in Spielpixeln je Sekunde bei Tempo-Faktor 1. */
export const BASE_SPEED = 170;
/** Grundtakt zwischen zwei neuen Produkten in Millisekunden bei Tempo-Faktor 1. */
export const BASE_SPAWN_INTERVAL_MS = 1400;
/** Wahrscheinlichkeit, dass ein neues Produkt vegan ist. */
export const VEGAN_CHANCE = 0.65;
/** Ein Bild bringt die Runde höchstens so weit (Ruckler überspringen kein Produkt). */
export const MAX_STEP_MS = 100;
/** Tempo-Faktor aus Gelassenheit: 1,1 − 0,2 × Gelassenheit / 100. */
export const TEMPO_FACTOR_BASE = 1.1;
export const TEMPO_FACTOR_SLOPE = 0.2;
/** Spielgeld: Grundgeld + 1 € je volle 10 Punkte Budget. */
export const BUDGET_PER_EURO = 10;
/** Lebenswert-Änderung je Regel. */
export const LIFE_VALUE_STEP = 5;
/** Budget +5 nur mit mindestens so viel Rest bei voller Liste. */
export const CLEVER_REST_MONEY = 3;
/** Gelassenheit −5 ab so vielen Fehlgriffen. */
export const MANY_MISTAKES = 3;
/** Ein Fehlgriff zählt bei der Punktzahl doppelt. */
export const MISTAKE_WEIGHT = 2;
/** Kärtchen eines Produkts (Tippfläche) in Spielpixeln. */
export const CARD_WIDTH = 230;
export const CARD_HEIGHT = 170;
/** Spielfeld waagerecht. */
export const FIELD_LEFT = 0;
export const FIELD_RIGHT = 720;
/** Mitten der drei Regalböden, relativ zur Oberkante der Spielfläche. */
export const LANE_CENTERS: readonly number[] = Object.freeze([230, 430, 630]);

// ---------------------------------------------------------------------------------------------
// Typen
// ---------------------------------------------------------------------------------------------

export interface ReactionConfig {
  readonly goal: number;
  readonly durationMs: number;
  /** Spielgeld zu Rundenbeginn in ganzen Euro. */
  readonly money: number;
  /** Tempo-Faktor aus Gelassenheit (Geschwindigkeit × f, Takt ÷ f). */
  readonly tempoFactor: number;
  /** Steigerung über die Rundendauer als Anteil (0,2 = 20 %). */
  readonly tempoIncrease: number;
  readonly products: readonly ReactionProduct[];
  readonly veganProducts: readonly ReactionProduct[];
  readonly nonVeganProducts: readonly ReactionProduct[];
  /** Niedrigster Preis eines veganen Produkts; darunter ist das Geld alle. */
  readonly minVeganPrice: number;
  readonly lanes: readonly number[];
}

export type ReactionPhase = 'intro' | 'running' | 'paused' | 'over';
export type ItemState = 'shelf' | 'taken' | 'rejected';
export type EndReason = 'goal' | 'time' | 'money';

export interface ReactionItem {
  readonly key: string;
  readonly productId: string;
  /** Index des Regalbodens (0 oben). */
  readonly lane: number;
  /** Linke Kante in Spielpixeln. */
  readonly x: number;
  /** Spielzeit beim Erscheinen. */
  readonly spawnedAtMs: number;
  readonly state: ItemState;
}

export interface ReactionState {
  readonly config: ReactionConfig;
  readonly seed: number;
  readonly phase: ReactionPhase;
  readonly elapsedMs: number;
  readonly moneyLeft: number;
  readonly inCart: number;
  readonly mistakes: number;
  readonly missed: number;
  readonly failedPurchases: number;
  readonly mistakeCardIds: readonly string[];
  readonly items: readonly ReactionItem[];
  readonly nextSpawnMs: number;
  readonly spawnCount: number;
  readonly lastLane: number | null;
  readonly endReason: EndReason | null;
  readonly rng: number;
}

export type ReactionEvent =
  | { readonly type: 'spawn'; readonly key: string }
  | { readonly type: 'missed'; readonly key: string }
  | { readonly type: 'end'; readonly reason: EndReason };

export type TapEvent = 'cart' | 'notVegan' | 'noMoney' | 'none';

export interface TapResult {
  readonly state: ReactionState;
  readonly event: TapEvent;
  /** Getroffenes Produkt (bei `cart`, `notVegan` und `noMoney`). */
  readonly key?: string;
  readonly productId?: string;
}

// ---------------------------------------------------------------------------------------------
// Aufbau
// ---------------------------------------------------------------------------------------------

/** Tempo-Faktor aus Gelassenheit. */
export function tempoFactorOf(serenity: number): number {
  return TEMPO_FACTOR_BASE - (TEMPO_FACTOR_SLOPE * serenity) / 100;
}

/** Spielgeld aus Grundgeld und Budget. */
export function moneyOf(baseMoney: number, budget: number): number {
  return baseMoney + Math.floor(budget / BUDGET_PER_EURO);
}

/** Regelwerte einer Runde aus Leveldaten und Lebenswerten. Wirft, wenn das Level kein Reaktions-Level ist. */
export function createConfig(level: LevelData, lifeValues: LifeValues): ReactionConfig {
  const data = level.reaction;
  if (data === undefined) throw new Error(`Level ${level.id} hat keinen Reaktions-Block`);
  const veganProducts = data.products.filter((product) => product.vegan);
  const nonVeganProducts = data.products.filter((product) => !product.vegan);
  return Object.freeze({
    goal: data.goal,
    durationMs: data.durationSeconds * 1000,
    money: moneyOf(data.baseMoney, lifeValues.budget),
    tempoFactor: tempoFactorOf(lifeValues.serenity),
    tempoIncrease: data.tempoIncreasePercent / 100,
    products: data.products,
    veganProducts,
    nonVeganProducts,
    minVeganPrice: Math.min(...veganProducts.map((product) => product.price)),
    lanes: LANE_CENTERS,
  });
}

/** Neue Runde in der Einführung: keine Spielzeit, kein Produkt. */
export function createRound(config: ReactionConfig, seed: number): ReactionState {
  return {
    config,
    seed,
    phase: 'intro',
    elapsedMs: 0,
    moneyLeft: config.money,
    inCart: 0,
    mistakes: 0,
    missed: 0,
    failedPurchases: 0,
    mistakeCardIds: [],
    items: [],
    nextSpawnMs: 0,
    spawnCount: 0,
    lastLane: null,
    endReason: null,
    rng: seed >>> 0,
  };
}

// ---------------------------------------------------------------------------------------------
// Tempo
// ---------------------------------------------------------------------------------------------

/** Steigerung g(t) = 1 + Anteil × Spielzeit / Dauer. */
export function growthAt(config: ReactionConfig, elapsedMs: number): number {
  const progress = Math.min(1, Math.max(0, elapsedMs / config.durationMs));
  return 1 + config.tempoIncrease * progress;
}

/** Geschwindigkeit in Spielpixeln je Sekunde zur Spielzeit. */
export function speedAt(config: ReactionConfig, elapsedMs: number): number {
  return BASE_SPEED * config.tempoFactor * growthAt(config, elapsedMs);
}

/** Abstand zwischen zwei neuen Produkten in Millisekunden zur Spielzeit. */
export function spawnIntervalAt(config: ReactionConfig, elapsedMs: number): number {
  return BASE_SPAWN_INTERVAL_MS / (config.tempoFactor * growthAt(config, elapsedMs));
}

// ---------------------------------------------------------------------------------------------
// Ablauf
// ---------------------------------------------------------------------------------------------

/** Einführung → laufende Runde. */
export function start(state: ReactionState): ReactionState {
  return state.phase === 'intro' ? { ...state, phase: 'running' } : state;
}

export function pause(state: ReactionState): ReactionState {
  return state.phase === 'running' ? { ...state, phase: 'paused' } : state;
}

export function resume(state: ReactionState): ReactionState {
  return state.phase === 'paused' ? { ...state, phase: 'running' } : state;
}

function productOf(config: ReactionConfig, productId: string): ReactionProduct | undefined {
  return config.products.find((product) => product.id === productId);
}

/** Grund für das Rundenende oder `null`; die volle Liste geht vor. */
function endReasonOf(state: ReactionState): EndReason | null {
  if (state.inCart >= state.config.goal) return 'goal';
  if (state.elapsedMs >= state.config.durationMs) return 'time';
  if (state.moneyLeft < state.config.minVeganPrice) return 'money';
  return null;
}

function finishIfOver(state: ReactionState, events: ReactionEvent[]): ReactionState {
  const reason = endReasonOf(state);
  if (reason === null) return state;
  events.push({ type: 'end', reason });
  return { ...state, phase: 'over', endReason: reason };
}

/** Wählt Produkt und Boden des nächsten Produkts aus dem Zufall. */
function pickSpawn(state: ReactionState): { product: ReactionProduct; lane: number; rng: number } {
  const { config } = state;
  let step = nextRandom(state.rng);
  const wantVegan = step.value < VEGAN_CHANCE;
  const pool =
    (wantVegan && config.veganProducts.length > 0) || config.nonVeganProducts.length === 0
      ? config.veganProducts
      : config.nonVeganProducts;
  step = nextRandom(step.state);
  const product = pool[Math.min(pool.length - 1, Math.floor(step.value * pool.length))] as ReactionProduct;
  step = nextRandom(step.state);
  const lanes = config.lanes.map((_, index) => index).filter((index) => index !== state.lastLane);
  const lane = lanes[Math.min(lanes.length - 1, Math.floor(step.value * lanes.length))] ?? 0;
  return { product, lane, rng: step.state };
}

/**
 * Lässt die Spielzeit um `dtMs` (höchstens MAX_STEP_MS, höchstens bis zum Rundenende) laufen:
 * Bewegung, neue Produkte im Takt, Durchgerutschte, Rundenende. Nur in `running`.
 */
export function advance(state: ReactionState, dtMs: number): { state: ReactionState; events: ReactionEvent[] } {
  const events: ReactionEvent[] = [];
  if (state.phase !== 'running' || !(dtMs > 0)) return { state, events };
  const { config } = state;
  const dt = Math.min(dtMs, MAX_STEP_MS, config.durationMs - state.elapsedMs);
  const from = state.elapsedMs;
  const to = from + dt;
  // Tempo in der Mitte des Schritts: alle Produkte bewegen sich gleich schnell
  const speed = speedAt(config, from + dt / 2);
  const distance = (speed * dt) / 1000;

  let items: ReactionItem[] = state.items.map((item) => ({ ...item, x: item.x - distance }));
  let { nextSpawnMs, spawnCount, lastLane, rng } = state;
  while (nextSpawnMs <= to) {
    const pick = pickSpawn({ ...state, rng, lastLane });
    const key = `p${spawnCount + 1}`;
    const x = FIELD_RIGHT - (speed * (to - nextSpawnMs)) / 1000;
    items.push({ key, productId: pick.product.id, lane: pick.lane, x, spawnedAtMs: nextSpawnMs, state: 'shelf' });
    events.push({ type: 'spawn', key });
    rng = pick.rng;
    lastLane = pick.lane;
    spawnCount += 1;
    nextSpawnMs += spawnIntervalAt(config, nextSpawnMs);
  }

  let missed = state.missed;
  items = items.filter((item) => {
    if (item.x + CARD_WIDTH >= FIELD_LEFT) return true;
    if (item.state === 'shelf' && productOf(config, item.productId)?.vegan === true) {
      missed += 1;
      events.push({ type: 'missed', key: item.key });
    }
    return false;
  });

  const next: ReactionState = { ...state, elapsedMs: to, items, nextSpawnMs, spawnCount, lastLane, rng, missed };
  return { state: finishIfOver(next, events), events };
}

/** Kärtchenfläche eines Produkts (relativ zur Spielfläche). */
export function itemRect(state: ReactionState, item: ReactionItem): { x: number; y: number; width: number; height: number } {
  const center = state.config.lanes[item.lane] ?? 0;
  return { x: item.x, y: center - CARD_HEIGHT / 2, width: CARD_WIDTH, height: CARD_HEIGHT };
}

/** Kärtchen liegt ganz im Spielfeld. */
export function isFullyVisible(item: ReactionItem): boolean {
  return item.x >= FIELD_LEFT && item.x + CARD_WIDTH <= FIELD_RIGHT;
}

/**
 * Tipp an (x, y) relativ zur Spielfläche. Trifft das oberste Produkt im Regal, dessen Kärtchen den
 * Punkt enthält; nur in `running`.
 */
export function tap(state: ReactionState, x: number, y: number): TapResult {
  if (state.phase !== 'running' || x < FIELD_LEFT || x > FIELD_RIGHT) return { state, event: 'none' };
  let hit: ReactionItem | undefined;
  for (const item of state.items) {
    if (item.state !== 'shelf') continue;
    const rect = itemRect(state, item);
    if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) hit = item;
  }
  if (hit === undefined) return { state, event: 'none' };
  const product = productOf(state.config, hit.productId);
  if (product === undefined) return { state, event: 'none' };
  const target = hit;
  const replace = (next: ItemState): ReactionItem[] =>
    state.items.map((item) => (item.key === target.key ? { ...item, state: next } : item));
  const base = { key: target.key, productId: product.id };

  if (!product.vegan) {
    const cards =
      product.cardId !== undefined && !state.mistakeCardIds.includes(product.cardId)
        ? [...state.mistakeCardIds, product.cardId]
        : state.mistakeCardIds;
    return {
      ...base,
      event: 'notVegan',
      state: { ...state, items: replace('rejected'), mistakes: state.mistakes + 1, mistakeCardIds: cards },
    };
  }
  if (product.price > state.moneyLeft) {
    return { ...base, event: 'noMoney', state: { ...state, failedPurchases: state.failedPurchases + 1 } };
  }
  const bought: ReactionState = {
    ...state,
    items: replace('taken'),
    moneyLeft: state.moneyLeft - product.price,
    inCart: state.inCart + 1,
  };
  return { ...base, event: 'cart', state: finishIfOver(bought, []) };
}

/** Restzeit in ganzen Sekunden, aufgerundet (zu Beginn die volle Dauer, 0 erst am Ende). */
export function remainingSeconds(state: ReactionState): number {
  return Math.max(0, Math.ceil((state.config.durationMs - state.elapsedMs) / 1000 - 1e-9));
}

/** Restzeit als m:ss nur aus Zahlen (der Text drumherum kommt aus locales/de.json). */
export function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------------------------
// Ergebnis
// ---------------------------------------------------------------------------------------------

/** Punktzahl: Produkte im Wagen minus 2 × Fehlgriffe. */
export function scoreOf(state: Pick<ReactionState, 'inCart' | 'mistakes'>): number {
  return state.inCart - MISTAKE_WEIGHT * state.mistakes;
}

/** Sterne: ab Ziel 3, ab ⌈2/3 Ziel⌉ 2, ab ⌈1/3 Ziel⌉ 1, sonst 0. */
export function starsOf(score: number, goal: number): Stars {
  if (score >= goal) return 3;
  if (score >= Math.ceil((2 * goal) / 3)) return 2;
  if (score >= Math.ceil(goal / 3)) return 1;
  return 0;
}

/** Lebenswert-Änderungen nach den Regeln des Wocheneinkaufs; Änderungen 0 fehlen. */
export function lifeValueChangesOf(state: ReactionState): LifeValueChanges {
  const changes: LifeValueChanges = {};
  const full = state.endReason === 'goal';
  if (state.failedPurchases > 0) changes.budget = -LIFE_VALUE_STEP;
  else if (full && state.moneyLeft >= CLEVER_REST_MONEY) changes.budget = LIFE_VALUE_STEP;
  if (full && state.mistakes === 0) changes.serenity = LIFE_VALUE_STEP;
  else if (state.mistakes >= MANY_MISTAKES || state.endReason === 'time') changes.serenity = -LIFE_VALUE_STEP;
  return changes;
}

/** Ergebnis der Runde (nur in `over`). */
export function toResult(state: ReactionState): MinigameResult {
  if (state.phase !== 'over') throw new Error('Ergebnis gibt es erst nach dem Rundenende');
  return {
    stars: starsOf(scoreOf(state), state.config.goal),
    lifeValueChanges: lifeValueChangesOf(state),
    cardIds: [...state.mistakeCardIds],
  };
}
