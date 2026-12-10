import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  AREAS,
  CARD_TOPICS,
  getCard,
  getCards,
  getCharacterData,
  getCharacters,
  getDialogue,
  getLevel,
  getLevels,
  getPathStationIds,
  getQuiz,
  MECHANICS,
  PRODUCT_SHAPES,
  QUIZ_FORMATS,
} from '../../../src/content';
import cardSchema from '../../../src/content/schemas/knowledge-card.schema.json';
import levelSchema from '../../../src/content/schemas/level.schema.json';
import quizSchema from '../../../src/content/schemas/quiz.schema.json';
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

  it('Kartenordner bestimmt die Karten, die ID ist der Dateiname', () => {
    expect(getCards().map((card) => card.id).sort()).toEqual(idsInFolder('cards'));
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

  it('PRODUCT_SHAPES ist gleich der Aufzählung der Packungsformen im Level-Schema', () => {
    expect([...PRODUCT_SHAPES]).toEqual(levelSchema.$defs.product.properties.shape.enum);
  });

  it('QUIZ_FORMATS sind die Formate des Quiz-Schemas', () => {
    const formats = [quizSchema.$defs.multipleChoice, quizSchema.$defs.trueFalse, quizSchema.$defs.matching].map(
      (entry) => entry.properties.format.const,
    );
    expect([...QUIZ_FORMATS]).toEqual(formats);
  });

  it('CARD_TOPICS ist gleich der Aufzählung im Kartenschema', () => {
    expect([...CARD_TOPICS]).toEqual(cardSchema.properties.topic.enum);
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

describe('Wissenskarten', () => {
  it('Karte abfragen: Thema, Schlüssel und Quelle', () => {
    const card = getCard('whey-is-milk');
    expect(card?.topic).toBe('product');
    expect(card?.titleKey).toBe('cards.whey-is-milk.title');
    expect(card?.textKey).toBe('cards.whey-is-milk.text');
    expect(card?.source.url).toMatch(/^https:\/\//);
  });

  it('whey-is-milk und vegan-label sind vorhanden', () => {
    const ids = getCards().map((card) => card.id);
    expect(ids).toEqual(expect.arrayContaining(['whey-is-milk', 'vegan-label']));
  });

  it('Texte jeder Karte: nicht leer, Text höchstens 40 Wörter', () => {
    for (const card of getCards()) {
      expect(t(card.titleKey).trim()).not.toBe('');
      const words = t(card.textKey).trim().split(/\s+/);
      expect(words.length).toBeGreaterThan(0);
      expect(words.length).toBeLessThanOrEqual(40);
    }
  });

  it('Nährstoff-Karte verweist auf ärztlichen Rat', () => {
    const card = getCard('b12-supplement');
    if (card === undefined) return;
    expect(t(card.textKey)).toMatch(/Ärztin|Arzt|ärztlich/);
  });

  it('unbekannte Karte ist nicht vorhanden statt eines Fehlers', () => {
    expect(getCard('gibt-es-nicht')).toBeUndefined();
  });

  it('Rückgaben sind eingefroren', () => {
    expect(Object.isFrozen(getCards())).toBe(true);
    expect(Object.isFrozen(getCard('whey-is-milk'))).toBe(true);
    expect(Object.isFrozen(getCard('whey-is-milk')?.source)).toBe(true);
  });
});

describe('Daten des Wocheneinkaufs', () => {
  const reaction = getLevel('jonas-01')?.reaction;
  const names = (vegan: boolean): string[] =>
    (reaction?.products ?? []).filter((product) => product.vegan === vegan).map((product) => t(product.nameKey));

  it('Regelwerte abfragen: Ziel 15, 75 s, Steigerung 20 %, Grundgeld 20 €, keine Karte für Durchgerutschtes', () => {
    expect(reaction).toBeDefined();
    expect(reaction?.goal).toBe(15);
    expect(reaction?.durationSeconds).toBe(75);
    expect(reaction?.tempoIncreasePercent).toBe(20);
    expect(reaction?.baseMoney).toBe(20);
    expect(Object.keys(reaction ?? {}).sort()).toEqual(['baseMoney', 'durationSeconds', 'goal', 'products', 'tempoIncreasePercent']);
  });

  it('Vegane Produkte', () => {
    expect(names(true).sort()).toEqual(
      [
        'Haferflocken',
        'Linsen',
        'Reis',
        'Kartoffeln',
        'Zwiebeln',
        'Karotten',
        'Kichererbsen',
        'Haferdrink',
        'Tofu',
        'Erbsen-Protein',
        'Veganer Käse',
        'Vegane Würstchen',
      ].sort(),
    );
  });

  it('Nicht vegane Produkte: nur Whey-Pulver verweist auf eine Karte, nämlich whey-is-milk', () => {
    expect(names(false).sort()).toEqual(['Kuhmilch', 'Butter', 'Eier', 'Gouda', 'Whey-Pulver'].sort());
    const withCard = (reaction?.products ?? []).filter((product) => product.cardId !== undefined);
    expect(withCard.map((product) => [product.id, product.cardId])).toEqual([['whey', 'whey-is-milk']]);
    expect(withCard.every((product) => !product.vegan)).toBe(true);
  });

  it('Keine heiklen Produkte: kein Fleisch, Fisch, Wurst ohne „Vegane“, Honig, Äpfel', () => {
    const forbidden = [/fleisch/i, /fisch/i, /lachs/i, /thunfisch/i, /schinken/i, /speck/i, /hähnchen|huhn|hühn/i, /honig/i, /apfel|äpfel/i, /gelatine/i, /schwein|rind|kalb|lamm/i];
    for (const product of reaction?.products ?? []) {
      const name = t(product.nameKey);
      for (const pattern of forbidden) expect(name, `${product.id}`).not.toMatch(pattern);
      if (/wurst|würst/i.test(name)) expect(name, product.id).toMatch(/^Vegane /);
    }
  });

  it('Rückgaben sind eingefroren', () => {
    expect(Object.isFrozen(reaction)).toBe(true);
    expect(Object.isFrozen(reaction?.products[0])).toBe(true);
  });
});

describe('Karten zu versteckten tierischen Zutaten', () => {
  const NEW_CARDS = ['gelatine', 'glazing-agents', 'carmine', 'lactose'] as const;

  it('Neue Karten vorhanden: Produktwissen, Titel, höchstens 40 Wörter, Quelle der Verbraucherzentrale', () => {
    for (const id of NEW_CARDS) {
      const card = getCard(id);
      expect(card, id).toBeDefined();
      if (!card) continue;
      expect(card.topic).toBe('product');
      expect(t(card.titleKey).trim()).not.toBe('');
      expect(t(card.textKey).trim().split(/\s+/).length).toBeLessThanOrEqual(40);
      const host = new URL(card.source.url).hostname;
      expect(host, id).toMatch(/(^|\.)(verbraucherzentrale\.de|verbraucherzentrale\.nrw|vzhh\.de)$/);
      expect(card.source.accessed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('Ton der Karten: keine Begriffe zu Tierleid', () => {
    const forbidden = [/schlacht/i, /töten|tötung|getötet/i, /lebend/i, /leid/i];
    for (const id of NEW_CARDS) {
      const card = getCard(id);
      const text = card ? `${t(card.titleKey)} ${t(card.textKey)}` : '';
      for (const pattern of forbidden) expect(text, id).not.toMatch(pattern);
    }
  });
});

describe('Daten des Kleingedruckten', () => {
  const block = getLevel('jonas-02')?.hiddenObject;
  const ingredient = (id: string) => block?.ingredients.find((entry) => entry.id === id);

  it('Regelwerte abfragen: Grundzeit 60 s, sechs Listen, zusammen sechs tierische Zutaten', () => {
    expect(block).toBeDefined();
    expect(block?.baseSeconds).toBe(60);
    expect(block?.lists).toHaveLength(6);
    const animalCount = (block?.lists ?? [])
      .flatMap((list) => list.ingredients)
      .filter((id) => ingredient(id)?.animal === true).length;
    expect(animalCount).toBe(6);
  });

  it('Listen und tierische Zutaten', () => {
    const summary = (block?.lists ?? []).map((list) => [
      t(list.nameKey),
      list.ingredients.filter((id) => ingredient(id)?.animal === true).map((id) => t(ingredient(id)?.nameKey ?? '')),
    ]);
    expect(summary).toEqual([
      ['Fruchtgummi Regenbogen', ['Gelatine', 'Bienenwachs']],
      ['Schoko-Knusperkugeln', ['Schellack']],
      ['Himbeer-Pudding', ['Karmin']],
      ['Proteinriegel Powerpaket', ['Molkenpulver']],
      ['Paprika-Chips Knusperwelle', ['Laktose']],
      ['Kokos-Curry Sonntagstopf', []],
    ]);
  });

  it('Karten an den Zutaten', () => {
    const withCard = (block?.ingredients ?? []).filter((entry) => entry.cardId !== undefined);
    expect(Object.fromEntries(withCard.map((entry) => [t(entry.nameKey), entry.cardId]))).toEqual({
      Gelatine: 'gelatine',
      Bienenwachs: 'glazing-agents',
      Schellack: 'glazing-agents',
      Karmin: 'carmine',
      Molkenpulver: 'whey-is-milk',
      Laktose: 'lactose',
    });
    expect(withCard.every((entry) => entry.animal)).toBe(true);
    for (const entry of withCard) expect(getCard(entry.cardId ?? '')).toBeDefined();
  });

  it('Nicht tierische Stolpersteine', () => {
    const names = (block?.ingredients ?? []).filter((entry) => !entry.animal).map((entry) => t(entry.nameKey));
    expect(names).toEqual(
      expect.arrayContaining([
        'Kakaobutter',
        'Kokosmilch',
        'Erdnussbutter',
        'Sonnenblumen-Lecithin',
        'Carnaubawachs',
        'Pektin',
        'Agar-Agar',
        'Rote Bete',
      ]),
    );
  });

  it('Keine mehrdeutigen Zutaten, keine Marken- oder Tiernamen in Produktnamen', () => {
    const ambiguous = [/mono/i, /diglycerid/i, /aroma/i, /vitamin\s*d/i, /glycerin/i, /stearat/i, /zucker/i, /saft/i, /wein/i];
    for (const entry of block?.ingredients ?? []) {
      const name = t(entry.nameKey);
      for (const pattern of ambiguous) expect(name, entry.id).not.toMatch(pattern);
      // Lecithin nur mit Pflanzenangabe
      if (/lecithin/i.test(name)) expect(name, entry.id).toMatch(/sonnenblumen|soja|raps/i);
    }
    const animals = [/kuh/i, /schwein/i, /rind/i, /huhn|hühn|hähn/i, /fisch/i, /biene/i, /laus|läuse/i, /schaf/i, /ziege/i, /kalb/i, /lamm/i];
    for (const list of block?.lists ?? []) {
      const name = t(list.nameKey);
      for (const pattern of animals) expect(name, list.id).not.toMatch(pattern);
      for (const pattern of ambiguous) expect(name, list.id).not.toMatch(pattern);
    }
  });

  it('Rückgaben sind eingefroren', () => {
    expect(Object.isFrozen(block)).toBe(true);
    expect(Object.isFrozen(block?.lists[0]?.ingredients)).toBe(true);
  });
});

describe('Daten von Kuchen ohne Ei', () => {
  const block = getLevel('jonas-03')?.puzzle;

  it('Regelwerte abfragen: Grundgeld 4 €, drei Schritte mit je drei passenden und einer nicht passenden Zutat', () => {
    expect(block).toBeDefined();
    expect(block?.baseMoney).toBe(4);
    expect(block?.slots.map((slot) => [slot.id, t(slot.labelKey)])).toEqual([
      ['egg', 'Ei'],
      ['butter', 'Butter'],
      ['milk', 'Milch'],
    ]);
    for (const slot of block?.slots ?? []) {
      expect(slot.options).toHaveLength(4);
      expect(slot.options.filter((option) => option.fit)).toHaveLength(3);
      expect(slot.options.filter((option) => !option.fit)).toHaveLength(1);
    }
  });

  it('Zutaten und Preise', () => {
    const summary = (block?.slots ?? []).map((slot) => slot.options.map((option) => [t(option.nameKey), option.price, option.fit]));
    expect(summary).toEqual([
      [['Apfelmus', 1, true], ['Leinsamen-Ei', 2, true], ['Seidentofu', 3, true], ['Quark', 2, false]],
      [['Rapsöl', 2, true], ['Pflanzenmargarine', 3, true], ['Kokosöl', 4, true], ['Butterschmalz', 3, false]],
      [['Haferdrink', 1, true], ['Sojadrink', 2, true], ['Mandeldrink', 3, true], ['Buttermilch', 1, false]],
    ]);
  });

  it('Karten an den Zutaten: Quark, Butterschmalz, Buttermilch; keine passende Zutat mit Karte', () => {
    const options = (block?.slots ?? []).flatMap((slot) => slot.options);
    const withCard = options.filter((option) => option.cardId !== undefined);
    expect(Object.fromEntries(withCard.map((option) => [t(option.nameKey), option.cardId]))).toEqual({
      Quark: 'egg-substitutes',
      Butterschmalz: 'butter-substitutes',
      Buttermilch: 'milk-substitutes',
    });
    expect(withCard.every((option) => !option.fit)).toBe(true);
    for (const option of withCard) expect(getCard(option.cardId ?? '')).toBeDefined();
  });

  it('Neue Karten: Praxistipps mit Quelle von ProVeg, höchstens 40 Wörter, kein Tierleid', () => {
    const forbidden = [/schlacht/i, /töten|tötung|getötet/i, /leid/i];
    for (const id of ['egg-substitutes', 'butter-substitutes', 'milk-substitutes']) {
      const card = getCard(id);
      expect(card, id).toBeDefined();
      if (!card) continue;
      expect(card.topic).toBe('practice');
      expect(new URL(card.source.url).hostname).toBe('proveg.org');
      expect(t(card.textKey).trim().split(/\s+/).length).toBeLessThanOrEqual(40);
      for (const pattern of forbidden) expect(`${t(card.titleKey)} ${t(card.textKey)}`, id).not.toMatch(pattern);
    }
  });

  it('Rückgaben sind eingefroren', () => {
    expect(Object.isFrozen(block)).toBe(true);
    expect(Object.isFrozen(block?.slots[0]?.options)).toBe(true);
  });
});

describe('Daten von Sonntagsessen bei Mias Eltern', () => {
  const level = getLevel('jonas-04');
  const dialogue = getDialogue(level?.dialogueId ?? '');

  it('Aufbau abfragen: Verweis auf jonas-04-sunday-lunch, 5 Runden mit je +20, 0 und −15', () => {
    expect(level?.dialogueId).toBe('jonas-04-sunday-lunch');
    expect(dialogue?.id).toBe('jonas-04-sunday-lunch');
    expect(dialogue?.rounds).toHaveLength(5);
    for (const round of dialogue?.rounds ?? []) {
      expect(round.answers.map((answer) => answer.moodChange).sort((a, b) => a - b)).toEqual([-15, 0, 20]);
      for (const answer of round.answers) expect(t(answer.reactionKey ?? '').trim()).not.toBe('');
    }
  });

  it('Sprecher: Mias Mutter, Mias Onkel, Mias Vater, Tom und Mias Tante', () => {
    expect(dialogue?.rounds.map((round) => t(round.speakerKey))).toEqual(['Mias Mutter', 'Mias Onkel', 'Mias Vater', 'Tom', 'Mias Tante']);
  });

  it('Karten an den Antworten: Runde 2 −15 → plant-protein, Runde 5 −15 → b12-supplement, sonst keine', () => {
    const withCard = (dialogue?.rounds ?? []).flatMap((round, index) =>
      round.answers.filter((answer) => answer.cardId !== undefined).map((answer) => [index + 1, answer.moodChange, answer.cardId]),
    );
    expect(withCard).toEqual([
      [2, -15, 'plant-protein'],
      [5, -15, 'b12-supplement'],
    ]);
    for (const [, , id] of withCard) expect(getCard(String(id))).toBeDefined();
  });

  it('Karte plant-protein: Nährstoffwissen, höchstens 40 Wörter, ärztlicher Rat, Quelle', () => {
    const card = getCard('plant-protein');
    expect(card?.topic).toBe('nutrition');
    expect(t(card?.textKey ?? '').trim().split(/\s+/).length).toBeLessThanOrEqual(40);
    expect(t(card?.textKey ?? '')).toMatch(/Ärztin|Arzt|ärztlich/);
    expect(card?.source.url).toMatch(/^https:\/\//);
  });

  it('Ton: keine Begriffe zu Tierleid in Sprüchen, Antworten und Reaktionen', () => {
    const forbidden = [/schlacht/i, /töten|tötung|getötet/i, /leid/i, /qual/i];
    const keys = (dialogue?.rounds ?? []).flatMap((round) => [round.promptKey, ...round.answers.flatMap((answer) => [answer.textKey, answer.reactionKey ?? ''])]);
    for (const key of keys) for (const pattern of forbidden) expect(t(key), key).not.toMatch(pattern);
  });

  it('Unbekannter Dialog ist nicht vorhanden; Rückgaben sind eingefroren', () => {
    expect(getDialogue('gibt-es-nicht')).toBeUndefined();
    expect(Object.isFrozen(dialogue)).toBe(true);
    expect(Object.isFrozen(dialogue?.rounds[0]?.answers)).toBe(true);
  });
});

describe('Daten der Quiz-Station', () => {
  const level = getLevel('jonas-05');
  const quiz = getQuiz(level?.quizId ?? '');
  const LEVEL_OF_CARD: Readonly<Record<string, number>> = {
    'whey-is-milk': 1,
    'vegan-label': 1,
    gelatine: 2,
    carmine: 2,
    'glazing-agents': 2,
    'egg-substitutes': 3,
    'butter-substitutes': 3,
    'milk-substitutes': 3,
    'plant-protein': 4,
    'b12-supplement': 4,
  };

  it('Quiz abfragen: jonas-05 zeigt auf jonas-05-first-week, fünf Fragen, jedes Format, Quelle und Karte je Frage', () => {
    expect(level?.quizId).toBe('jonas-05-first-week');
    expect(quiz?.id).toBe('jonas-05-first-week');
    expect(t(quiz?.titleKey ?? '')).toBe('Die erste Woche');
    expect(quiz?.questions).toHaveLength(5);
    expect(new Set(quiz?.questions.map((question) => question.format))).toEqual(new Set(QUIZ_FORMATS));
    for (const question of quiz?.questions ?? []) {
      expect(question.source.url).toMatch(/^https:\/\//);
      expect(question.source.title.trim()).not.toBe('');
      expect(getCard(question.cardId ?? '')).toBeDefined();
      expect(t(question.promptKey).trim()).not.toBe('');
    }
  });

  it('Abdeckung der Level: Karten aus Level 1 bis 4, in aufsteigender Reihenfolge', () => {
    const levels = (quiz?.questions ?? []).map((question) => LEVEL_OF_CARD[question.cardId ?? ''] ?? 0);
    expect(new Set(levels)).toEqual(new Set([1, 2, 3, 4]));
    expect([...levels].sort((a, b) => a - b)).toEqual(levels);
    expect(quiz?.questions.map((question) => question.cardId)).toEqual(['whey-is-milk', 'vegan-label', 'carmine', 'egg-substitutes', 'b12-supplement']);
  });

  it('Richtig/Falsch „Auf allem Veganen steht ‚vegan‘ drauf“ ist falsch', () => {
    const question = quiz?.questions.find((entry) => entry.format === 'true-false');
    expect(question?.format === 'true-false' && question.correct).toBe(false);
    expect(t(question?.promptKey ?? '')).toContain('Auf allem Veganen steht „vegan“ drauf');
  });

  it('Unbekanntes Quiz: kein Datensatz; Rückgaben eingefroren', () => {
    expect(getQuiz('gibt-es-nicht')).toBeUndefined();
    expect(Object.isFrozen(quiz)).toBe(true);
    expect(Object.isFrozen(quiz?.questions[0])).toBe(true);
  });
});
