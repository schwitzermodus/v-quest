// Textumbruch-Helfer der Minispiele, frei von Phaser.

/**
 * Erlaubt einen Umbruch nach jedem Bindestrich (Wörter wie „Erbsen-Protein“ oder
 * „Sonnenblumen-Lecithin“): Phaser bricht ohne `useAdvancedWrap` nur an Leerzeichen um.
 */
export function breakAtHyphens(name: string): string {
  return name.replace(/-(?=\S)/g, '-\n');
}
