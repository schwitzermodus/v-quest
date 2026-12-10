// Zuordnung Mechanik → Minispiel. Höchstens ein Minispiel je Mechanik.
// Ein neues Minispiel trägt sich hier ein. Registriert: Reaktion & Geschick (Wocheneinkauf),
// Such- & Wimmelbild (Das Kleingedruckte), Puzzle & Kombinieren (Kuchen ohne Ei), Dialog-Duell
// (Sonntagsessen bei Mias Eltern) und Quiz (Die erste Woche).
import type { Mechanic } from '../content';
import { dialogueMinigame } from './dialogue';
import { hiddenObjectMinigame } from './hiddenObject';
import { puzzleMinigame } from './puzzle';
import { quizMinigame } from './quiz';
import { reactionMinigame } from './reaction';
import type { MinigameModule } from './types';

const MINIGAMES: Readonly<Partial<Record<Mechanic, MinigameModule>>> = Object.freeze({
  reaction: reactionMinigame,
  'hidden-object': hiddenObjectMinigame,
  puzzle: puzzleMinigame,
  dialogue: dialogueMinigame,
  quiz: quizMinigame,
});

/** Minispiel zur Mechanik oder `undefined`, wenn es noch keines gibt. */
export function getMinigame(mechanic: Mechanic): MinigameModule | undefined {
  return Object.hasOwn(MINIGAMES, mechanic) ? MINIGAMES[mechanic] : undefined;
}
