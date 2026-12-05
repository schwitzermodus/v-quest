/** Sterne eines Versuchs: 0 = nicht bestanden, 1 bis 3 = bestanden. */
export type Stars = 0 | 1 | 2 | 3;

export const MAX_STARS = 3;

/** Beste Sterne je Station. Fehlt eine Station, gilt sie als nicht gespielt. */
export type StationStars = Readonly<Record<string, Stars>>;

export function isStars(value: unknown): value is Stars {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_STARS;
}

/** Beste Sterne an einer Station oder `undefined`, wenn sie nie gespielt wurde. */
export function getStationStars(stars: StationStars, stationId: string): Stars | undefined {
  return Object.hasOwn(stars, stationId) ? stars[stationId] : undefined;
}

/**
 * Die erste Station des Pfads ist immer offen, jede weitere ab 1 Stern auf der direkt vorherigen.
 * Stationen außerhalb des Pfads sind nie offen.
 */
export function isUnlocked(stars: StationStars, path: readonly string[], stationId: string): boolean {
  const index = path.indexOf(stationId);
  if (index < 0) return false;
  if (index === 0) return true;
  const previous = path[index - 1];
  if (previous === undefined) return false;
  return (getStationStars(stars, previous) ?? 0) >= 1;
}

/** Summe der besten Sterne aller gespielten Stationen. */
export function totalStars(stars: StationStars): number {
  return Object.values(stars).reduce<number>((sum, value) => sum + value, 0);
}
