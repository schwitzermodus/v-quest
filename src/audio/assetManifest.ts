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
export const effectUrl = (name: EffectName): string => `${base()}assets/audio/${name}.ogg`;
export const loopUrl = (name: LoopName): string => `${base()}assets/audio/loop-${name}.mp3`;
