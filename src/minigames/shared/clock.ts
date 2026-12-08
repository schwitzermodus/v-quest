// Uhrformat der Minispiele, frei von Phaser.

/** Restzeit als m:ss nur aus Zahlen (der Text drumherum kommt aus locales/de.json). */
export function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}
