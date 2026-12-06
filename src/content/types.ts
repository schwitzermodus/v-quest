// Typen der Spielinhalte, handgeschrieben passend zu den Schemas in ./schemas.
// Ein Test gleicht MECHANICS, AREAS und die Lebenswerte mit dem Level-Schema ab.
import type { LifeValueKey } from '../core';

/** Mechaniken; gleiche Wörter wie die Namen der Minispiel-Changes. */
export const MECHANICS = ['reaction', 'hidden-object', 'puzzle', 'dialogue', 'quiz'] as const;
export type Mechanic = (typeof MECHANICS)[number];

/** Lebensbereiche: Einkaufen & Kochen, Soziales Umfeld, Unterwegs, Gesellschaft & Konsum. */
export const AREAS = ['shopping-cooking', 'social', 'on-the-go', 'society'] as const;
export type Area = (typeof AREAS)[number];

/** Figur mit Stufe (1–5), Textschlüsseln, Farbe, Verfügbarkeit und geordnetem Level-Pfad. */
export interface CharacterData {
  readonly id: string;
  readonly stage: number;
  readonly nameKey: string;
  readonly stageNameKey: string;
  readonly descriptionKey: string;
  /** Hex-Farbe der Form #RRGGBB. */
  readonly color: string;
  readonly available: boolean;
  /** IDs der Level in Pfad-Reihenfolge; direkt als Level-Pfad für den Spielkern nutzbar. */
  readonly stations: readonly string[];
}

/** Level (Station). Quiz-Stationen haben keinen Lebensbereich und keine betroffenen Lebenswerte. */
export interface LevelData {
  readonly id: string;
  readonly titleKey: string;
  readonly mechanic: Mechanic;
  readonly area?: Area;
  readonly affectedLifeValues: readonly LifeValueKey[];
}

/** Themen einer Wissenskarte; gleiche Wörter wie im Kartenschema. */
export const CARD_TOPICS = ['product', 'nutrition', 'environment', 'animals', 'practice'] as const;
export type CardTopic = (typeof CARD_TOPICS)[number];

/** Quelle einer Aussage: Originaltitel, Adresse und Abrufdatum (JJJJ-MM-TT). */
export interface SourceData {
  readonly url: string;
  readonly title: string;
  readonly accessed: string;
}

/** Wissenskarte mit Textschlüsseln (Titel, Text) und Quelle. */
export interface CardData {
  readonly id: string;
  readonly topic: CardTopic;
  readonly titleKey: string;
  readonly textKey: string;
  readonly source: SourceData;
}
