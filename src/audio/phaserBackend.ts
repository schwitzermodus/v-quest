// Wiedergabe über den Sound-Manager von Phaser. Fehlt eine Datei im Cache (Ladefehler), entfällt
// nur diese Wiedergabe; nichts davon wirft. Ob Ton laufen darf, entscheidet der echte Zustand des
// Audio-Kontexts (siehe unlock.ts), nicht Phasers einmaliges UNLOCKED-Ereignis.
import Phaser from 'phaser';
import {
  CHARACTER_TEXTURES,
  chooseAudioFormat,
  characterUrl,
  effectKey,
  effectUrls,
  loopKey,
  loopUrls,
  textureKey,
} from './assetManifest';
import { EFFECTS, LOOPS, type AudioBackend, type AudioPlaybackStatus, type EffectName, type LoopName } from './audioService';
import type { AudioUnlocker } from './unlock';

const ALL_SOUND_KEYS = [...EFFECTS.map(effectKey), ...LOOPS.map(loopKey)];

export class PhaserAudioBackend implements AudioBackend {
  private readonly game: Phaser.Game;
  private readonly unlocker: AudioUnlocker | null;
  private loop: Phaser.Sound.BaseSound | null = null;
  /** Gewünschter Loop, der auf einen laufenden Kontext (oder seine Datei) wartet. */
  private pending: { readonly key: string; readonly volume: number } | null = null;
  private listeners: Array<() => void> = [];

  constructor(game: Phaser.Game, unlocker: AudioUnlocker | null = null) {
    this.game = game;
    this.unlocker = unlocker;
    const refresh = (): void => {
      this.beginPending();
      this.emit();
    };
    if (unlocker !== null) unlocker.onChange(refresh);
    // Ohne Web Audio (HTML5-Audio) bleibt Phasers eigenes Entsperren maßgeblich
    else game.sound.on(Phaser.Sound.Events.UNLOCKED, refresh);
    // Eine Datei kommt im Cache an: ein wartender Loop kann starten, die Diagnose zählt mit
    game.cache.audio.events.on(Phaser.Cache.Events.ADD, refresh);
  }

  /** Ton ist hörbar möglich: Kontext läuft (bzw. Phaser hat ohne Web Audio entsperrt). */
  private get ready(): boolean {
    return this.unlocker === null ? !this.game.sound.locked : this.unlocker.running;
  }

  status(): AudioPlaybackStatus {
    const contextState = this.unlocker?.state ?? 'none';
    return {
      contextState,
      loopPlaying: this.loop !== null && this.loop.isPlaying && this.ready,
      format: chooseAudioFormat(this.game.device.audio),
      soundsLoaded: ALL_SOUND_KEYS.filter((key) => this.game.cache.audio.exists(key)).length,
      soundsTotal: ALL_SOUND_KEYS.length,
    };
  }

  onChange(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((entry) => entry !== listener);
    };
  }

  /** Vor dem Entsperren entfällt ein Effekt still (er käme sonst verspätet gebündelt). */
  playEffect(name: EffectName, volume: number): void {
    const key = effectKey(name);
    if (!this.ready || !this.game.cache.audio.exists(key)) return;
    this.game.sound.play(key, { volume });
  }

  startLoop(name: LoopName, volume: number): void {
    this.stopLoop();
    this.pending = { key: loopKey(name), volume };
    this.beginPending();
    this.emit();
  }

  stopLoop(): void {
    this.pending = null;
    if (this.loop === null) return;
    this.loop.stop();
    this.loop.destroy();
    this.loop = null;
    this.emit();
  }

  /** Startet den wartenden Loop, sobald der Kontext läuft und die Datei geladen ist. */
  private beginPending(): void {
    const pending = this.pending;
    if (pending === null || !this.ready || !this.game.cache.audio.exists(pending.key)) return;
    this.pending = null;
    const sound = this.game.sound.add(pending.key, { loop: true, volume: pending.volume });
    this.loop = sound;
    sound.play();
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}

/**
 * Lädt Figurengrafik und Sounds. Ein Ladefehler (`loaderror`) wird nur als Warnung gemeldet:
 * die Szene läuft weiter, die Grafik fällt auf Formen zurück, die Wiedergabe entfällt.
 * Je Sound stehen beide Formate in der Liste; Phaser lädt das erste, das das Gerät abspielt.
 */
export function preloadAssets(scene: Phaser.Scene, warn: (message: string) => void = (m) => console.warn(m)): void {
  const { load } = scene;
  load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
    warn(`[Assets] Datei nicht ladbar: ${file.key}`);
  });
  for (const name of CHARACTER_TEXTURES) {
    if (!scene.textures.exists(textureKey(name))) load.image(textureKey(name), characterUrl(name));
  }
  for (const name of EFFECTS) {
    if (!scene.cache.audio.exists(effectKey(name))) load.audio(effectKey(name), effectUrls(name));
  }
  for (const name of LOOPS) {
    if (!scene.cache.audio.exists(loopKey(name))) load.audio(loopKey(name), loopUrls(name));
  }
}
