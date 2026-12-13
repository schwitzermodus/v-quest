// Ton des Spiels ohne Phaser: Stummschaltung, Effekte, Loop-Wechsel und Zählung der ausgelösten
// Effekte. Die eigentliche Wiedergabe steckt hinter `AudioBackend`, im Spiel Phaser, im Test eine Attrappe.
import type { StorageLike } from '../core/saveRepository';

export const EFFECTS = ['hit', 'miss', 'star', 'tap'] as const;
export type EffectName = (typeof EFFECTS)[number];

export const LOOPS = ['shopping', 'cooking', 'social'] as const;
export type LoopName = (typeof LOOPS)[number];

/** Eigener Speicherschlüssel: der Ton-Zustand gehört nicht zum Spielstandformat. */
export const AUDIO_KEY = 'vquest.audio';
export const EFFECT_VOLUME = 0.6;
export const LOOP_VOLUME = 0.3;

export interface AudioBackend {
  playEffect(name: EffectName, volume: number): void;
  startLoop(name: LoopName, volume: number): void;
  stopLoop(): void;
}

export interface AudioSnapshot {
  readonly muted: boolean;
  /** Loop, der aktuell gewünscht ist (läuft hörbar, sobald entsperrt und nicht stumm). */
  readonly loop: LoopName | null;
  /** Wie oft ein Effekt ausgelöst wurde (nur bei eingeschaltetem Ton). */
  readonly effects: Readonly<Record<EffectName, number>>;
}

/** Was am Gerät tatsächlich passiert (Test-Hook und Ton-Diagnose), im Unterschied zum gewünschten Zustand. */
export interface AudioPlaybackStatus {
  /** Zustand des Audio-Kontexts (`running`, `suspended`, `interrupted`, `closed`); `none` ohne Web Audio. */
  readonly contextState: string;
  /** Der Loop spielt wirklich: gestartet und der Kontext läuft. */
  readonly loopPlaying: boolean;
  /** Geladenes Tonformat, `null` ohne abspielbares. */
  readonly format: 'm4a' | 'ogg' | null;
  readonly soundsLoaded: number;
  readonly soundsTotal: number;
}

export interface AudioServiceOptions {
  readonly storage?: StorageLike | null;
  readonly backend?: AudioBackend;
  /** Meldung für die Entwicklung; nie an Spielende. */
  readonly warn?: (message: string, cause?: unknown) => void;
}

const silentBackend: AudioBackend = { playEffect: () => undefined, startLoop: () => undefined, stopLoop: () => undefined };

export class AudioService {
  private backend: AudioBackend;
  private readonly storage: StorageLike | null;
  private readonly warn: (message: string, cause?: unknown) => void;
  private mutedFlag = false;
  private unlocked = false;
  private wantedLoop: LoopName | null = null;
  private playingLoop: LoopName | null = null;
  private readonly counts: Record<EffectName, number> = { hit: 0, miss: 0, star: 0, tap: 0 };
  private listeners: Array<() => void> = [];

  constructor(options: AudioServiceOptions = {}) {
    this.backend = options.backend ?? silentBackend;
    this.storage = options.storage ?? null;
    this.warn = options.warn ?? (() => undefined);
    this.mutedFlag = this.readMuted();
  }

  get muted(): boolean {
    return this.mutedFlag;
  }

  setBackend(backend: AudioBackend): void {
    if (this.playingLoop !== null) {
      try {
        this.backend.stopLoop();
      } catch (error) {
        this.warn('Loop konnte nicht beendet werden', error);
      }
      this.playingLoop = null;
    }
    this.backend = backend;
    this.syncLoop();
  }

  snapshot(): AudioSnapshot {
    return { muted: this.mutedFlag, loop: this.wantedLoop, effects: { ...this.counts } };
  }

  onChange(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((entry) => entry !== listener);
    };
  }

  /** Beim ersten Tipp: ab jetzt darf Ton laufen (Browser-Regel). */
  unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    this.syncLoop();
  }

  toggleMute(): boolean {
    this.mutedFlag = !this.mutedFlag;
    this.writeMuted();
    this.syncLoop();
    this.emit();
    return this.mutedFlag;
  }

  play(effect: EffectName): void {
    if (this.mutedFlag) return;
    this.counts[effect] += 1;
    if (this.unlocked) {
      try {
        this.backend.playEffect(effect, EFFECT_VOLUME);
      } catch (error) {
        this.warn('Effekt konnte nicht abgespielt werden', error);
      }
    }
    this.emit();
  }

  /** Loop des Lebensbereichs; derselbe Bereich läuft weiter, `null` beendet sofort (Level verlassen). */
  setLoop(name: LoopName | null): void {
    if (name === this.wantedLoop) return;
    this.wantedLoop = name;
    this.syncLoop();
    this.emit();
  }

  /** Bringt die hörbare Wiedergabe in Einklang mit dem gewünschten Loop. */
  private syncLoop(): void {
    const target = this.unlocked && !this.mutedFlag ? this.wantedLoop : null;
    if (target === this.playingLoop) return;
    try {
      if (this.playingLoop !== null) this.backend.stopLoop();
      this.playingLoop = null;
      if (target !== null) {
        this.backend.startLoop(target, LOOP_VOLUME);
        this.playingLoop = target;
      }
    } catch (error) {
      this.warn('Loop konnte nicht gewechselt werden', error);
    }
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  private readMuted(): boolean {
    if (this.storage === null) return false;
    try {
      const raw = this.storage.getItem(AUDIO_KEY);
      if (raw === null) return false;
      const data: unknown = JSON.parse(raw);
      return typeof data === 'object' && data !== null && (data as { muted?: unknown }).muted === true;
    } catch (error) {
      this.warn('Ton-Zustand konnte nicht gelesen werden', error);
      return false;
    }
  }

  private writeMuted(): void {
    if (this.storage === null) return;
    try {
      this.storage.setItem(AUDIO_KEY, JSON.stringify({ muted: this.mutedFlag }));
    } catch (error) {
      this.warn('Ton-Zustand konnte nicht gespeichert werden', error);
    }
  }
}
