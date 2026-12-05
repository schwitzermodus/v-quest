import type { GameState } from './core';

/** Zustand, den Browser-Tests auslesen können (Canvas-Inhalte sind sonst nicht prüfbar). */
export interface VQuestTestState {
  scene?: string;
  texts?: string[];
  /** Beim Start geladener Spielstand. */
  save?: GameState;
}

declare global {
  interface Window {
    __VQUEST__?: VQuestTestState;
  }
}

/** Führt die übergebenen Felder mit dem vorhandenen Testzustand zusammen. */
export function publishTestState(state: VQuestTestState): void {
  window.__VQUEST__ = { ...window.__VQUEST__, ...state };
}
