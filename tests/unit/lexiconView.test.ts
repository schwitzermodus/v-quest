import { describe, expect, it } from 'vitest';
import type { CardData } from '../../src/content';
import { buildLexiconPages, clampPage, LEXICON_LAYOUT, LEXICON_PAGE_SIZE } from '../../src/ui/lexiconView';

function card(id: string): CardData {
  return {
    id,
    topic: 'product',
    titleKey: `cards.${id}.title`,
    textKey: `cards.${id}.text`,
    source: { url: 'https://www.verbraucherzentrale.de/', title: 'Quelle', accessed: '2026-12-06' },
  };
}
const ids = (n: number): string[] => Array.from({ length: n }, (_, i) => `karte-${i + 1}`);
const lookup = (known: readonly string[]) => (id: string) => (known.includes(id) ? card(id) : undefined);

describe('buildLexiconPages', () => {
  it('0 Karten: keine Seiten, total 0', () => {
    expect(buildLexiconPages([], lookup([]))).toEqual({ pages: [], total: 0 });
  });

  it.each([
    [1, [1]],
    [6, [6]],
    [7, [6, 1]],
    [14, [6, 6, 2]],
  ])('%i Karten ergeben Seiten %j', (count, sizes) => {
    const all = ids(count);
    const result = buildLexiconPages(all, lookup(all));
    expect(result.pages.map((page) => page.length)).toEqual(sizes);
    expect(result.total).toBe(count);
  });

  it('eine Seite hat nie mehr als 6 Einträge', () => {
    const all = ids(40);
    for (const page of buildLexiconPages(all, lookup(all)).pages) {
      expect(page.length).toBeLessThanOrEqual(LEXICON_PAGE_SIZE);
    }
  });

  it('Reihenfolge des ersten Sehens bleibt erhalten', () => {
    const result = buildLexiconPages(['vegan-label', 'whey-is-milk'], lookup(['whey-is-milk', 'vegan-label']));
    expect(result.pages[0]?.map((entry) => entry.id)).toEqual(['vegan-label', 'whey-is-milk']);
  });

  it('unbekannte IDs werden übersprungen und zählen nicht', () => {
    const result = buildLexiconPages(['whey-is-milk', 'gibt-es-nicht'], lookup(['whey-is-milk']));
    expect(result.total).toBe(1);
    expect(result.pages.flat().map((entry) => entry.id)).toEqual(['whey-is-milk']);
  });

  it('Einträge tragen Titelschlüssel und Thema', () => {
    const result = buildLexiconPages(['a'], lookup(['a']));
    expect(result.pages[0]?.[0]).toEqual({ id: 'a', titleKey: 'cards.a.title', topic: 'product' });
  });
});

describe('clampPage', () => {
  const pages = buildLexiconPages(ids(14), lookup(ids(14))).pages;

  it('Blättern an den Rändern bleibt auf der ersten bzw. letzten Seite', () => {
    expect(clampPage(-1, pages)).toBe(0);
    expect(clampPage(0, pages)).toBe(0);
    expect(clampPage(2, pages)).toBe(2);
    expect(clampPage(3, pages)).toBe(2);
  });

  it('ohne Seiten bleibt es 0', () => {
    expect(clampPage(5, [])).toBe(0);
  });
});

describe('Layout einer vollen Seite', () => {
  const { headerHeight, listTop, rowHeight, rowGap, navY, navButtonHeight, pageTextY, textLine } = LEXICON_LAYOUT;

  it.each([0, 48])('6 Einträge samt Seitenzahl und Blätter-Schaltflächen passen in die Fläche (Versatz %i)', (offset) => {
    const listBottom = offset + listTop + LEXICON_PAGE_SIZE * rowHeight + (LEXICON_PAGE_SIZE - 1) * rowGap;
    expect(offset + listTop).toBeGreaterThanOrEqual(offset + headerHeight);
    expect(listBottom).toBeLessThan(pageTextY - textLine / 2);
    expect(pageTextY + textLine / 2).toBeLessThanOrEqual(navY - navButtonHeight / 2);
    expect(navY + navButtonHeight / 2).toBeLessThanOrEqual(1280);
  });

  it('Blätter-Schaltflächen und Seitenzahl sind groß genug', () => {
    expect(LEXICON_LAYOUT.navButtonWidth).toBeGreaterThanOrEqual(100);
    expect(LEXICON_LAYOUT.navButtonHeight).toBeGreaterThanOrEqual(100);
    expect(LEXICON_LAYOUT.rowHeight).toBeGreaterThanOrEqual(100);
  });
});
