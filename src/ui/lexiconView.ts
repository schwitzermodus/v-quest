// Seitenlogik des Lexikons, frei von Phaser (testbar mit Vitest).
import type { CardData, CardTopic } from '../content';

/** Karten je Lexikon-Seite (kein Scrollen auf dem Spielfeld). */
export const LEXICON_PAGE_SIZE = 6;

/** Maße des Lexikons in Spielpixeln (Oberkante der Liste gilt ab dem Kopf, im Vorschau-Modus plus 48). */
export const LEXICON_LAYOUT = {
  headerHeight: 120,
  listTop: 150,
  rowWidth: 640,
  rowHeight: 108,
  rowGap: 10,
  /** Mitte der Blätter-Schaltflächen. */
  navY: 1130,
  navButtonWidth: 240,
  navButtonHeight: 100,
  /** Mitte von „Seite 1 von 3“, eine Schaltflächenhöhe über den Blätter-Schaltflächen. */
  pageTextY: 1030,
  /** Höhe einer Textzeile bei 32 px (reichlich gerechnet). */
  textLine: 44,
} as const;

export interface LexiconEntry {
  readonly id: string;
  readonly titleKey: string;
  readonly topic: CardTopic;
}

export interface LexiconPages {
  readonly pages: ReadonlyArray<readonly LexiconEntry[]>;
  /** Anzahl der bekannten gesehenen Karten, auch die Zahl auf der Schaltfläche des Pfads. */
  readonly total: number;
}

/**
 * Teilt die gesehenen Karten in der Reihenfolge des ersten Sehens in Seiten. IDs ohne Datensatz
 * werden übersprungen und zählen nicht.
 */
export function buildLexiconPages(
  seenCards: readonly string[],
  getCard: (id: string) => CardData | undefined,
  pageSize: number = LEXICON_PAGE_SIZE,
): LexiconPages {
  const entries: LexiconEntry[] = [];
  const included = new Set<string>();
  for (const id of seenCards) {
    const card = getCard(id);
    if (card === undefined || included.has(id)) continue;
    included.add(id);
    entries.push({ id: card.id, titleKey: card.titleKey, topic: card.topic });
  }
  const pages: LexiconEntry[][] = [];
  for (let i = 0; i < entries.length; i += pageSize) pages.push(entries.slice(i, i + pageSize));
  return { pages, total: entries.length };
}

/** Hält eine Seitennummer (ab 0) im gültigen Bereich; ohne Seiten bleibt es 0. */
export function clampPage(page: number, pages: LexiconPages['pages']): number {
  if (pages.length === 0) return 0;
  return Math.max(0, Math.min(pages.length - 1, Math.trunc(page)));
}
