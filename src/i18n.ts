import i18next, { type i18n } from 'i18next';
import de from '../locales/de.json';

export const DEFAULT_LANGUAGE = 'de';

export const resources = {
  de: { translation: de },
} as const;

export interface I18nOptions {
  /** Wird für jeden fehlenden Schlüssel aufgerufen (z. B. in Tests, um hart zu scheitern). */
  onMissingKey?: (key: string) => void;
}

/**
 * Erzeugt eine eigene i18next-Instanz. Fehlende Schlüssel zeigen den Schlüsselnamen an.
 */
export function createI18n(options: I18nOptions = {}): i18n {
  const instance = i18next.createInstance();
  void instance.init({
    lng: DEFAULT_LANGUAGE,
    fallbackLng: DEFAULT_LANGUAGE,
    resources,
    initAsync: false,
    interpolation: { escapeValue: false },
    returnNull: false,
    saveMissing: options.onMissingKey !== undefined,
    missingKeyHandler: options.onMissingKey
      ? (_lngs, _ns, key) => options.onMissingKey?.(key)
      : false,
  });
  return instance;
}

const shared = createI18n({
  onMissingKey: (key) => console.warn(`[i18n] Fehlender Schlüssel: ${key}`),
});

export const t = (key: string, vars: Record<string, unknown> = {}): string => shared.t(key, vars);

/** Aktive Sprache, z. B. für `Intl.ListFormat`. */
export const currentLanguage = (): string => shared.language;
