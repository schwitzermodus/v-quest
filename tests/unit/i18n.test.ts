import { describe, expect, it } from 'vitest';
import de from '../../locales/de.json';
import { AREAS, MECHANICS } from '../../src/content';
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
    ];
    for (const [key, vars, expected] of cases) {
      const text = strict.t(key, vars);
      expect(text, key).toBe(expected);
      expect(text, key).not.toMatch(/\{\{|\}\}/);
    }
    for (const value of MECHANICS) expect(strict.t(`mechanics.${value}`)).not.toBe('');
    for (const value of AREAS) expect(strict.t(`areas.${value}`)).not.toBe('');
    for (const value of LIFE_VALUE_KEYS) expect(strict.t(`lifeValues.${value}`)).not.toBe('');
  });
});
