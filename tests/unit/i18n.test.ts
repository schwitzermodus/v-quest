import { describe, expect, it } from 'vitest';
import de from '../../locales/de.json';
import { createI18n, t } from '../../src/i18n';

describe('i18n', () => {
  it('liefert Texte aus locales/de.json', () => {
    expect(t('start.title')).toBe('V Quest');
    expect(t('start.subtitle')).toBe(de.start.subtitle);
    expect(t('start.comingSoon')).toBe(de.start.comingSoon);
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
});
