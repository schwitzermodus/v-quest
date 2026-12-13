// Welche Dateien unter public/assets/ das Spiel lädt. Jede Datei steht mit Quelle und Lizenz in assets/CREDITS.md.
import type { EffectName, LoopName } from './audioService';

const base = (): string => import.meta.env.BASE_URL;

export const CHARACTER_TEXTURES = ['player', 'female', 'adventurer', 'soldier'] as const;
export type CharacterTexture = (typeof CHARACTER_TEXTURES)[number];

/** Grafik je Figur: ein freies Pack, unterschieden über die Figurenfarbe aus den Leveldaten. */
const CHARACTER_FRAMES: Readonly<Record<string, CharacterTexture>> = {
  jonas: 'player',
  tom: 'adventurer',
  mia: 'female',
  aylin: 'female',
  helga: 'soldier',
};

export function characterTexture(characterId: string): string | undefined {
  const frame = CHARACTER_FRAMES[characterId];
  return frame === undefined ? undefined : textureKey(frame);
}

export const textureKey = (name: string): string => `char-${name}`;
export const effectKey = (name: EffectName): string => `sfx-${name}`;
export const loopKey = (name: LoopName): string => `loop-${name}`;

export const characterUrl = (name: CharacterTexture): string => `${base()}assets/characters/${name}.png`;
/**
 * Tonformate in Ladereihenfolge: Phaser nimmt das erste, das das Gerät abspielen kann. AAC zuerst,
 * weil Safari auf iOS kein Ogg Vorbis abspielt; die übrigen Browser greifen notfalls zu `.ogg`.
 */
export const AUDIO_FORMATS = ['m4a', 'ogg'] as const;
export type AudioFormat = (typeof AUDIO_FORMATS)[number];

const audioUrls = (file: string): string[] => AUDIO_FORMATS.map((format) => `${base()}assets/audio/${file}.${format}`);
export const effectUrls = (name: EffectName): string[] => audioUrls(name);
export const loopUrls = (name: LoopName): string[] => audioUrls(`loop-${name}`);

/** Format, das Phaser bei diesen Gerätefähigkeiten lädt (`game.device.audio`), oder `null` ohne passendes. */
export function chooseAudioFormat(supports: Readonly<Partial<Record<AudioFormat, boolean>>>): AudioFormat | null {
  return AUDIO_FORMATS.find((format) => supports[format] === true) ?? null;
}
