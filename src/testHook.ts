/** Zustand, den Browser-Tests auslesen können (Canvas-Inhalte sind sonst nicht prüfbar). */
export interface VQuestTestState {
  scene: string;
  texts: string[];
}

declare global {
  interface Window {
    __VQUEST__?: VQuestTestState;
  }
}

export function publishTestState(state: VQuestTestState): void {
  window.__VQUEST__ = state;
}
