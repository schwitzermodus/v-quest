import { describe, expect, it } from 'vitest';
import de from '../../locales/de.json';
import { AREAS, CARD_TOPICS, getCards, MECHANICS } from '../../src/content';
import { LIFE_VALUE_KEYS } from '../../src/core';
import { createI18n, t } from '../../src/i18n';

describe('i18n', () => {
  it('liefert Texte aus locales/de.json', () => {
    expect(t('start.title')).toBe('V Quest');
    expect(t('start.subtitle')).toBe(de.start.subtitle);
    expect(t('stageSelect.prompt')).toBe(de.stageSelect.prompt);
  });

  it('enthält den alten Hinweis auf den Spielstart nicht mehr', () => {
    expect(Object.keys(de.start)).not.toContain('comingSoon');
  });

  it('zeigt bei fehlendem Schlüssel den Schlüsselnamen und meldet ihn', () => {
    const missing: string[] = [];
    const i18n = createI18n({ onMissingKey: (key) => missing.push(key) });
    expect(i18n.t('gibt.es.nicht')).toBe('gibt.es.nicht');
    expect(missing).toEqual(['gibt.es.nicht']);
  });

  it('löst einen Fehler aus, wenn ein Test hart auf fehlende Schlüssel prüft', () => {
    const strict = createI18n({
      onMissingKey: (key) => {
        throw new Error(`Fehlender Schlüssel: ${key}`);
      },
    });
    expect(() => strict.t('gibt.es.nicht')).toThrow('Fehlender Schlüssel: gibt.es.nicht');
  });

  it('enthält keine leeren Texte', () => {
    const walk = (obj: unknown, path: string): void => {
      if (typeof obj === 'string') {
        expect(obj.trim(), path).not.toBe('');
      } else if (obj && typeof obj === 'object') {
        for (const [k, v] of Object.entries(obj)) walk(v, path ? `${path}.${k}` : k);
      }
    };
    walk(de, '');
  });

  it.each([
    ['mechanics', MECHANICS],
    ['areas', AREAS],
    ['lifeValues', LIFE_VALUE_KEYS],
  ] as const)('hat für jeden Wert aus %s einen nicht leeren Text', (group, values) => {
    const texts: Record<string, unknown> = de[group];
    for (const value of values) {
      const text = texts[value];
      expect(typeof text === 'string' ? text.trim() : '', `${group}.${value}`).not.toBe('');
    }
  });

  it('löst alle neuen Schlüssel samt Platzhaltern auf', () => {
    const strict = createI18n({
      onMissingKey: (key) => {
        throw new Error(`Fehlender Schlüssel: ${key}`);
      },
    });
    const cases: Array<[string, Record<string, unknown>, string]> = [
      ['stageSelect.prompt', {}, de.stageSelect.prompt],
      ['stageSelect.stage', { stage: 3, stageName: 'Im Umstieg' }, 'Stufe 3 · Im Umstieg'],
      ['stageSelect.play', {}, de.stageSelect.play],
      ['stageSelect.comingSoon', {}, 'Bald verfügbar'],
      ['stageSelect.comingSoonHint', { name: 'Tom' }, de.stageSelect.comingSoonHint.replace('{{name}}', 'Tom')],
      ['path.back', {}, de.path.back],
      ['path.stars', { count: 2, max: 15 }, '★ 2 / 15'],
      ['path.stars', { count: 1, max: 15 }, '★ 1 / 15'],
      ['path.lockedHint', { title: 'Kuchen ohne Ei' }, de.path.lockedHint.replace('{{title}}', 'Kuchen ohne Ei')],
      ['comingSoon.title', {}, 'Kommt bald!'],
      ['comingSoon.mechanic', { mechanic: 'Quiz' }, 'Spielart: Quiz'],
      ['comingSoon.affects', { values: 'Budget' }, de.comingSoon.affects.replace('{{values}}', 'Budget')],
      ['comingSoon.textMinigame', {}, de.comingSoon.textMinigame],
      ['comingSoon.textQuiz', {}, de.comingSoon.textQuiz],
      ['comingSoon.close', {}, 'Alles klar'],
      ['preview.badge', {}, 'Vorschau'],
      ['preview.heading', {}, de.preview.heading],
      ['preview.stars', { count: 0 }, '0 ★'],
      ['preview.stars', { count: 1 }, '1 ★'],
      ['preview.stars', { count: 3 }, '3 ★'],
      ['preview.note', {}, de.preview.note],
      ['path.lexicon', { count: 0 }, 'Lexikon · 0 Karten'],
      ['path.lexicon', { count: 1 }, 'Lexikon · 1 Karte'],
      ['path.lexicon', { count: 2 }, 'Lexikon · 2 Karten'],
      ['overlay.tryFrame', {}, 'Rahmen ausprobieren'],
      ['placeholder.notice', {}, 'Platzhalter: nur ein Test des Rahmens, kein echtes Spiel'],
      ['placeholder.choose', {}, de.placeholder.choose],
      ['placeholder.option_3', {}, '3 ★ · fehlerfrei'],
      ['placeholder.option_2', {}, '2 ★ · ein Fehler'],
      ['placeholder.option_1', {}, '1 ★ · zwei Fehler'],
      ['placeholder.option_0', {}, '0 ★ · drei Fehler'],
      ['placeholder.values', { relationships: 50, budget: 45, serenity: 0 }, 'Ausgangslage: Beziehungen 50 · Budget 45 · Gelassenheit 0'],
      ['card.heading', {}, de.card.heading],
      ['card.new', {}, 'Neu im Lexikon'],
      ['card.known', {}, 'Schon im Lexikon'],
      ['card.source', { title: 'Titel' }, 'Quelle: Titel'],
      ['card.progress', { index: 1, total: 3 }, 'Karte 1 von 3'],
      ['card.next', {}, 'Weiter'],
      ['card.toResult', {}, 'Zum Ergebnis'],
      ['card.close', {}, 'Alles klar'],
      ['result.title_3', {}, de.result.title_3],
      ['result.title_2', {}, de.result.title_2],
      ['result.title_1', {}, de.result.title_1],
      ['result.title_0', {}, de.result.title_0],
      ['result.bestKept', { count: 3 }, 'Dein Bestwert bleibt bei 3 ★.'],
      ['result.unlocked', { title: 'Das Kleingedruckte' }, 'Neu offen: Das Kleingedruckte'],
      ['result.valueRow', { label: 'Budget', delta: '+5', value: 55 }, 'Budget +5 → 55'],
      ['result.noChange', {}, de.result.noChange],
      ['result.again', {}, 'Nochmal'],
      ['result.continue', {}, 'Weiter'],
      ['play.error', {}, de.play.error],
      ['play.errorBack', {}, 'Zurück zum Pfad'],
      ['lexicon.title', {}, 'Lexikon'],
      ['lexicon.count', { count: 0 }, '0 Karten'],
      ['lexicon.count', { count: 1 }, '1 Karte'],
      ['lexicon.count', { count: 14 }, '14 Karten'],
      ['lexicon.empty', {}, de.lexicon.empty],
      ['lexicon.page', { page: 1, pages: 3 }, 'Seite 1 von 3'],
      ['lexicon.prev', {}, '‹ Zurück'],
      ['lexicon.next', {}, 'Weiter ›'],
    ];
    for (const [key, vars, expected] of cases) {
      const text = strict.t(key, vars);
      expect(text, key).toBe(expected);
      expect(text, key).not.toMatch(/\{\{|\}\}/);
    }
    for (const value of MECHANICS) expect(strict.t(`mechanics.${value}`)).not.toBe('');
    for (const value of AREAS) expect(strict.t(`areas.${value}`)).not.toBe('');
    for (const value of LIFE_VALUE_KEYS) expect(strict.t(`lifeValues.${value}`)).not.toBe('');
    for (const topic of CARD_TOPICS) expect(strict.t(`topics.${topic}`), topic).not.toBe('');
    for (const card of getCards()) {
      expect(strict.t(card.titleKey), card.id).not.toBe('');
      expect(strict.t(card.textKey), card.id).not.toBe('');
    }
  });
});

describe('Texte des Wocheneinkaufs', () => {
  const strict = createI18n({
    onMissingKey: (key) => {
      throw new Error(`Fehlender Schlüssel: ${key}`);
    },
  });

  it('löst alle neuen Schlüssel samt Platzhaltern auf', () => {
    const cases: Array<[string, Record<string, unknown>, string]> = [
      ['reaction.intro', { goal: 15, money: 25 }, 'Jonas’ Liste: 15 vegane Sachen. Tipp sie an, dann landen sie im Wagen. Alles andere bleibt im Regal. Dein Geld: 25 €.'],
      ['reaction.start', {}, 'Los geht’s!'],
      ['reaction.time', { time: '1:15' }, 'Zeit 1:15'],
      ['reaction.money', { money: 23 }, 'Geld 23 €'],
      ['reaction.price', { price: 2 }, '2 €'],
      ['reaction.pause', {}, 'Pause'],
      ['reaction.pausedTitle', {}, 'Kurze Pause'],
      ['reaction.pausedText', {}, 'Der Einkaufswagen wartet geduldig auf dich.'],
      ['reaction.resume', {}, 'Weiter'],
      ['reaction.cart', { count: 1, goal: 15 }, 'Im Wagen: 1 von 15'],
      ['reaction.notVegan', { product: 'Kuhmilch' }, 'Huch, Kuhmilch: nicht vegan. Ab zurück ins Regal!'],
      ['reaction.notVegan', { product: 'Eier' }, 'Huch, Eier: nicht vegan. Ab zurück ins Regal!'],
      ['reaction.noMoney', {}, 'Dafür reicht das Geld nicht mehr.'],
      ['reaction.endGoal', {}, 'Liste komplett!'],
      ['reaction.endTime', {}, 'Zeit um!'],
      ['reaction.endMoney', {}, 'Das Geld ist alle!'],
      ['overlay.playTitle', {}, 'Bereit?'],
      ['overlay.play', {}, 'Spiel starten'],
    ];
    for (const [key, vars, expected] of cases) {
      const text = strict.t(key, vars);
      expect(text, key).toBe(expected);
      expect(text, key).not.toMatch(/\{\{|\}\}/);
    }
  });

  it('jeder Produktname des Wocheneinkaufs ist auflösbar, auch im Hinweis', () => {
    for (const [id, name] of Object.entries(de.products)) {
      expect(strict.t(`products.${id}`), id).toBe(name);
      expect(strict.t('reaction.notVegan', { product: strict.t(`products.${id}`) })).toContain(`Huch, ${name}:`);
    }
  });
});

describe('Texte des Kleingedruckten', () => {
  const strict = createI18n({
    onMissingKey: (key) => {
      throw new Error(`Fehlender Schlüssel: ${key}`);
    },
  });

  it('löst alle neuen Schlüssel samt Platzhaltern auf', () => {
    const cases: Array<[string, Record<string, unknown>, string]> = [
      [
        'hiddenObject.intro',
        { lists: 6, time: '1:15' },
        'Jonas liest das Kleingedruckte: Tipp auf jede tierische Zutat. Ist eine Liste fertig, blätterst du weiter. 6 Listen, 1:15 Bedenkzeit.',
      ],
      ['hiddenObject.start', {}, 'Los geht’s!'],
      ['hiddenObject.time', { time: '1:15' }, 'Zeit 1:15'],
      ['hiddenObject.list', { index: 2, count: 6 }, 'Liste 2 von 6'],
      ['hiddenObject.ingredients', {}, 'Zutaten:'],
      ['hiddenObject.next', {}, 'Nächste Liste ›'],
      ['hiddenObject.finish', {}, 'Fertig!'],
      ['hiddenObject.found', { ingredient: 'Gelatine' }, 'Gut entdeckt: Gelatine ist tierisch.'],
      ['hiddenObject.notAnimal', { ingredient: 'Kakaobutter' }, 'Nicht tierisch: Kakaobutter. Genau hinschauen lohnt sich.'],
      ['hiddenObject.notAnimal', { ingredient: 'Meersalz' }, 'Nicht tierisch: Meersalz. Genau hinschauen lohnt sich.'],
      // Pluralnamen: der Satz passt ohne Verbform
      ['hiddenObject.notAnimal', { ingredient: 'Haselnüsse' }, 'Nicht tierisch: Haselnüsse. Genau hinschauen lohnt sich.'],
      ['hiddenObject.missed', { ingredients: 'Bienenwachs' }, 'Übersehen: Bienenwachs'],
      ['hiddenObject.pause', {}, 'Pause'],
      ['hiddenObject.pausedTitle', {}, 'Kurze Pause'],
      ['hiddenObject.pausedText', {}, 'Die Zutatenliste läuft nicht weg.'],
      ['hiddenObject.resume', {}, 'Weiter'],
      ['hiddenObject.endDone', {}, 'Alles gelesen!'],
      ['hiddenObject.endTime', {}, 'Zeit um!'],
    ];
    for (const [key, vars, expected] of cases) {
      const text = strict.t(key, vars);
      expect(text, key).toBe(expected);
      expect(text, key).not.toMatch(/\{\{|\}\}/);
    }
  });

  it('Trenner „, “ aus hiddenObject.separator: „Übersehen: Gelatine, Bienenwachs“', () => {
    const separator = strict.t('hiddenObject.separator');
    expect(separator).toBe(', ');
    const names = [strict.t('ingredients.gelatine'), strict.t('ingredients.beeswax')].join(separator);
    expect(strict.t('hiddenObject.missed', { ingredients: names })).toBe('Übersehen: Gelatine, Bienenwachs');
  });

  it('jeder Zutaten- und Listenname ist auflösbar, Karten der neuen Zutaten auch', () => {
    for (const [id, name] of Object.entries(de.ingredients)) expect(strict.t(`ingredients.${id}`), id).toBe(name);
    for (const [id, name] of Object.entries(de.ingredientLists)) expect(strict.t(`ingredientLists.${id}`), id).toBe(name);
    for (const id of ['gelatine', 'glazing-agents', 'carmine', 'lactose']) {
      expect(strict.t(`cards.${id}.title`).trim(), id).not.toBe('');
      expect(strict.t(`cards.${id}.text`).trim(), id).not.toBe('');
    }
  });
});
