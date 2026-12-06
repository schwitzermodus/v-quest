import type { GameSession } from '../core';
import type { Navigation } from '../ui/navigation';

/** Gemeinsame Abhängigkeiten der Szenen, einmal in main.ts erzeugt. */
export interface GameContext {
  readonly navigation: Navigation;
  readonly session: GameSession;
  readonly preview: boolean;
}
