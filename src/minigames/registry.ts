// Zuordnung Mechanik → Minispiel. Höchstens ein Minispiel je Mechanik.
// Ein neues Minispiel trägt sich hier ein. Registriert: Reaktion & Geschick (Wocheneinkauf).
import type { Mechanic } from '../content';
import { reactionMinigame } from './reaction';
import type { MinigameModule } from './types';

const MINIGAMES: Readonly<Partial<Record<Mechanic, MinigameModule>>> = Object.freeze({
  reaction: reactionMinigame,
});

/** Minispiel zur Mechanik oder `undefined`, wenn es noch keines gibt. */
export function getMinigame(mechanic: Mechanic): MinigameModule | undefined {
  return Object.hasOwn(MINIGAMES, mechanic) ? MINIGAMES[mechanic] : undefined;
}
