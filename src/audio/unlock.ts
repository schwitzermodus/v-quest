// Entsperren des Audio-Kontexts auf Mobilgeräten, ohne Phaser. Phasers eigener Handler gibt nach dem
// ersten resume()-Versuch auf (auch wenn er scheitert); iOS verlangt aber eine echte Geste und setzt
// den Kontext nach Anruf oder App-Wechsel auf `suspended` oder `interrupted`. Darum versucht dieser
// Helfer es bei jeder Eingabe erneut, solange der Kontext nicht läuft.

/** Eingaben, die Safari als Nutzergeste für Ton gelten lässt (touchstart zählt nicht). */
export const UNLOCK_EVENTS = ['touchend', 'pointerup', 'click', 'keydown'] as const;

/** Der Teil von `AudioContext`, den das Entsperren braucht. */
export interface UnlockableContext {
  readonly state: string;
  readonly sampleRate: number;
  readonly destination: AudioDestinationNode;
  resume(): Promise<void>;
  createBuffer(numberOfChannels: number, length: number, sampleRate: number): AudioBuffer;
  createBufferSource(): AudioBufferSourceNode;
  addEventListener(type: 'statechange', listener: () => void): void;
}

export interface UnlockEventTarget {
  addEventListener(type: string, listener: () => void, options?: AddEventListenerOptions): void;
  removeEventListener(type: string, listener: () => void, options?: EventListenerOptions): void;
}

export interface UnlockDocument {
  readonly visibilityState: string;
  addEventListener(type: 'visibilitychange', listener: () => void): void;
  removeEventListener(type: 'visibilitychange', listener: () => void): void;
}

export interface AudioUnlockerOptions {
  /** Empfängt die Eingaben (im Spiel `window`, Capture-Phase). */
  readonly target: UnlockEventTarget;
  /** Für die Rückkehr nach App-Wechsel (im Spiel `document`). */
  readonly document?: UnlockDocument;
  /** Meldung für die Entwicklung; nie an Spielende. */
  readonly warn?: (message: string, cause?: unknown) => void;
}

export class AudioUnlocker {
  private readonly context: UnlockableContext;
  private readonly options: AudioUnlockerOptions;
  private readonly warn: (message: string, cause?: unknown) => void;
  private listeners: Array<() => void> = [];
  private lastState: string;

  constructor(context: UnlockableContext, options: AudioUnlockerOptions) {
    this.context = context;
    this.options = options;
    this.warn = options.warn ?? (() => undefined);
    this.lastState = context.state;
    for (const type of UNLOCK_EVENTS) options.target.addEventListener(type, this.handleInput, { capture: true, passive: true });
    options.document?.addEventListener('visibilitychange', this.handleVisibility);
    context.addEventListener('statechange', this.notify);
  }

  /** Zustand des Audio-Kontexts: `running`, `suspended`, `interrupted` (iOS) oder `closed`. */
  get state(): string {
    return this.context.state;
  }

  get running(): boolean {
    return this.context.state === 'running';
  }

  /** Meldet jede Änderung des Kontext-Zustands. */
  onChange(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((entry) => entry !== listener);
    };
  }

  /** Entfernt alle Handler (nur für Tests und ein Neuaufsetzen). */
  dispose(): void {
    for (const type of UNLOCK_EVENTS) this.options.target.removeEventListener(type, this.handleInput, { capture: true });
    this.options.document?.removeEventListener('visibilitychange', this.handleVisibility);
    this.listeners = [];
  }

  /** Innerhalb der Geste: resume() und ein stiller Puffer, solange der Kontext nicht läuft. */
  private readonly handleInput = (): void => {
    if (this.running || this.context.state === 'closed') return;
    this.resume();
    this.playSilence();
  };

  /** Zurück aus dem Hintergrund: Zustand neu melden und einen Versuch ohne Geste wagen; sonst greift der nächste Tipp. */
  private readonly handleVisibility = (): void => {
    if (this.options.document?.visibilityState !== 'visible') return;
    this.notify();
    if (!this.running && this.context.state !== 'closed') this.resume();
  };

  private resume(): void {
    try {
      this.context.resume().then(this.notify, (error: unknown) => {
        this.warn('Audio-Kontext ließ sich nicht starten, nächster Versuch beim nächsten Tipp', error);
        this.notify();
      });
    } catch (error) {
      this.warn('Audio-Kontext ließ sich nicht starten, nächster Versuch beim nächsten Tipp', error);
    }
  }

  /** Ein Sample Stille: Ältere iOS-Versionen geben den Kontext erst nach einer Wiedergabe in der Geste frei. */
  private playSilence(): void {
    try {
      const source = this.context.createBufferSource();
      source.buffer = this.context.createBuffer(1, 1, this.context.sampleRate);
      source.connect(this.context.destination);
      source.start(0);
    } catch (error) {
      this.warn('Stiller Puffer nicht abspielbar', error);
    }
  }

  private readonly notify = (): void => {
    const state = this.context.state;
    if (state === this.lastState) return;
    this.lastState = state;
    for (const listener of this.listeners) listener();
  };
}
