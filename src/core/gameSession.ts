import {
  bookResult,
  createInitialState,
  getCharacter,
  type BookRejectionReason,
  type CharacterState,
  type GameState,
  type ResultInput,
} from './gameState';
import type { SaveRepository } from './saveRepository';

export type SessionBookResult =
  | { readonly ok: true; readonly state: GameState; readonly saved: boolean }
  | { readonly ok: false; readonly reason: BookRejectionReason };

/**
 * Hält den aktuellen Spielstand und speichert ihn nach jeder erfolgreichen Verbuchung.
 * Abgelehnte Ergebnisse ändern und speichern nichts. Schlägt das Speichern fehl, bleibt das
 * Ergebnis in der laufenden Sitzung verbucht.
 */
export class GameSession {
  private readonly repository: SaveRepository;
  private current: GameState;

  constructor(repository: SaveRepository) {
    this.repository = repository;
    this.current = repository.load() ?? createInitialState();
  }

  get state(): GameState {
    return this.current;
  }

  getCharacter(characterId: string): CharacterState {
    return getCharacter(this.current, characterId);
  }

  bookResult(input: ResultInput): SessionBookResult {
    const result = bookResult(this.current, input);
    if (!result.ok) return result;
    this.current = result.state;
    const saved = this.repository.save(result.state);
    return { ok: true, state: result.state, saved };
  }
}
