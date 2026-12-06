import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  AREAS,
  getCharacterData,
  getCharacters,
  getLevel,
  getLevels,
  getPathStationIds,
  MECHANICS,
} from '../../../src/content';
import levelSchema from '../../../src/content/schemas/level.schema.json';
import { bookResult, createInitialState, getCharacter, isUnlocked, LIFE_VALUE_KEYS } from '../../../src/core';
import { t } from '../../../src/i18n';

const DATA_DIR = new URL('../../../src/content/data/', import.meta.url);

function idsInFolder(folder: string): string[] {
  return readdirSync(fileURLToPath(new URL(`${folder}/`, DATA_DIR)))
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.replace(/\.json$/, ''))
    .sort();
}

describe('Fünf Figuren, eine je Stufe', () => {
  it('Alle Figuren abfragen: Tom, Mia, Jonas, Aylin, Helga mit Stufen 1 bis 5', () => {
    expect(getCharacters().map((character) => [character.id, character.stage])).toEqual([
      ['tom', 1],
      ['mia', 2],
      ['jonas', 3],
      ['aylin', 4],
      ['helga', 5],
    ]);
  });

  it('Texte einer Figur kommen über ihre Schlüssel aus locales/de.json', () => {
    const jonas = getCharacterData('jonas');
    expect(jonas).toBeDefined();
    if (!jonas) return;
    expect(t(jonas.nameKey)).toBe('Jonas');
    expect(t(jonas.stageNameKey)).toBe('Im Umstieg');
    expect(t(jonas.descriptionKey)).toBe('31, IT-Berater, plant alles in Listen');
  });

  it('Stufenbezeichnungen aller Figuren', () => {
    expect(getCharacters().map((character) => t(character.stageNameKey))).toEqual([
      'Allesesser',
      'Vegetarier',
      'Im Umstieg',
      'Frisch vegan',
      'Langjährig vegan',
    ]);
  });

  it('Unterscheidbare Farben: #RRGGBB und paarweise verschieden', () => {
    const colors = getCharacters().map((character) => character.color);
    for (const color of colors) expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(new Set(colors.map((color) => color.toUpperCase())).size).toBe(colors.length);
  });

  it('unbekannte Figur ist nicht vorhanden', () => {
    expect(getCharacterData('gibt-es-nicht')).toBeUndefined();
  });
});

describe('Verfügbarkeit im MVP', () => {
  it('Nur Jonas verfügbar', () => {
    expect(Object.fromEntries(getCharacters().map((character) => [character.id, character.available]))).toEqual({
      tom: false,
      mia: false,
      jonas: true,
      aylin: false,
      helga: false,
    });
  });
});

describe('Level-Pfad von Jonas', () => {
  it('Stationen in Reihenfolge', () => {
    expect(getPathStationIds('jonas')).toEqual(['jonas-01', 'jonas-02', 'jonas-03', 'jonas-04', 'jonas-05']);
  });

  it('Daten der Stationen jonas-01 bis jonas-04', () => {
    const summary = ['jonas-01', 'jonas-02', 'jonas-03', 'jonas-04'].map((id) => {
      const level = getLevel(id);
      return level && [t(level.titleKey), level.mechanic, level.area, level.affectedLifeValues];
    });
    expect(summary).toEqual([
      ['Der große Wocheneinkauf', 'reaction', 'shopping-cooking', ['budget', 'serenity']],
      ['Das Kleingedruckte', 'hidden-object', 'shopping-cooking', ['serenity']],
      ['Kuchen ohne Ei', 'puzzle', 'shopping-cooking', ['relationships', 'budget']],
      ['Sonntagsessen bei Mias Eltern', 'dialogue', 'social', ['relationships', 'serenity']],
    ]);
  });

  it('Quiz-Station jonas-05 ohne Lebensbereich und ohne Lebenswerte', () => {
    const level = getLevel('jonas-05');
    expect(level && t(level.titleKey)).toBe('Die erste Woche');
    expect(level?.mechanic).toBe('quiz');
    expect(level?.area).toBeUndefined();
    expect(level?.affectedLifeValues).toEqual([]);
  });

  it('Figur ohne Pfad: Mia hat eine leere Liste', () => {
    expect(getPathStationIds('mia')).toEqual([]);
  });

  it('Unbekannte Figur hat einen leeren Pfad', () => {
    expect(getPathStationIds('gibt-es-nicht')).toEqual([]);
  });

  it('Unbekanntes Level ist nicht vorhanden statt eines Fehlers', () => {
    expect(getLevel('jonas-09')).toBeUndefined();
  });
});

describe('Pfad passt zum Spielkern', () => {
  it('Freischaltung mit echten Daten: 1 Stern an jonas-01 öffnet jonas-02, jonas-03 bleibt gesperrt', () => {
    const path = getPathStationIds('jonas');
    const result = bookResult(createInitialState(), { characterId: 'jonas', path, stationId: 'jonas-01', stars: 1 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { stars } = getCharacter(result.state, 'jonas');
    expect(isUnlocked(stars, path, 'jonas-02')).toBe(true);
    expect(isUnlocked(stars, path, 'jonas-03')).toBe(false);
  });
});

describe('Neuer Datensatz ohne Code', () => {
  it('Level-Ordner bestimmt die Level', () => {
    expect(getLevels().map((level) => level.id).sort()).toEqual(idsInFolder('levels'));
  });

  it('Figuren-Ordner bestimmt die Figuren', () => {
    expect(getCharacters().map((character) => character.id).sort()).toEqual(idsInFolder('characters'));
  });
});

describe('Typen passen zum Schema', () => {
  it('MECHANICS und AREAS sind gleich den Aufzählungen im Level-Schema', () => {
    expect([...MECHANICS]).toEqual(levelSchema.properties.mechanic.enum);
    expect([...AREAS]).toEqual(levelSchema.properties.area.enum);
    expect([...LIFE_VALUE_KEYS]).toEqual(levelSchema.properties.affectedLifeValues.items.enum);
  });
});

describe('Rückgaben sind eingefroren', () => {
  it('Figurenliste, Figur, Pfad und Level lassen sich nicht verändern', () => {
    expect(Object.isFrozen(getCharacters())).toBe(true);
    expect(Object.isFrozen(getCharacterData('jonas'))).toBe(true);
    expect(Object.isFrozen(getPathStationIds('jonas'))).toBe(true);
    expect(Object.isFrozen(getPathStationIds('mia'))).toBe(true);
    expect(Object.isFrozen(getLevel('jonas-01'))).toBe(true);
    expect(Object.isFrozen(getLevel('jonas-01')?.affectedLifeValues)).toBe(true);
    expect(Object.isFrozen(getLevels())).toBe(true);
  });
});
