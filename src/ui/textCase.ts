/** Anzeige in Großbuchstaben für Knöpfe und Sticker; die Texte in de.json bleiben normal geschrieben. */
export function displayCase(text: string): string {
  return text.toLocaleUpperCase('de');
}
