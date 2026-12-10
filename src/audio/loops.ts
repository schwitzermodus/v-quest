// Welcher Loop zu einem Level gehört: nach Lebensbereich, das Backspiel zählt zum Kochen.
// Die Quiz-Station hat keinen Lebensbereich und damit keinen Loop.
import type { LoopName } from './audioService';

export interface LoopLevel {
  readonly mechanic: string;
  readonly area?: string;
}

export function loopForLevel(level: LoopLevel | undefined): LoopName | null {
  if (level === undefined || level.area === undefined) return null;
  if (level.area === 'social') return 'social';
  if (level.area === 'shopping-cooking') return level.mechanic === 'puzzle' ? 'cooking' : 'shopping';
  return null;
}
