import { describe, expect, it } from 'vitest';
import {
  allProductsSeed,
  earlyWheySeed,
  fullListSeed,
  NEW_LIFE_VALUES,
  simulateBot,
} from '../e2e/reactionSim';

// findSeed läuft in Node ohne Browser: dieselben Regeln wie das Spiel, echte Leveldaten.
const AFTER_ATTEMPT = { relationships: 50, budget: 55, serenity: 50 };

describe('Startwerte für E2E-Tests (findSeed)', () => {
  it('Bot ≤ 2 € füllt die Liste mit ≥ 5 € Rest in ≤ 60 s, auch mit zwei verpassten Produkten (neuer Spielstand)', () => {
    const seed = fullListSeed(NEW_LIFE_VALUES);
    const run = simulateBot(seed, NEW_LIFE_VALUES, { maxPrice: 2, skip: new Set([0, 1]) });
    expect(run.state.endReason).toBe('goal');
    expect(run.fullAtMs).not.toBeNull();
    expect(run.fullAtMs ?? Infinity).toBeLessThanOrEqual(60_000);
    expect(run.state.moneyLeft).toBeGreaterThanOrEqual(5);
    expect(run.state.mistakes).toBe(0);
  });

  it('dasselbe mit Budget 55 und Gelassenheit 50 („Wirkung nach einem Versuch“)', () => {
    const seed = fullListSeed(AFTER_ATTEMPT);
    const run = simulateBot(seed, AFTER_ATTEMPT, { maxPrice: 2 });
    expect(run.state.config.money).toBe(25);
    expect(run.state.endReason).toBe('goal');
    expect(run.state.moneyLeft).toBeGreaterThanOrEqual(5);
  });

  it('Whey unter den ersten 6 Produkten, danach füllt der Bot die Liste', () => {
    const seed = fullListSeed(NEW_LIFE_VALUES, { tapWhey: true });
    const run = simulateBot(seed, NEW_LIFE_VALUES, { maxPrice: 2, tapWhey: true });
    expect(run.wheyIndex).not.toBeNull();
    expect(run.wheyIndex ?? 99).toBeLessThan(6);
    expect(run.state.mistakes).toBe(1);
    expect(run.state.mistakeCardIds).toEqual(['whey-is-milk']);
    expect(run.state.endReason).toBe('goal');
    expect(earlyWheySeed()).toBeGreaterThanOrEqual(1);
  });

  it('alle 17 Produkte erscheinen in ≤ 55 s ganz sichtbar', () => {
    const seed = allProductsSeed();
    expect(simulateBot(seed, NEW_LIFE_VALUES, { maxPrice: 0, untilMs: 55_000 }).allSeenAtMs).not.toBeNull();
  });

  it('gleicher Startwert, gleicher Ablauf', () => {
    expect(simulateBot(7, NEW_LIFE_VALUES, { maxPrice: 2 })).toEqual(simulateBot(7, NEW_LIFE_VALUES, { maxPrice: 2 }));
  });
});
