// Wiedergabe über den Sound-Manager von Phaser. Fehlt eine Datei im Cache (Ladefehler), entfällt
// nur diese Wiedergabe; nichts davon wirft.
import Phaser from 'phaser';
import { CHARACTER_TEXTURES, characterUrl, effectKey, effectUrl, loopKey, loopUrl, textureKey } from './assetManifest';
import { EFFECTS, LOOPS, type AudioBackend, type EffectName, type LoopName } from './audioService';

export class PhaserAudioBackend implements AudioBackend {
  private readonly game: Phaser.Game;
  private loop: Phaser.Sound.BaseSound | null = null;
  private startToken = 0;

  constructor(game: Phaser.Game) {
    this.game = game;
  }

  playEffect(name: EffectName, volume: number): void {
    const key = effectKey(name);
    if (!this.game.cache.audio.exists(key)) return;
    this.game.sound.play(key, { volume });
  }

  startLoop(name: LoopName, volume: number): void {
    this.stopLoop();
    const key = loopKey(name);
    if (!this.game.cache.audio.exists(key)) return;
    const token = ++this.startToken;
    const begin = (): void => {
      if (token !== this.startToken) return;
      const sound = this.game.sound.add(key, { loop: true, volume });
      this.loop = sound;
      sound.play();
    };
    // Noch gesperrter Audio-Kontext: Phaser entsperrt beim ersten Tipp, dann geht es los
    if (this.game.sound.locked) this.game.sound.once(Phaser.Sound.Events.UNLOCKED, begin);
    else begin();
  }

  stopLoop(): void {
    this.startToken += 1;
    if (this.loop === null) return;
    this.loop.stop();
    this.loop.destroy();
    this.loop = null;
  }
}

/**
 * Lädt Figurengrafik und Sounds. Ein Ladefehler (`loaderror`) wird nur als Warnung gemeldet:
 * die Szene läuft weiter, die Grafik fällt auf Formen zurück, die Wiedergabe entfällt.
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
    if (!scene.cache.audio.exists(effectKey(name))) load.audio(effectKey(name), effectUrl(name));
  }
  for (const name of LOOPS) {
    if (!scene.cache.audio.exists(loopKey(name))) load.audio(loopKey(name), loopUrl(name));
  }
}
