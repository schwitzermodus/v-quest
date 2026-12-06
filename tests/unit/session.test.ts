import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { createInitialState } from '../../src/core';
import { FakeStorage } from './core/fakeStorage';

// src/session.ts erzeugt beim Import eine Instanz mit window.localStorage. In Node gibt es kein
// window, also greift dort schon der Rückfall. Deshalb wird erst nach dem Stummschalten importiert.
let warn: MockInstance<typeof console.warn>;
let error: MockInstance<typeof console.error>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function loadModule(): Promise<typeof import('../../src/session')> {
  return import('../../src/session');
}

describe('createBrowserSession', () => {
  it('werfender Getter (SecurityError): neue Session, Ergebnisse lassen sich verbuchen', async () => {
    const { createBrowserSession } = await loadModule();
    const session = createBrowserSession(() => {
      throw new DOMException('Zugriff verweigert', 'SecurityError');
    });

    expect(session.state).toEqual(createInitialState());
    const result = session.bookResult({
      characterId: 'jonas',
      path: ['jonas-01'],
      stationId: 'jonas-01',
      stars: 2,
    });
    expect(result).toMatchObject({ ok: true, saved: true });
    expect(session.getCharacter('jonas').stars['jonas-01']).toBe(2);
    expect(warn).toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('funktionierender Speicher: gespeicherter Spielstand wird geladen', async () => {
    const { createBrowserSession } = await loadModule();
    const storage = new FakeStorage();
    storage.items.set(
      'vquest.save',
      JSON.stringify({
        version: 1,
        characters: {
          jonas: { lifeValues: { relationships: 50, budget: 45, serenity: 50 }, stars: { 'jonas-01': 3 } },
        },
      }),
    );

    const session = createBrowserSession(() => storage);
    expect(session.getCharacter('jonas')).toEqual({
      lifeValues: { relationships: 50, budget: 45, serenity: 50 },
      stars: { 'jonas-01': 3 },
    });

    session.bookResult({ characterId: 'jonas', path: ['jonas-01', 'jonas-02'], stationId: 'jonas-02', stars: 1 });
    expect(JSON.parse(storage.items.get('vquest.save') ?? 'null')).toMatchObject({
      characters: { jonas: { stars: { 'jonas-01': 3, 'jonas-02': 1 } } },
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it('fehlender Speicher (null) fällt ebenfalls auf den Arbeitsspeicher zurück', async () => {
    const { createBrowserSession } = await loadModule();
    const session = createBrowserSession(() => null);
    expect(session.bookResult({ characterId: 'mia', path: ['mia-01'], stationId: 'mia-01', stars: 0 })).toMatchObject({
      ok: true,
      saved: true,
    });
  });

  it('die Modul-Instanz entsteht auch ohne Browser ohne Ausnahme', async () => {
    const { session, previewMode } = await loadModule();
    expect(session.state).toBeDefined();
    expect(previewMode).toBe(false);
  });

  it('Vorschau-Sitzung speichert auch mit Karten nichts', async () => {
    const { createBrowserSession } = await loadModule();
    const session = createBrowserSession(
      () => {
        throw new Error('Speicher darf in der Vorschau nicht angefasst werden');
      },
      { preview: true },
    );
    const result = session.bookResult({
      characterId: 'jonas',
      path: ['jonas-01'],
      stationId: 'jonas-01',
      stars: 1,
      cardIds: ['whey-is-milk'],
    });
    expect(result).toMatchObject({ ok: true });
    expect(session.state.seenCards).toEqual(['whey-is-milk']);
    expect(warn).not.toHaveBeenCalled();
  });

  it('Vorschau-Sitzung ruft den Speicher-Getter nie auf und speichert nach bookResult nichts', async () => {
    const { createBrowserSession } = await loadModule();
    let getterCalls = 0;
    const session = createBrowserSession(
      () => {
        getterCalls += 1;
        throw new Error('Speicher darf in der Vorschau nicht angefasst werden');
      },
      { preview: true },
    );

    expect(session.state).toEqual(createInitialState());
    const result = session.bookResult({ characterId: 'jonas', path: ['jonas-01'], stationId: 'jonas-01', stars: 1 });
    expect(result).toMatchObject({ ok: true });
    expect(session.getCharacter('jonas').stars['jonas-01']).toBe(1);
    expect(getterCalls).toBe(0);
    expect(warn).not.toHaveBeenCalled();
  });

  it('Vorschau-Sitzung mit funktionierendem Speicher lässt ihn unberührt', async () => {
    const { createBrowserSession } = await loadModule();
    const storage = new FakeStorage();
    let getterCalls = 0;
    const session = createBrowserSession(
      () => {
        getterCalls += 1;
        return storage;
      },
      { preview: true },
    );
    session.bookResult({ characterId: 'jonas', path: ['jonas-01'], stationId: 'jonas-01', stars: 3 });
    expect(getterCalls).toBe(0);
    expect(storage.setCalls).toBe(0);
    expect(storage.items.size).toBe(0);
  });
});
