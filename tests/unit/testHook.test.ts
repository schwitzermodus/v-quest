import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '../../src/core';
import { publishTestState, resetSceneTestState, type VQuestTestState } from '../../src/testHook';

/** Attrappe für `window`, damit der Hook in Node prüfbar ist. */
let fakeWindow: { __VQUEST__?: VQuestTestState };

beforeEach(() => {
  fakeWindow = {};
  vi.stubGlobal('window', fakeWindow);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function hook(): VQuestTestState {
  const state = fakeWindow.__VQUEST__;
  if (state === undefined) throw new Error('Hook leer');
  return state;
}

describe('Test-Hook veröffentlicht nur Kopien', () => {
  it('eine nach dem Veröffentlichen geänderte Quelle ändert den Hook nicht', () => {
    const save = {
      characters: { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1 } } },
    } as { characters: Record<string, { lifeValues: Record<string, number>; stars: Record<string, number> }> };
    const lifeValues = [{ key: 'budget' as const, value: 50, fill: 0.5 }];
    publishTestState({ save: save as GameState, lifeValues });

    save.characters.jonas!.stars['jonas-01'] = 3;
    lifeValues[0]!.value = 99;

    expect(hook().save?.characters.jonas?.stars['jonas-01']).toBe(1);
    expect(hook().lifeValues?.[0]?.value).toBe(50);
  });

  it('der veröffentlichte Stand ist tief eingefroren, und eine Änderung daran ändert die Quelle nicht', () => {
    const source = {
      characters: { jonas: { lifeValues: { relationships: 70, budget: 45, serenity: 0 }, stars: {} } },
      seenCards: [],
    };
    publishTestState({ save: source, hint: 'Hallo' });
    const published = hook();

    expect(Object.isFrozen(published)).toBe(true);
    expect(Object.isFrozen(published.save)).toBe(true);
    expect(Object.isFrozen(published.save?.characters.jonas?.lifeValues)).toBe(true);

    const mutable = published.save?.characters.jonas?.lifeValues as Record<string, number>;
    expect(() => {
      mutable.budget = 100;
    }).toThrow(TypeError);
    expect(source.characters.jonas.lifeValues.budget).toBe(45);
    expect(published.save).not.toBe(source);
  });

  it('bleibt nach JSON.parse(JSON.stringify(...)) gleich (keine Funktionen, keine Instanzen)', () => {
    publishTestState({
      scene: 'path',
      preview: false,
      texts: ['Jonas'],
      targets: [{ id: 'back', x: 20, y: 10, width: 180, height: 100 }],
      nav: { ready: true, pending: false, view: 'path' },
      feedback: { back: { count: 1, scale: 1, baseScale: 1 } },
      overlay: null,
      hint: null,
      save: { characters: {}, seenCards: [] },
    });
    const published = hook();
    expect(JSON.parse(JSON.stringify(published))).toEqual(published);
  });

  it('führt Felder zusammen und setzt szenenbezogene Felder beim Szenenwechsel zurück', () => {
    publishTestState({ save: { characters: {}, seenCards: [] }, nav: { ready: true, pending: false, view: 'start' } });
    publishTestState({ scene: 'start', hint: 'Tom', characters: [{ id: 'tom', available: false, badge: 'Bald verfügbar' }] });
    expect(hook()).toMatchObject({ scene: 'start', hint: 'Tom', save: { characters: {}, seenCards: [] } });

    resetSceneTestState({ scene: 'path', preview: false });
    expect(hook().scene).toBe('path');
    expect(hook().hint).toBeUndefined();
    expect(hook().characters).toBeUndefined();
    expect(hook().save).toEqual({ characters: {}, seenCards: [] });
    expect(hook().nav).toEqual({ ready: true, pending: false, view: 'start' });
  });
});
