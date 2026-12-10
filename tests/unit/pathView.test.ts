import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; die echte Registry lädt die Minispiele, die Phaser erst beim Start nutzen.
vi.mock('phaser', () => ({ default: {} }));
import { getLevel, getPathStationIds } from '../../src/content';
import type { StationStars } from '../../src/core';
import type { LevelData, Mechanic } from '../../src/content';
import { buildPathView, resolveStationAction } from '../../src/ui/pathView';

const JONAS = getPathStationIds('jonas');

function view(stars: StationStars) {
  return buildPathView(stars, JONAS, getLevel);
}

describe('buildPathView mit Jonas’ echten Stationen', () => {
  it('Neuer Spielstand: Station 1 offen mit 0, 2–5 gesperrt, nächste ist Station 1', () => {
    const path = view({});
    expect(path.stations.map((s) => [s.id, s.state, s.stars])).toEqual([
      ['jonas-01', 'open', 0],
      ['jonas-02', 'locked', null],
      ['jonas-03', 'locked', null],
      ['jonas-04', 'locked', null],
      ['jonas-05', 'locked', null],
    ]);
    expect(path.stations.filter((s) => s.next).map((s) => s.id)).toEqual(['jonas-01']);
    expect(path.nextStationId).toBe('jonas-01');
    expect(path.stations.map((s) => s.number)).toEqual([1, 2, 3, 4, 5]);
  });

  it('Gespielte Stationen: 2/0 → 1 und 2 offen, 3–5 gesperrt, nächste ist Station 2', () => {
    const path = view({ 'jonas-01': 2, 'jonas-02': 0 });
    expect(path.stations.map((s) => [s.id, s.state, s.stars])).toEqual([
      ['jonas-01', 'open', 2],
      ['jonas-02', 'open', 0],
      ['jonas-03', 'locked', null],
      ['jonas-04', 'locked', null],
      ['jonas-05', 'locked', null],
    ]);
    expect(path.stations.filter((s) => s.next).map((s) => s.id)).toEqual(['jonas-02']);
    expect(path.nextStationId).toBe('jonas-02');
  });

  it('Alle Stationen bestanden: alle offen mit 3, keine hervorgehoben', () => {
    const all = Object.fromEntries(JONAS.map((id) => [id, 3 as const]));
    const path = view(all);
    expect(path.stations.every((s) => s.state === 'open' && s.stars === 3)).toBe(true);
    expect(path.stations.some((s) => s.next)).toBe(false);
    expect(path.nextStationId).toBeNull();
    expect(path.totalStars).toBe(15);
  });

  it('Sternesumme: 2 von 15 und 0 von 15', () => {
    expect(view({ 'jonas-01': 2, 'jonas-02': 0 })).toMatchObject({ totalStars: 2, maxStars: 15 });
    expect(view({})).toMatchObject({ totalStars: 0, maxStars: 15 });
  });

  it('Sterne an Stationen außerhalb des Pfads zählen nicht zur Summe', () => {
    expect(view({ 'jonas-01': 1, 'mia-01': 3 }).totalStars).toBe(1);
  });

  it('nur jonas-05 ist eine Quiz-Station', () => {
    const path = view({});
    expect(path.stations.filter((s) => s.kind === 'quiz').map((s) => s.id)).toEqual(['jonas-05']);
    expect(path.stations.find((s) => s.id === 'jonas-01')).toMatchObject({
      kind: 'minigame',
      mechanic: 'reaction',
      titleKey: 'levels.jonas-01.title',
      affectedLifeValues: ['budget', 'serenity'],
    });
  });

  it('Station mit 0 Sternen nach bestandener Vorgängerin bleibt nächste, auch wenn später gespielt wurde', () => {
    const path = view({ 'jonas-01': 1, 'jonas-02': 0 });
    expect(path.nextStationId).toBe('jonas-02');
    expect(path.stations.find((s) => s.id === 'jonas-03')?.state).toBe('locked');
  });
});

describe('resolveStationAction', () => {
  const level = (mechanic: Mechanic): LevelData => ({
    id: 'x-01',
    titleKey: 'levels.jonas-01.title',
    mechanic,
    affectedLifeValues: [],
  });
  const registry = (mechanic: Mechanic): unknown => (mechanic === 'reaction' ? { mechanic } : undefined);

  it('Station mit Minispiel startet es', () => {
    expect(resolveStationAction(level('reaction'), registry, { open: true })).toBe('play');
  });

  it('Station ohne Minispiel zeigt „Kommt bald!“', () => {
    expect(resolveStationAction(level('puzzle'), registry, { open: true })).toBe('comingSoon');
  });

  it('Quiz-Station ohne gebautes Quiz zeigt „Kommt bald!“', () => {
    expect(resolveStationAction(level('quiz'), registry, { open: true })).toBe('comingSoon');
  });

  it('gesperrte Station bleibt gesperrt, auch mit Minispiel', () => {
    expect(resolveStationAction(level('reaction'), registry, { open: false })).toBe('locked');
    expect(resolveStationAction(level('puzzle'), registry, { open: false })).toBe('locked');
  });
});

describe('resolveStationAction mit Vorschau', () => {
  const level = (mechanic: Mechanic): LevelData => ({
    id: 'x-01',
    titleKey: 'levels.jonas-01.title',
    mechanic,
    affectedLifeValues: [],
  });
  const registry = (mechanic: Mechanic): unknown => (mechanic === 'reaction' ? { mechanic } : undefined);

  it.each([
    [true, 'reaction', false, 'play'],
    [true, 'reaction', true, 'previewPlay'],
    [true, 'puzzle', false, 'comingSoon'],
    [true, 'puzzle', true, 'comingSoon'],
    [false, 'reaction', false, 'locked'],
    [false, 'reaction', true, 'locked'],
    [false, 'puzzle', false, 'locked'],
    [false, 'puzzle', true, 'locked'],
  ] as const)('offen %s, Mechanik %s, Vorschau %s → %s', (open, mechanic, preview, action) => {
    expect(resolveStationAction(level(mechanic), registry, { open, preview })).toBe(action);
  });
});

describe('resolveStationAction für Station 2 bis 5 mit echter Registry', () => {
  const station2 = getLevel('jonas-02');

  it('Station 2 bis 4 offen → play, in der Vorschau previewPlay, gesperrt → locked; Station 5 (Quiz) → play', async () => {
    const { getMinigame } = await import('../../src/minigames/registry');
    if (station2 === undefined) throw new Error('jonas-02 fehlt');
    expect(resolveStationAction(station2, getMinigame, { open: true })).toBe('play');
    expect(resolveStationAction(station2, getMinigame, { open: true, preview: true })).toBe('previewPlay');
    expect(resolveStationAction(station2, getMinigame, { open: false })).toBe('locked');
    const station3 = getLevel('jonas-03');
    if (station3 === undefined) throw new Error('jonas-03 fehlt');
    expect(resolveStationAction(station3, getMinigame, { open: true })).toBe('play');
    expect(resolveStationAction(station3, getMinigame, { open: true, preview: true })).toBe('previewPlay');
    const station4 = getLevel('jonas-04');
    if (station4 === undefined) throw new Error('jonas-04 fehlt');
    expect(resolveStationAction(station4, getMinigame, { open: true })).toBe('play');
    expect(resolveStationAction(station4, getMinigame, { open: true, preview: true })).toBe('previewPlay');
    const station5 = getLevel('jonas-05');
    if (station5 === undefined) throw new Error('jonas-05 fehlt');
    expect(resolveStationAction(station5, getMinigame, { open: true })).toBe('play');
    expect(resolveStationAction(station5, getMinigame, { open: true, preview: true })).toBe('previewPlay');
    // Ohne registriertes Minispiel (leere Registry) bleibt es beim Overlay
    expect(resolveStationAction(station5, () => undefined, { open: true })).toBe('comingSoon');
  });
});
