import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; das Minispiel nutzt Phaser nur als Typ, makeTappable wird ersetzt.
vi.mock('phaser', () => ({ default: {} }));
vi.mock('../../src/ui/tapTarget', async () => (await import('./fakeScene')).tapTargetMock);
import { MIN_FONT_SIZE, MIN_TAP_SIZE } from '../../src/config';
import { getLevel } from '../../src/content';
import type { PuzzleHookState } from '../../src/minigames/host';
import { puzzleMinigame, STEP_LOCK_MS, tileId } from '../../src/minigames/puzzle';
import { createFakeHost, FakeObject, tapTarget, targets, type FakeText } from './fakeScene';

const LEVEL = getLevel('jonas-03');

function startGame(budget = 50) {
  if (LEVEL === undefined) throw new Error('jonas-03 fehlt');
  const fake = createFakeHost();
  const handle = puzzleMinigame.start(fake.host, {
    characterId: 'jonas',
    level: LEVEL,
    lifeValues: { relationships: 50, budget, serenity: 50 },
    seed: 7,
  });
  const state = (): PuzzleHookState => {
    const last = fake.last();
    if (last?.kind !== 'puzzle') throw new Error('kein Schnappschuss');
    return last;
  };
  /** Tippt das Feld der Zutat an und wartet die Sperre nach einem Schrittwechsel ab. */
  const choose = (optionId: string): boolean => {
    const tile = state().tiles.find((entry) => entry.optionId === optionId);
    if (tile === undefined) return false;
    const tapped = tapTarget(tileId(tile.index));
    fake.fireTimers();
    return tapped;
  };
  return { fake, handle, state, choose };
}

/** Zeichenaufrufe des Hintergrunds eines Feldes. */
function tileBackground(index: number): unknown[][] {
  const root = targets.get(tileId(index))?.object;
  const body = root?.children[0];
  const graphics = body?.children.find((child) => child.kind === 'graphics');
  return graphics?.calls ?? [];
}

function fontSize(text: FakeText): number {
  const size = text.style.fontSize;
  return typeof size === 'string' ? Number.parseInt(size, 10) : MIN_FONT_SIZE;
}

describe('Ablauf in der Ansicht', () => {
  it('Einführung: Titel, Regel mit „9 €“, „Los geht’s!“, kein Rezept, keine Felder', () => {
    const { fake, state } = startGame();
    const texts = fake.visibleTexts();
    expect(texts).toContain('Kuchen ohne Ei');
    expect(texts.some((text) => text.includes('9 €'))).toBe(true);
    expect(texts).toContain('Los geht’s!');
    expect(texts).not.toContain('Rezept: Geburtstagskuchen');
    expect(state()).toMatchObject({ phase: 'intro', tiles: [], money: 9, moneyLeft: 9 });
  });

  it('Start: Rezept mit drei leeren Plätzen, „Schritt 1 von 3“, „Geld 9 €“, Frage zum Ei, vier Felder', () => {
    const { fake, state } = startGame();
    tapTarget('puzzle:start');
    const texts = fake.visibleTexts();
    expect(texts).toEqual(expect.arrayContaining(['Rezept: Geburtstagskuchen', 'Ei:', 'Butter:', 'Milch:', 'Schritt 1 von 3', 'Geld 9 €', 'Was ersetzt das Ei?']));
    expect(texts.filter((text) => text === 'fehlt noch')).toHaveLength(3);
    expect(state()).toMatchObject({ phase: 'picking', stepIndex: 0, stepCount: 3, slotId: 'egg', ready: true });
    expect(state().tiles.map((tile) => tile.optionId).sort()).toEqual(['apple-sauce', 'flax-egg', 'quark', 'silken-tofu']);
  });

  it('Apfelmus fürs Ei: im Rezept, Geld 8 €, Schritt 2 Butter, Hinweis „Passt: …“', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    game.choose('apple-sauce');
    const texts = game.fake.visibleTexts();
    expect(texts).toEqual(expect.arrayContaining(['Apfelmus', 'Geld 8 €', 'Schritt 2 von 3', 'Was ersetzt die Butter?', 'Passt: Apfelmus kommt in den Teig.']));
    expect(game.state()).toMatchObject({ stepIndex: 1, slotId: 'butter', moneyLeft: 8 });
  });

  it('Doppeltipp: der zweite Tipp trifft die gesperrten neuen Felder nicht', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    const tile = game.state().tiles.find((entry) => entry.optionId === 'apple-sauce');
    if (tile === undefined) throw new Error('Apfelmus fehlt');
    expect(tapTarget(tileId(tile.index))).toBe(true);
    expect(game.state().ready).toBe(false);
    expect(tapTarget(tileId(tile.index))).toBe(false);
    expect(game.state()).toMatchObject({ stepIndex: 1, moneyLeft: 8 });
    expect(game.fake.timers.filter((timer) => timer.delay === STEP_LOCK_MS)).toHaveLength(1);
    game.fake.fireTimers();
    expect(game.state().ready).toBe(true);
  });

  it('Quark fürs Ei: Fehlgriff, Feld grau und gesperrt, Hinweis ohne Schuldzuweisung, Feld wackelt', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    const quark = game.state().tiles.find((tile) => tile.optionId === 'quark');
    if (quark === undefined) throw new Error('Quark fehlt');
    tapTarget(tileId(quark.index));
    expect(game.state()).toMatchObject({ mistakes: 1, hint: 'notFit', moneyLeft: 9, stepIndex: 0 });
    expect(game.state().tiles[quark.index]?.state).toBe('wrong');
    expect(game.fake.visibleTexts()).toContain('Nicht ganz: Quark ist ein Milchprodukt. Such weiter, es gibt viele Möglichkeiten.');
    expect(game.fake.tweens.at(-1)).toMatchObject({ duration: 60, yoyo: true });
    expect(tapTarget(tileId(quark.index))).toBe(false);
    expect(game.state().mistakes).toBe(1);
  });

  it('Zu teuer: Seidentofu bei Budget 0, ohne Fehlgriff, ohne Schrittwechsel', () => {
    const game = startGame(0);
    tapTarget('puzzle:start');
    game.choose('silken-tofu');
    expect(game.state()).toMatchObject({ hint: 'tooExpensive', mistakes: 0, moneyLeft: 4, stepIndex: 0 });
    expect(game.fake.visibleTexts()).toContain('Zu teuer: Seidentofu. Dann reicht das Geld nicht für den Rest.');
    expect(game.state().tiles.find((tile) => tile.optionId === 'silken-tofu')).toMatchObject({ affordable: false, state: 'open' });
  });

  it('Ende mit Banner: „Der Kuchen duftet!“, keine Felder mehr, genau ein finish', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    game.choose('apple-sauce');
    game.choose('rapeseed-oil');
    const oat = game.state().tiles.find((tile) => tile.optionId === 'oat-drink');
    if (oat === undefined) throw new Error('Haferdrink fehlt');
    tapTarget(tileId(oat.index));
    expect(tapTarget(tileId(oat.index))).toBe(false);
    expect(game.state()).toMatchObject({ phase: 'done', endReason: 'done', tiles: [], moneyLeft: 5 });
    expect(game.fake.visibleTexts()).toContain('Der Kuchen duftet!');
    expect(game.fake.results).toEqual([]);
    expect(game.fake.timers.filter((timer) => timer.delay === 1000)).toHaveLength(1);
    game.fake.fireTimers();
    game.fake.fireTimers();
    expect(game.fake.results).toEqual([{ stars: 3, lifeValueChanges: { relationships: 5, budget: 5 }, cardIds: [] }]);
    expect([...targets.values()].filter((target) => target.id.startsWith('puzzle:tile:') && target.enabled && !target.object.destroyed)).toEqual([]);
  });

  it('Abbruch nach Fehlgriff: destroy() meldet kein Ergebnis und räumt die Flächen ab', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    game.choose('quark');
    game.handle.destroy();
    game.fake.fireTimers();
    expect(game.fake.results).toEqual([]);
    expect([...game.fake.containers.keys()].filter((id) => id.startsWith('puzzle:'))).toEqual([]);
  });

  it('destroy() während des Banners: kein finish', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    for (const id of ['apple-sauce', 'rapeseed-oil']) game.choose(id);
    const oat = game.state().tiles.find((tile) => tile.optionId === 'oat-drink');
    if (oat !== undefined) tapTarget(tileId(oat.index));
    game.handle.destroy();
    game.fake.fireTimers();
    expect(game.fake.results).toEqual([]);
  });

  it('Keine Uhr und keine Pause: kein Bild-Ereignis, keine Pause-Schaltfläche', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    expect(game.fake.scene.events.count('update')).toBe(0);
    expect(game.fake.scene.game.events.count('blur')).toBe(0);
    expect([...targets.keys()].some((id) => id.includes('pause'))).toBe(false);
  });
});

describe('Darstellung und Lesbarkeit', () => {
  it('Felder: 2 × 2, mindestens 100 × 100, Lücken mindestens 20, innerhalb des Spielfelds', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    const tiles = game.state().tiles;
    expect(tiles).toHaveLength(4);
    for (const tile of tiles) {
      expect(tile.width).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
      expect(tile.height).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
      expect(tile.x).toBeGreaterThanOrEqual(0);
      expect(tile.x + tile.width).toBeLessThanOrEqual(720);
    }
    for (const a of tiles) {
      for (const b of tiles) {
        if (a === b) continue;
        const gapX = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
        const gapY = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
        expect(Math.max(gapX, gapY)).toBeGreaterThanOrEqual(20);
      }
    }
  });

  it('Flächen überlappen sich nicht: Kopfleiste, Rezept, Frage, Felder, Hinweis', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    const rects = [...game.fake.containers.entries()]
      .filter(([id]) => id.startsWith('puzzle:'))
      .map(([id, rect]) => [id, rect as { x: number; y: number; width: number; height: number }] as const);
    expect(rects.map(([id]) => id).sort()).toEqual(
      ['puzzle:bar', 'puzzle:hint', 'puzzle:prompt', 'puzzle:recipe', 'puzzle:tile:0', 'puzzle:tile:1', 'puzzle:tile:2', 'puzzle:tile:3'].sort(),
    );
    for (const [idA, a] of rects) {
      for (const [idB, b] of rects) {
        if (idA >= idB) continue;
        const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
        expect(overlap, `${idA} / ${idB}`).toBe(false);
      }
      expect(a.y + a.height, idA).toBeLessThanOrEqual(game.fake.host.area.y + game.fake.host.area.height - 48);
    }
  });

  it('Alle Texte mindestens 32 Spielpixel', () => {
    const game = startGame();
    for (const text of game.fake.texts) expect(fontSize(text), text.text).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    tapTarget('puzzle:start');
    game.choose('quark');
    for (const text of game.fake.texts) expect(fontSize(text), text.text).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
  });

  it('Gleiche Felder: Apfelmus und Quark sehen bis auf Name und Preis gleich aus', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    const apple = game.state().tiles.find((tile) => tile.optionId === 'apple-sauce');
    const quark = game.state().tiles.find((tile) => tile.optionId === 'quark');
    if (apple === undefined || quark === undefined) throw new Error('Feld fehlt');
    expect(tileBackground(apple.index)).toEqual(tileBackground(quark.index));
    expect(apple.width).toBe(quark.width);
    expect(apple.height).toBe(quark.height);
    const styleOf = (index: number) =>
      game.fake.texts.filter((text) => text.container === tileId(index) && !text.destroyed).map((text) => [text.style, text.color]);
    expect(styleOf(apple.index)).toEqual(styleOf(quark.index));
  });

  it('Zutatennamen nur an Leerzeichen oder Bindestrich umbrochen, Preis im Feld', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    const names = game.fake.texts.filter((text) => text.container.startsWith('puzzle:tile:') && !text.destroyed);
    expect(names.map((text) => text.text)).toEqual(expect.arrayContaining(['Apfelmus', '1 €']));
    for (const text of names) expect(text.text.split('\n').length).toBeLessThanOrEqual(2);
    expect(names.every((text) => text instanceof FakeObject)).toBe(true);
  });
});

describe('Rückmeldung für den Ton', () => {
  it('meldet ein passendes Feld als Treffer und ein unpassendes als Fehler, je Tipp einmal', () => {
    const game = startGame();
    tapTarget('puzzle:start');
    const wrong = game.state().tiles.find((tile) => !tile.fit);
    const right = game.state().tiles.find((tile) => tile.fit && tile.affordable);
    if (wrong === undefined || right === undefined) throw new Error('Felder fehlen');
    game.choose(wrong.optionId);
    expect(game.fake.outcomes).toEqual(['miss']);
    game.choose(right.optionId);
    expect(game.fake.outcomes).toEqual(['miss', 'hit']);
  });
});
