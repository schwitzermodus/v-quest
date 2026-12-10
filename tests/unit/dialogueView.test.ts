import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; das Minispiel nutzt zur Laufzeit nur Ereignisnamen, makeTappable wird ersetzt.
vi.mock('phaser', () => ({
  default: { Scenes: { Events: { UPDATE: 'update' } }, Core: { Events: { HIDDEN: 'hidden', BLUR: 'blur' } } },
}));
vi.mock('../../src/ui/tapTarget', async () => (await import('./fakeScene')).tapTargetMock);
import { MIN_FONT_SIZE, MIN_TAP_SIZE } from '../../src/config';
import { getLevel } from '../../src/content';
import { t } from '../../src/i18n';
import { answerTargetId, dialogueMinigame } from '../../src/minigames/dialogue';
import type { DialogueHookState } from '../../src/minigames/host';
import de from '../../locales/de.json';
import { createFakeHost, tapTarget, targets, type FakeText } from './fakeScene';

const LEVEL = getLevel('jonas-04');
const TEXTS = de.dialogues['jonas-04-sunday-lunch'];

function startGame(lifeValues = { relationships: 50, budget: 50, serenity: 50 }) {
  if (LEVEL === undefined) throw new Error('jonas-04 fehlt');
  const fake = createFakeHost();
  const handle = dialogueMinigame.start(fake.host, { characterId: 'jonas', level: LEVEL, lifeValues, seed: 7 });
  const state = (): DialogueHookState => {
    const last = fake.last();
    if (last?.kind !== 'dialogue') throw new Error('kein Schnappschuss');
    return last;
  };
  /** Tippt das Feld mit dem genannten moodChange an. */
  const choose = (moodChange: number): boolean => {
    const field = state().answers.find((entry) => entry.moodChange === moodChange);
    return field === undefined ? false : tapTarget(answerTargetId(field.index));
  };
  return { fake, handle, state, choose };
}

function fontSize(text: FakeText): number {
  const size = text.style.fontSize;
  return typeof size === 'string' ? Number.parseInt(size, 10) : MIN_FONT_SIZE;
}

/** Zeichenaufrufe des Hintergrunds eines Feldes. */
function fieldBackground(index: number): unknown[][] {
  const root = targets.get(answerTargetId(index))?.object;
  return root?.children.find((child) => child.kind === 'graphics')?.calls ?? [];
}

describe('Ablauf in der Ansicht', () => {
  it('Einführung: Titel, Regel, „Los geht’s!“, kein Spruch und keine Antwort', () => {
    const { fake, state } = startGame();
    const texts = fake.visibleTexts();
    expect(texts).toEqual(expect.arrayContaining(['Sonntagsessen bei Mias Eltern', 'Los geht’s!']));
    expect(texts.some((text) => text.includes('0:25'))).toBe(true);
    expect(texts).not.toContain(TEXTS.mother.prompt);
    expect(state()).toMatchObject({ phase: 'intro', answers: [], mood: 45, thinkMs: 25_000 });
  });

  it('Start: „Runde 1 von 5“, Sprecher, Spruch, drei Felder und Stimmung', () => {
    const { fake, state } = startGame();
    tapTarget('dialogue:start');
    const texts = fake.visibleTexts();
    expect(texts).toEqual(
      expect.arrayContaining(['Runde 1 von 5', 'Zeit 0:25', 'Stimmung 45', 'Mias Mutter', TEXTS.mother.prompt, TEXTS.mother.friendly, TEXTS.mother.evasive, TEXTS.mother.lecturing]),
    );
    expect(texts).not.toContain('Weiter');
    expect(state()).toMatchObject({ phase: 'asking', roundNumber: 1, roundId: 'round-1', roundCount: 5, speakerKey: 'dialogues.jonas-04-sunday-lunch.speakers.mother' });
    expect(state().answers.map((entry) => entry.moodChange).sort((a, b) => a - b)).toEqual([-15, 0, 20]);
  });

  it('Antwort und Reaktion: Balken ändert sich, Felder gesperrt, „Weiter“ erscheint', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    expect(game.choose(20)).toBe(true);
    const texts = game.fake.visibleTexts();
    expect(texts).toEqual(expect.arrayContaining([TEXTS.mother.friendlyReaction, 'Stimmung 65', 'Weiter']));
    expect(game.state()).toMatchObject({ phase: 'reacting', reaction: 'answer', mood: 65, chosenId: 'answer-1' });
    expect(game.state().answers.map((entry) => entry.state).sort()).toEqual(['chosen', 'locked', 'locked']);
    for (const index of [0, 1, 2]) expect(targets.get(answerTargetId(index))?.enabled).toBe(false);
  });

  it('Doppeltipp: der Balken ändert sich genau einmal', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    const field = game.state().answers.find((entry) => entry.moodChange === 20);
    if (field === undefined) throw new Error('Feld fehlt');
    tapTarget(answerTargetId(field.index));
    tapTarget(answerTargetId(field.index));
    expect(game.state().mood).toBe(65);
  });

  it('Weiter: „Runde 2 von 5“ mit neuem Sprecher und Spruch, die Reaktion ist weg', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    game.choose(0);
    tapTarget('dialogue:next');
    const texts = game.fake.visibleTexts();
    expect(texts).toEqual(expect.arrayContaining(['Runde 2 von 5', 'Mias Onkel', TEXTS.uncle.prompt]));
    expect(texts).not.toContain(TEXTS.mother.evasiveReaction);
    expect(texts).not.toContain('Weiter');
    expect(game.state()).toMatchObject({ phase: 'asking', roundNumber: 2, roundId: 'round-2', reaction: null });
  });

  it('Zeit abgelaufen: „Stille am Tisch“, Stimmung −10, Felder gesperrt, Weiter führt weiter', () => {
    const game = startGame({ relationships: 50, budget: 50, serenity: 0 });
    tapTarget('dialogue:start');
    game.fake.frames(20_100);
    expect(game.state()).toMatchObject({ phase: 'reacting', reaction: 'silence', mood: 35, slips: 1, leftMs: 0 });
    expect(game.fake.visibleTexts()).toEqual(expect.arrayContaining([de.dialogue.silence, 'Zeit 0:00', 'Weiter']));
    expect(game.state().answers.every((entry) => entry.state === 'locked')).toBe(true);
    expect(tapTarget('dialogue:next')).toBe(true);
    expect(game.state()).toMatchObject({ phase: 'asking', roundNumber: 2, leftMs: 20_000 });
  });

  it('Pause blendet Spruch und Antworten aus, die Uhr steht, „Weiter geht’s“ setzt fort', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    game.fake.frames(1_000);
    const left = game.state().leftMs;
    tapTarget('dialogue:pause');
    expect(game.state().phase).toBe('paused');
    const texts = game.fake.visibleTexts();
    expect(texts).toEqual(expect.arrayContaining([de.dialogue.pausedTitle, de.dialogue.resume]));
    expect(texts).not.toContain(TEXTS.mother.prompt);
    expect(texts).not.toContain(TEXTS.mother.friendly);
    expect(game.state().answers).toEqual([]);
    expect(targets.get(answerTargetId(0))?.enabled).toBe(false);
    game.fake.frames(30_000);
    expect(game.state().leftMs).toBe(left);
    tapTarget('dialogue:resume');
    expect(game.state().phase).toBe('asking');
    expect(game.fake.visibleTexts()).toContain(TEXTS.mother.prompt);
  });

  it('Auto-Pause nur in einer offenen Runde', () => {
    const game = startGame();
    game.fake.scene.game.events.emit('blur');
    expect(game.state().phase).toBe('intro');
    tapTarget('dialogue:start');
    game.fake.scene.game.events.emit('hidden');
    expect(game.state().phase).toBe('paused');
    tapTarget('dialogue:resume');
    game.choose(20);
    game.fake.scene.game.events.emit('blur');
    expect(game.state().phase).toBe('reacting');
    expect(targets.get('dialogue:pause')?.enabled).toBe(false);
  });

  it('Ende mit Banner: nach Runde 5 „Der Nachtisch kommt!“, genau ein finish', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    for (let i = 0; i < 5; i++) {
      game.choose(20);
      tapTarget('dialogue:next');
    }
    expect(game.state()).toMatchObject({ phase: 'done', endReason: 'done', mood: 100, answers: [] });
    expect(game.fake.visibleTexts()).toContain(de.dialogue.end);
    expect(game.fake.results).toEqual([]);
    expect(tapTarget('dialogue:next')).toBe(false);
    game.fake.fireTimers();
    game.fake.fireTimers();
    expect(game.fake.results).toEqual([{ stars: 3, lifeValueChanges: { relationships: 5, serenity: 5 }, cardIds: [] }]);
  });

  it('Abbruch nach negativer Antwort: destroy() meldet kein Ergebnis und räumt die Flächen ab', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    game.choose(0);
    tapTarget('dialogue:next');
    game.choose(-15);
    expect(game.state().slips).toBe(1);
    game.handle.destroy();
    game.fake.fireTimers();
    game.fake.frames(1_000);
    expect(game.fake.results).toEqual([]);
    expect([...game.fake.containers.keys()].filter((id) => id.startsWith('dialogue:'))).toEqual([]);
    expect(game.fake.scene.events.count('update')).toBe(0);
    expect(game.fake.scene.game.events.count('blur')).toBe(0);
  });

  it('destroy() während des Banners: kein finish', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    for (let i = 0; i < 5; i++) {
      game.choose(0);
      tapTarget('dialogue:next');
    }
    game.handle.destroy();
    game.fake.fireTimers();
    expect(game.fake.results).toEqual([]);
  });
});

describe('Rückmeldung für den Ton', () => {
  it('meldet je Antwort genau eine Rückmeldung: Treffer bei freundlich, Fehler bei belehrend', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    game.choose(20);
    game.choose(-15);
    expect(game.fake.outcomes).toEqual(['hit']);
    tapTarget('dialogue:next');
    game.choose(-15);
    expect(game.fake.outcomes).toEqual(['hit', 'miss']);
  });

  it('meldet Stille am Tisch einmal als Fehler', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    game.fake.frames(26_000);
    expect(game.fake.outcomes).toEqual(['miss']);
  });
});

describe('Darstellung und Lesbarkeit', () => {
  it('Felder: drei untereinander, mindestens 100 × 100, Lücken mindestens 20, im Spielfeld', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    const fields = game.state().answers;
    expect(fields).toHaveLength(3);
    for (const field of fields) {
      expect(field.width).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
      expect(field.height).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
      expect(field.x).toBeGreaterThanOrEqual(0);
      expect(field.x + field.width).toBeLessThanOrEqual(720);
    }
    for (let i = 1; i < fields.length; i++) {
      const above = fields[i - 1];
      const below = fields[i];
      if (above && below) expect(below.y - (above.y + above.height)).toBeGreaterThanOrEqual(20);
    }
  });

  it('Flächen überlappen sich nicht und passen auch mit Vorschau-Streifen ins Spielfeld', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    game.choose(20);
    const rects = [...game.fake.containers.entries()]
      .filter(([id]) => id.startsWith('dialogue:'))
      .map(([id, rect]) => [id, rect as { x: number; y: number; width: number; height: number }] as const);
    expect(rects.map(([id]) => id).sort()).toEqual(
      ['dialogue:answer:0', 'dialogue:answer:1', 'dialogue:answer:2', 'dialogue:bar', 'dialogue:card', 'dialogue:mood', 'dialogue:nav', 'dialogue:reaction'].sort(),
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

  it('Alle Texte mindestens 32 Spielpixel, in jeder Phase', () => {
    const game = startGame();
    const check = (): void => {
      for (const text of game.fake.texts) expect(fontSize(text), text.text).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    };
    check();
    tapTarget('dialogue:start');
    check();
    game.choose(-15);
    check();
    tapTarget('dialogue:next');
    tapTarget('dialogue:pause');
    check();
  });

  it('Gleiche Felder: vor dem ersten Tipp sehen alle drei bis auf den Text gleich aus', () => {
    const game = startGame();
    tapTarget('dialogue:start');
    expect(fieldBackground(1)).toEqual(fieldBackground(0));
    expect(fieldBackground(2)).toEqual(fieldBackground(0));
    const styleOf = (index: number) =>
      game.fake.texts.filter((text) => text.container === answerTargetId(index) && !text.destroyed).map((text) => [text.style, text.color]);
    expect(styleOf(1)).toEqual(styleOf(0));
    expect(styleOf(2)).toEqual(styleOf(0));
    const fields = game.state().answers;
    expect(new Set(fields.map((field) => `${field.width}x${field.height}`)).size).toBe(1);
  });

  it('Antworten passen in höchstens drei Zeilen des Feldes (Umbruchbreite 600)', () => {
    for (const round of Object.values(TEXTS)) {
      for (const key of ['friendly', 'evasive', 'lecturing'] as const) {
        if (!(key in round)) continue;
        const text = (round as Record<string, string>)[key] ?? '';
        expect(Math.ceil((text.length * 17) / 600), text).toBeLessThanOrEqual(3);
      }
    }
    expect(t('dialogue.next')).toBe('Weiter');
  });
});
