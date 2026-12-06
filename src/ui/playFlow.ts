// Phaser-freier Teil des Spielendes: Ergebnis prüfen, über den Spielkern verbuchen, Anzeige bauen.
// Der Rahmen (PlayScene) ruft das genau einmal je Spielende auf, bevor etwas angezeigt wird.
import type { LevelData } from '../content';
import type { GameSession } from '../core';
import { toResultInput, validateMinigameResult } from '../minigames/result';
import { buildResultView, type ResultView } from './resultView';

export type FinishOutcome =
  | { readonly ok: true; readonly view: ResultView }
  | { readonly ok: false; readonly reason: string };

export interface FinishInput {
  readonly session: GameSession;
  readonly characterId: string;
  readonly path: readonly string[];
  readonly level: LevelData;
  /** Das vom Minispiel gemeldete Ergebnis, ungeprüft. */
  readonly raw: unknown;
  readonly knownCardIds: ReadonlySet<string>;
  readonly titleKeyOf: (stationId: string) => string | undefined;
}

/**
 * Prüft und verbucht das Ergebnis als Ganzes. Bei einem Fehler im Minispiel bleibt alles
 * unverändert: nur `console.warn` für die Entwicklung, nie `console.error`.
 */
export function finishMinigame(input: FinishInput): FinishOutcome {
  const { session, characterId, path, level, raw, knownCardIds, titleKeyOf } = input;
  const checked = validateMinigameResult(raw, knownCardIds);
  if (!checked.ok) {
    console.warn(`[Minispiel] Ergebnis ungültig (${checked.reason}), nichts verbucht`);
    return { ok: false, reason: checked.reason };
  }
  const before = session.getCharacter(characterId);
  const seenBefore = session.state.seenCards;
  const booked = session.bookResult(toResultInput(characterId, path, level, checked.result));
  if (!booked.ok) {
    console.warn(`[Minispiel] Spielkern hat das Ergebnis abgelehnt (${booked.reason}), nichts verbucht`);
    return { ok: false, reason: booked.reason };
  }
  const after = session.getCharacter(characterId);
  return {
    ok: true,
    view: buildResultView({ level, path, before, after, result: checked.result, seenBefore, titleKeyOf }),
  };
}
