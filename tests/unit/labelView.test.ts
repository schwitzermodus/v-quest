import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; labelView nutzt Phaser nur als Typ, makeTappable wird ersetzt.
vi.mock('phaser', () => ({ default: {} }));
vi.mock('../../src/ui/tapTarget', async () => (await import('./fakeScene')).tapTargetMock);
import { COLORS } from '../../src/config';
import { chipStyle, createLabelView } from '../../src/minigames/hiddenObject/labelView';
import { CHIP_WRAP, type ChipMark } from '../../src/minigames/hiddenObject/rules';
import type { SceneUi } from '../../src/ui/sceneUi';
import { createFakeHost, FakeObject, FakeText, targets, tapTarget } from './fakeScene';

function build(chips: { name: string; mark: ChipMark }[]) {
  const fake = createFakeHost();
  const taps: number[] = [];
  const view = createLabelView(fake.scene as never, fake.ui as unknown as SceneUi, {
    top: 120,
    title: 'Fruchtgummi Regenbogen',
    ingredientsLabel: 'Zutaten:',
    chips,
    onTap: (index) => taps.push(index),
  });
  /** Zeichen-Aufrufe und Text eines Feldes. */
  const chip = (index: number) => {
    const root = fake.created.filter((object) => object.kind === 'container' && object.children.some((child) => child.kind === 'container'))[index + 1];
    const body = root?.children[0] as FakeObject;
    const graphics = body.children.find((child) => child.kind === 'graphics') as FakeObject;
    const text = body.children.find((child) => child instanceof FakeText) as FakeText;
    return { root: root as FakeObject, body, graphics, text };
  };
  return { fake, view, taps, chip };
}

describe('labelView: Gleiche Felder', () => {
  it('offene Felder „Gelatine“ und „Pektin“ sind bis auf den Namen gleich gezeichnet', () => {
    const { chip } = build([
      { name: 'Apfelmark', mark: 'open' },
      { name: 'Maisstärke', mark: 'open' },
      { name: 'Gelatine', mark: 'open' },
      { name: 'Pektin', mark: 'open' },
    ]);
    const gelatine = chip(2);
    const pectin = chip(3);
    expect(gelatine.text.text).toBe('Gelatine');
    expect(pectin.text.text).toBe('Pektin');
    expect(gelatine.graphics.calls).toEqual(pectin.graphics.calls);
    expect(gelatine.text.style).toEqual(pectin.text.style);
    expect(gelatine.text.color).toBe(pectin.text.color);
    expect(gelatine.body.alpha).toBe(pectin.body.alpha);
    // gleiche Zeile → gleiche Höhe, Spalten nur nach Index
    expect(gelatine.root.y).toBe(pectin.root.y);
  });

  it('die Eingabe eines Feldes kennt kein „tierisch“', () => {
    // Typ-Beleg: LabelChipInput hat nur Name und Zustand
    const input: Parameters<typeof createLabelView>[2]['chips'][number] = { name: 'Gelatine', mark: 'open' };
    expect(Object.keys(input).sort()).toEqual(['mark', 'name']);
  });
});

describe('labelView: Markierungen', () => {
  it('gefunden grün mit Haken, nicht tierisch grau und halb durchsichtig, übersehen orange; Namen bleiben lesbar', () => {
    expect(chipStyle('found')).toMatchObject({ fill: COLORS.primary, textColor: COLORS.whiteText, check: true, alpha: 1 });
    expect(chipStyle('notAnimal')).toMatchObject({ textColor: COLORS.textMuted, alpha: 0.5, check: false });
    expect(chipStyle('missed')).toMatchObject({ border: COLORS.accentValue, check: false, alpha: 1 });
    expect(chipStyle('open')).toMatchObject({ fill: COLORS.card, check: false, alpha: 1 });
    const fills = (['open', 'found', 'notAnimal', 'missed'] as const).map((mark) => chipStyle(mark).fill);
    expect(new Set(fills).size).toBe(4);
  });

  it('setMark zeichnet neu: Haken nur bei gefunden, Alpha bei nicht tierisch', () => {
    const { view, chip } = build([
      { name: 'Gelatine', mark: 'open' },
      { name: 'Pektin', mark: 'open' },
      { name: 'Bienenwachs', mark: 'open' },
    ]);
    view.setMark(0, 'found');
    view.setMark(1, 'notAnimal');
    view.setMark(2, 'missed');
    expect(chip(0).graphics.calls.some((call) => call[0] === 'strokePath')).toBe(true);
    expect(chip(0).graphics.calls).toContainEqual(['fillStyle', COLORS.primary, 1]);
    expect(chip(0).text.color).toBe(COLORS.whiteText);
    expect(chip(1).body.alpha).toBe(0.5);
    expect(chip(1).graphics.calls.some((call) => call[0] === 'strokePath')).toBe(false);
    expect(chip(2).graphics.calls).toContainEqual(['lineStyle', 4, COLORS.accentValue, 1]);
    expect(chip(2).text.text).toBe('Bienenwachs');
  });
});

describe('labelView: Langes Wort mit Bindestrich', () => {
  it('„Sonnenblumen-Lecithin“ steht in zwei Zeilen „Sonnenblumen-“ und „Lecithin“', () => {
    const { chip } = build([
      { name: 'Datteln', mark: 'open' },
      { name: 'Sonnenblumen-Lecithin', mark: 'open' },
    ]);
    const text = chip(1).text;
    expect(text.text.split('\n')).toEqual(['Sonnenblumen-', 'Lecithin']);
    expect(text.width).toBeLessThanOrEqual(CHIP_WRAP);
    expect(text.style).toMatchObject({ wordWrap: { width: CHIP_WRAP, useAdvancedWrap: false } });
    expect(chip(0).text.text).toBe('Datteln');
  });
});

describe('labelView: Felder antippen', () => {
  it('jedes Feld ist ein Ziel hidden:chip:<index>; abgeschaltet wirkt kein Tipp', () => {
    const { view, taps } = build([
      { name: 'A', mark: 'open' },
      { name: 'B', mark: 'open' },
      { name: 'C', mark: 'open' },
    ]);
    expect([...targets.keys()]).toEqual(['hidden:chip:0', 'hidden:chip:1', 'hidden:chip:2']);
    tapTarget('hidden:chip:1');
    expect(taps).toEqual([1]);
    view.setEnabled(false);
    expect(tapTarget('hidden:chip:2')).toBe(false);
    expect(taps).toEqual([1]);
  });

  it('report(false) nimmt Etikett und Felder aus dem Hook, report(true) meldet sie mit Flächen', () => {
    const { view, fake } = build([
      { name: 'A', mark: 'open' },
      { name: 'B', mark: 'open' },
      { name: 'C', mark: 'open' },
    ]);
    view.report(true);
    expect(fake.containers.get('hidden:chip:2')).toEqual({ x: 30, y: 120 + 330 + 125, width: 320, height: 110 });
    expect(fake.containers.get('hidden:label')).toEqual({ x: 20, y: 250, width: 680, height: 700 });
    view.report(false);
    expect(fake.unreported.has('hidden:label')).toBe(true);
    expect(fake.unreported.has('hidden:chip:0')).toBe(true);
    expect(fake.containers.has('hidden:chip:0')).toBe(false);
    view.destroy();
    expect(fake.unreported.size).toBe(0);
    expect(fake.containers.size).toBe(0);
  });
});
