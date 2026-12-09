import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; die Registry lädt das Reaktionsspiel, das Phaser erst beim Start nutzt.
vi.mock('phaser', () => ({ default: {} }));
import { getLevel, MECHANICS } from '../../src/content';
import type { ButtonOptions, LabelOptions, MinigameHost, Rect } from '../../src/minigames/host';
import {
  createPlaceholderMinigame,
  PLACEHOLDER_CARD_IDS,
  placeholderResult,
} from '../../src/minigames/placeholder';
import { getMinigame } from '../../src/minigames/registry';
import type { MinigameInput, MinigameResult } from '../../src/minigames/types';
import { t } from '../../src/i18n';

function levelOf(id: string) {
  const level = getLevel(id);
  if (level === undefined) throw new Error(`${id} fehlt`);
  return level;
}

/** Host-Attrappe: sammelt Beschriftungen und Knöpfe, meldet Ergebnisse. */
function fakeHost() {
  const labels: LabelOptions[] = [];
  const buttons: ButtonOptions[] = [];
  const results: MinigameResult[] = [];
  const area: Rect = { x: 0, y: 120, width: 720, height: 1160 };
  const host = {
    scene: {},
    ui: {},
    area,
    addLabel: (options: LabelOptions): Rect => {
      labels.push(options);
      return { x: 0, y: options.y, width: 600, height: 40 };
    },
    addButton: (options: ButtonOptions): void => {
      buttons.push(options);
    },
    finish: (result: MinigameResult): void => {
      results.push(result);
    },
  } as unknown as MinigameHost;
  return { host, labels, buttons, results };
}

function inputFor(id: string): MinigameInput {
  return { characterId: 'jonas', level: levelOf(id), lifeValues: { relationships: 70, budget: 45, serenity: 0 }, seed: 7 };
}

function play(stars: number, isCardKnown: (id: string) => boolean = () => true, stationId = 'jonas-01') {
  const fake = fakeHost();
  const module = createPlaceholderMinigame(levelOf(stationId).mechanic, isCardKnown);
  module.start(fake.host, inputFor(stationId));
  const button = fake.buttons.find((b) => b.id === `placeholder:option:${stars}`);
  if (button === undefined) throw new Error('Knopf fehlt');
  button.onTap();
  return { ...fake, button };
}

describe('Platzhalter-Minispiel', () => {
  it('zeigt Hinweis, Stationstitel, Ausgangslage und vier Knöpfe in der Reihenfolge 3, 2, 1, 0', () => {
    const { labels, buttons } = fakeHost();
    const fake = fakeHost();
    createPlaceholderMinigame('reaction').start(fake.host, inputFor('jonas-01'));
    expect(fake.labels.map((l) => l.text)).toEqual([
      t('placeholder.notice'),
      'Der große Wocheneinkauf',
      'Ausgangslage: Beziehungen 70 · Budget 45 · Gelassenheit 0',
      t('placeholder.choose'),
    ]);
    expect(fake.buttons.map((b) => b.id)).toEqual([
      'placeholder:option:3',
      'placeholder:option:2',
      'placeholder:option:1',
      'placeholder:option:0',
    ]);
    expect(fake.buttons.map((b) => b.label)).toEqual(['3 ★ · fehlerfrei', '2 ★ · ein Fehler', '1 ★ · zwei Fehler', '0 ★ · drei Fehler']);
    for (const button of fake.buttons) {
      expect(button.width).toBeGreaterThanOrEqual(100);
      expect(button.height).toBeGreaterThanOrEqual(100);
    }
    expect(labels).toEqual([]);
    expect(buttons).toEqual([]);
  });

  it('zwei Fehler: 1 Stern, Änderungen 0, Karten whey-is-milk und vegan-label', () => {
    const { results } = play(1);
    expect(results).toEqual([
      { stars: 1, lifeValueChanges: { budget: 0, serenity: 0 }, cardIds: ['whey-is-milk', 'vegan-label'] },
    ]);
  });

  it('ohne Fehler: 3 Sterne, keine Karten, Änderungen +10', () => {
    const { results } = play(3);
    expect(results).toEqual([{ stars: 3, lifeValueChanges: { budget: 10, serenity: 10 }, cardIds: [] }]);
  });

  it('ein Fehler: 2 Sterne und genau eine Karte', () => {
    expect(play(2).results[0]).toMatchObject({ stars: 2, cardIds: ['whey-is-milk'] });
  });

  it('0 Sterne löst alle vorhandenen Beispielkarten aus, höchstens drei', () => {
    const result = play(0).results[0];
    expect(result?.stars).toBe(0);
    expect(result?.cardIds).toEqual(PLACEHOLDER_CARD_IDS.filter((id) => id !== 'gibt-es-nicht').slice(0, 3));
    expect(result?.lifeValueChanges).toEqual({ budget: -5, serenity: -5 });
  });

  it('weniger Beispielkarten als Fehler: nur zwei bekannte Karten ergeben zwei Karten', () => {
    const known = new Set(['whey-is-milk', 'vegan-label']);
    expect(play(0, (id) => known.has(id)).results[0]?.cardIds).toEqual(['whey-is-milk', 'vegan-label']);
  });

  it('fehlt eine Karte in der Mitte, rücken die übrigen nach', () => {
    expect(placeholderResult(levelOf('jonas-01'), 1, (id) => id !== 'whey-is-milk').cardIds).toEqual([
      'vegan-label',
      'b12-supplement',
    ]);
  });

  it('Quiz-Station: keine Lebenswert-Änderung', () => {
    expect(placeholderResult(levelOf('jonas-05'), 0).lifeValueChanges).toEqual({});
  });

  it('finish wirkt nur einmal, auch bei mehreren Tipps', () => {
    const fake = fakeHost();
    const finish = vi.spyOn(fake.host, 'finish');
    createPlaceholderMinigame('reaction').start(fake.host, inputFor('jonas-01'));
    for (const button of fake.buttons) button.onTap();
    expect(finish).toHaveBeenCalledTimes(1);
  });

  it('ist nicht in der Registry und gehört keiner Station', () => {
    for (const mechanic of MECHANICS) expect(getMinigame(mechanic)).not.toBe(createPlaceholderMinigame(mechanic));
    expect(getMinigame('reaction')?.start).not.toBe(createPlaceholderMinigame('reaction').start);
    expect(getMinigame('dialogue')).toBeDefined();
    expect(getMinigame('quiz')).toBeUndefined();
    expect(createPlaceholderMinigame('reaction').mechanic).toBe('reaction');
  });

  it('die vier Knöpfe liegen untereinander im freien Bereich', () => {
    const { buttons } = fakeHost();
    const fake = fakeHost();
    createPlaceholderMinigame('reaction').start(fake.host, inputFor('jonas-01'));
    const ys = fake.buttons.map((b) => b.y);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    expect(Math.min(...ys.slice(1).map((y, i) => y - (ys[i] ?? 0)))).toBeGreaterThanOrEqual(116);
    expect(buttons).toEqual([]);
  });
});

describe('Platzhalter und Startwert', () => {
  it('ignoriert den Startwert: gleiche Knöpfe und gleiches Ergebnis bei verschiedenen Startwerten', () => {
    const outcome = (seed: number) => {
      const fake = fakeHost();
      createPlaceholderMinigame('reaction').start(fake.host, { ...inputFor('jonas-01'), seed });
      fake.buttons.find((b) => b.id === 'placeholder:option:2')?.onTap();
      return { labels: fake.labels.map((l) => l.text), buttons: fake.buttons.map((b) => b.id), results: fake.results };
    };
    expect(outcome(1)).toEqual(outcome(4294967295));
  });
});
