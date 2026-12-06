import { describe, expect, it } from 'vitest';
import { getLevel, getPathStationIds } from '../../src/content';
import { bookResult, createInitialState, getCharacter, type GameState, type ResultInput } from '../../src/core';
import type { MinigameResult } from '../../src/minigames/types';
import { buildResultView, formatDelta, type ResultView } from '../../src/ui/resultView';

const PATH = getPathStationIds('jonas');
const LEVEL = getLevel('jonas-01');
if (LEVEL === undefined) throw new Error('jonas-01 fehlt');

function book(state: GameState, input: Partial<ResultInput>): GameState {
  const result = bookResult(state, { characterId: 'jonas', path: PATH, stationId: 'jonas-01', stars: 0, ...input });
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

/** Verbucht ein Ergebnis auf `state` und baut das Anzeigemodell, wie es der Rahmen tut. */
function viewAfter(state: GameState, result: Partial<MinigameResult> & { stars: number }): ResultView {
  const full: MinigameResult = { lifeValueChanges: {}, cardIds: [], ...result };
  const after = book(state, { stars: full.stars, lifeValueChanges: full.lifeValueChanges, cardIds: full.cardIds });
  return buildResultView({
    level: LEVEL!,
    path: PATH,
    before: getCharacter(state, 'jonas'),
    after: getCharacter(after, 'jonas'),
    result: full,
    seenBefore: state.seenCards,
    titleKeyOf: (id) => getLevel(id)?.titleKey,
  });
}

describe('buildResultView', () => {
  it.each([0, 1, 2, 3])('Titel für %i Sterne', (stars) => {
    const view = viewAfter(createInitialState(), { stars });
    expect(view.stars).toBe(stars);
    expect(view.titleKey).toBe(`result.title_${stars}`);
    expect(view.stationTitleKey).toBe('levels.jonas-01.title');
  });

  it('Versuch schlechter als Bestwert: Hinweis, Bestwert bleibt 3', () => {
    const view = viewAfter(book(createInitialState(), { stars: 3 }), { stars: 1 });
    expect(view.stars).toBe(1);
    expect(view.bestStars).toBe(3);
    expect(view.bestNoteKey).toBe('result.bestKept');
  });

  it('kein Bestwert-Hinweis bei erstem Versuch, Gleichstand oder Verbesserung', () => {
    expect(viewAfter(createInitialState(), { stars: 1 }).bestNoteKey).toBeNull();
    expect(viewAfter(book(createInitialState(), { stars: 2 }), { stars: 2 }).bestNoteKey).toBeNull();
    const better = viewAfter(book(createInitialState(), { stars: 1 }), { stars: 3 });
    expect(better.bestNoteKey).toBeNull();
    expect(better.bestStars).toBe(3);
  });

  it('zwei Änderungen: Budget −5 → 45, Gelassenheit +10 → 60, keine Zeile für Beziehungen', () => {
    const view = viewAfter(createInitialState(), { stars: 3, lifeValueChanges: { budget: -5, serenity: 10 } });
    expect(view.lifeValueRows).toEqual([
      { key: 'budget', delta: -5, value: 45 },
      { key: 'serenity', delta: 10, value: 60 },
    ]);
  });

  it('Begrenzung: Budget 98 und +10 zeigt +2 und Wert 100', () => {
    const state = book(createInitialState(), { stars: 3, lifeValueChanges: { budget: 48 } });
    const view = viewAfter(state, { stars: 1, lifeValueChanges: { budget: 10 } });
    expect(view.lifeValueRows).toEqual([{ key: 'budget', delta: 2, value: 100 }]);
  });

  it('keine Änderung: keine Zeile', () => {
    expect(viewAfter(createInitialState(), { stars: 2 }).lifeValueRows).toEqual([]);
    expect(viewAfter(createInitialState(), { stars: 2, lifeValueChanges: { budget: 0 } }).lifeValueRows).toEqual([]);
  });

  it('Station freigeschaltet: 0 → 1 Stern an Station 1 öffnet jonas-02', () => {
    const state = book(createInitialState(), { stars: 0 });
    const view = viewAfter(state, { stars: 1 });
    expect(view.unlockedStationId).toBe('jonas-02');
    expect(view.unlockedTitleKey).toBe('levels.jonas-02.title');
  });

  it('neuer Spielstand: 1 Stern öffnet jonas-02, 0 Sterne nichts', () => {
    expect(viewAfter(createInitialState(), { stars: 1 }).unlockedStationId).toBe('jonas-02');
    expect(viewAfter(createInitialState(), { stars: 0 }).unlockedStationId).toBeNull();
  });

  it('nichts Neues: Station 2 schon offen', () => {
    const state = book(createInitialState(), { stars: 1 });
    const view = viewAfter(state, { stars: 2 });
    expect(view.unlockedStationId).toBeNull();
    expect(view.unlockedTitleKey).toBeNull();
  });

  it('Karten mit isNew für gesehene und neue IDs', () => {
    const state = book(createInitialState(), { stars: 1, cardIds: ['whey-is-milk'] });
    const view = viewAfter(state, { stars: 1, cardIds: ['whey-is-milk', 'vegan-label'] });
    expect(view.cards).toEqual([
      { id: 'whey-is-milk', isNew: false },
      { id: 'vegan-label', isNew: true },
    ]);
  });

  it('höchstens drei Karten werden gezeigt, alle vier sind verbucht', () => {
    const cardIds = ['a', 'b', 'c', 'd'];
    const view = viewAfter(createInitialState(), { stars: 0, cardIds });
    expect(view.cards.map((card) => card.id)).toEqual(['a', 'b', 'c']);
    const state = book(createInitialState(), { stars: 0, cardIds });
    expect(state.seenCards).toEqual(cardIds);
  });
});

describe('formatDelta', () => {
  it('Vorzeichen mit echtem Minuszeichen, bei 0 ohne Vorzeichen', () => {
    expect(formatDelta(5, 'de')).toBe('+5');
    expect(formatDelta(-5, 'de')).toBe('\u22125');
    expect(formatDelta(0, 'de')).toBe('0');
  });
});
