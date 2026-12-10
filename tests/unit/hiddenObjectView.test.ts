import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; das Minispiel nutzt zur Laufzeit nur Ereignisnamen, makeTappable wird ersetzt.
vi.mock('phaser', () => ({
  default: { Scenes: { Events: { UPDATE: 'update' } }, Core: { Events: { HIDDEN: 'hidden', BLUR: 'blur' } } },
}));
vi.mock('../../src/ui/tapTarget', async () => (await import('./fakeScene')).tapTargetMock);
import { getLevel } from '../../src/content';
import type { HiddenObjectHookState } from '../../src/minigames/host';
import { hiddenObjectMinigame } from '../../src/minigames/hiddenObject';
import { createFakeHost, tapTarget, targets } from './fakeScene';

const LEVEL = getLevel('jonas-02');

function startGame(serenity = 50) {
  if (LEVEL === undefined) throw new Error('jonas-02 fehlt');
  const fake = createFakeHost();
  const handle = hiddenObjectMinigame.start(fake.host, {
    characterId: 'jonas',
    level: LEVEL,
    lifeValues: { relationships: 50, budget: 50, serenity },
    seed: 7,
  });
  const state = (): HiddenObjectHookState => {
    const last = fake.last();
    if (last?.kind !== 'hidden-object') throw new Error('kein Schnappschuss');
    return last;
  };
  return { fake, handle, state };
}

/** Tippt die tierischen Felder (außer `skip`) und blättert; wartet ein Aufdecken ab. */
function playList(game: ReturnType<typeof startGame>, skip: readonly string[] = []): void {
  for (const chip of game.state().chips) {
    if (chip.animal && !skip.includes(chip.ingredientId)) tapTarget(`hidden:chip:${chip.index}`);
  }
  tapTarget('hidden:next');
  let guard = 0;
  while (game.state().phase === 'reveal' && guard < 200) {
    game.fake.frames(100);
    guard += 1;
  }
}

describe('Ablauf in der Ansicht', () => {
  it('Einführung: Titel, Regel mit „6 Listen“ und „1:15“, keine Liste, keine Zeit', () => {
    const { fake, state } = startGame();
    const texts = fake.visibleTexts();
    expect(texts).toContain('Das Kleingedruckte');
    expect(texts.some((text) => text.includes('6 Listen') && text.includes('1:15'))).toBe(true);
    expect(state()).toMatchObject({ phase: 'intro', elapsedMs: 0, chips: [], listCount: 6, total: 6 });
    fake.frames(2000);
    expect(state().elapsedMs).toBe(0);
  });

  it('Start: Liste 1 von 6, Zeit 1:15, Felder im Hook, „Nächste Liste ›“', () => {
    const { fake, state } = startGame();
    tapTarget('hidden:start');
    expect(state().phase).toBe('running');
    expect(state().chips.length).toBeGreaterThanOrEqual(3);
    const texts = fake.visibleTexts();
    expect(texts).toEqual(expect.arrayContaining(['Zeit 1:15', 'Liste 1 von 6', 'Zutaten:', 'Nächste Liste ›', 'Pause']));
  });

  it('Ende mit Banner: „Alles gelesen!“, genau ein finish, auch bei Doppeltipp auf „Fertig!“', () => {
    const game = startGame();
    tapTarget('hidden:start');
    for (let index = 0; index < 5; index += 1) playList(game);
    expect(game.fake.visibleTexts()).toContain('Fertig!');
    for (const chip of game.state().chips) if (chip.animal) tapTarget(`hidden:chip:${chip.index}`);
    tapTarget('hidden:next');
    tapTarget('hidden:next');
    expect(game.state()).toMatchObject({ phase: 'over', endReason: 'done', chips: [] });
    expect(game.fake.visibleTexts()).toContain('Alles gelesen!');
    expect(game.fake.results).toHaveLength(0);
    expect(game.fake.timers.filter((timer) => timer.delay === 1000)).toHaveLength(1);
    game.fake.fireTimers();
    game.fake.fireTimers();
    expect(game.fake.results).toEqual([{ stars: 3, lifeValueChanges: { serenity: 5 }, cardIds: [] }]);
    // Kein Feld mehr antippbar
    expect([...targets.values()].filter((target) => target.id.startsWith('hidden:chip:') && target.enabled && !target.object.destroyed)).toEqual([]);
  });

  it('destroy() während des Banners: kein finish', () => {
    const game = startGame();
    tapTarget('hidden:start');
    for (let index = 0; index < 6; index += 1) playList(game);
    expect(game.state().phase).toBe('over');
    game.handle.destroy();
    game.fake.fireTimers();
    expect(game.fake.results).toEqual([]);
    expect(game.fake.scene.events.count('update')).toBe(0);
    expect(game.fake.scene.game.events.count('blur')).toBe(0);
  });

  it('Übersehen: Aufdecken mit „Übersehen: Gelatine, Bienenwachs“, Zeit steht, dann nächste Liste', () => {
    const game = startGame();
    tapTarget('hidden:start');
    // Liste mit Gelatine suchen
    let guard = 0;
    while (game.state().listId !== 'fruit-gums' && guard < 6) {
      playList(game);
      guard += 1;
    }
    game.fake.frames(1000);
    const elapsed = game.state().elapsedMs;
    tapTarget('hidden:next');
    expect(game.state().phase).toBe('reveal');
    expect(game.fake.visibleTexts()).toContain('Übersehen: Gelatine, Bienenwachs');
    expect(tapTarget('hidden:next')).toBe(false);
    game.fake.frames(1000);
    expect(game.state().phase).toBe('reveal');
    game.fake.frames(600);
    expect(game.state().elapsedMs).toBeLessThanOrEqual(elapsed + 200);
  });

  it('Fehlgriff: Hinweis „Nicht tierisch: …. Genau hinschauen lohnt sich.“, Feld wackelt', () => {
    const game = startGame();
    tapTarget('hidden:start');
    const wrong = game.state().chips.find((chip) => !chip.animal);
    if (wrong === undefined) throw new Error('kein nicht tierisches Feld');
    tapTarget(`hidden:chip:${wrong.index}`);
    expect(game.state()).toMatchObject({ mistakes: 1, hint: 'notAnimal' });
    expect(game.fake.visibleTexts().some((text) => /^Nicht tierisch: .+\. Genau hinschauen lohnt sich\.$/.test(text))).toBe(true);
    expect(game.fake.tweens.at(-1)).toMatchObject({ duration: 60, yoyo: true });
  });
});

describe('Pause im Kleingedruckten', () => {
  it('Pause: Etikett und Hinweis nicht gemeldet, Felder leer, Zeit steht, nur „Weiter“ setzt fort', () => {
    const game = startGame();
    tapTarget('hidden:start');
    const chip = game.state().chips.find((entry) => entry.animal);
    if (chip !== undefined) tapTarget(`hidden:chip:${chip.index}`);
    game.fake.frames(2000);
    tapTarget('hidden:pause');
    const paused = game.state();
    expect(paused).toMatchObject({ phase: 'paused', chips: [] });
    expect(game.fake.unreported.has('hidden:label')).toBe(true);
    expect(game.fake.unreported.has('hidden:hint')).toBe(true);
    expect(game.fake.unreported.has('hidden:nav')).toBe(true);
    expect(game.fake.visibleTexts()).toEqual(expect.arrayContaining(['Kurze Pause', 'Weiter']));
    expect(tapTarget('hidden:next')).toBe(false);
    expect(tapTarget(`hidden:chip:0`)).toBe(false);
    const cover = game.fake.created.find((object) => object.kind === 'rectangle');
    expect(cover?.args.at(-1)).toBe(1);
    game.fake.frames(5000);
    expect(game.state().elapsedMs).toBe(paused.elapsedMs);
    tapTarget('hidden:resume');
    expect(game.state().phase).toBe('running');
    expect(game.state().chips.find((entry) => entry.index === chip?.index)?.state).toBe('found');
  });

  it('Fenster verliert den Fokus: pausiert eine laufende Liste', () => {
    const game = startGame();
    tapTarget('hidden:start');
    game.fake.scene.game.events.emit('blur');
    expect(game.state().phase).toBe('paused');
  });

  it('Kein Pausieren außerhalb der Liste: Einführung und Aufdecken bleiben', () => {
    const game = startGame();
    game.fake.scene.game.events.emit('hidden');
    expect(game.state().phase).toBe('intro');
    tapTarget('hidden:start');
    // Liste mit tierischer Zutat suchen, nichts antippen, blättern → Aufdecken
    let guard = 0;
    while (!game.state().chips.some((chip) => chip.animal) && guard < 6) {
      tapTarget('hidden:next');
      guard += 1;
    }
    tapTarget('hidden:next');
    expect(game.state().phase).toBe('reveal');
    game.fake.scene.game.events.emit('blur');
    expect(game.state().phase).toBe('reveal');
    expect(game.fake.visibleTexts()).not.toContain('Kurze Pause');
  });
});

describe('Rückmeldung für den Ton', () => {
  it('meldet eine tierische Zutat als Treffer und eine harmlose als Fehler, je Tipp einmal', () => {
    const { fake, state } = startGame();
    tapTarget('hidden:start');
    const animal = state().chips.find((chip) => chip.animal);
    const plain = state().chips.find((chip) => !chip.animal);
    if (animal === undefined || plain === undefined) throw new Error('Felder fehlen');
    tapTarget(`hidden:chip:${animal.index}`);
    expect(fake.outcomes).toEqual(['hit']);
    tapTarget(`hidden:chip:${plain.index}`);
    expect(fake.outcomes).toEqual(['hit', 'miss']);
    tapTarget(`hidden:chip:${plain.index}`);
    expect(fake.outcomes).toEqual(['hit', 'miss']);
  });
});
