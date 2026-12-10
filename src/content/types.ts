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

/** Gezeichnete Packungsformen der Produkte im Reaktionsspiel; gleiche Wörter wie im Level-Schema. */
export const PRODUCT_SHAPES = ['bottle', 'block', 'box', 'can', 'tub', 'wedge', 'bag', 'round', 'pack'] as const;
export type ProductShape = (typeof PRODUCT_SHAPES)[number];

/** Produkt im Reaktionsspiel. Preis in ganzen Spiel-Euro (Fantasiepreis). */
export interface ReactionProduct {
  readonly id: string;
  readonly nameKey: string;
  readonly vegan: boolean;
  readonly price: number;
  readonly shape: ProductShape;
  /** Hex-Farbe der Form #RRGGBB (Großbuchstaben). */
  readonly color: string;
  /** Wissenskarte nach einem Fehlgriff auf dieses Produkt. */
  readonly cardId?: string;
}

/** Daten eines Reaktions-Levels (Mechanik `reaction`). */
export interface ReactionLevelData {
  /** Listenziel: so viele vegane Produkte sollen in den Wagen. */
  readonly goal: number;
  readonly durationSeconds: number;
  /** Spielgeld ohne Budget-Bonus in ganzen Euro. */
  readonly baseMoney: number;
  /** Steigerung von Tempo und Takt über die Rundendauer in Prozent. */
  readonly tempoIncreasePercent: number;
  readonly products: readonly ReactionProduct[];
}

/** Zutat im Such-Spiel: eindeutig tierisch (`animal: true`) oder nicht tierisch. */
export interface HiddenObjectIngredient {
  readonly id: string;
  readonly nameKey: string;
  readonly animal: boolean;
  /** Wissenskarte, wenn diese Zutat übersehen wird; nur bei tierischen Zutaten. */
  readonly cardId?: string;
}

/** Zutatenliste eines fiktiven Produkts; `ingredients` sind Zutaten-IDs in fester Reihenfolge. */
export interface HiddenObjectList {
  readonly id: string;
  readonly nameKey: string;
  readonly ingredients: readonly string[];
}

/** Daten eines Such-Levels (Mechanik `hidden-object`). */
export interface HiddenObjectLevelData {
  /** Bedenkzeit ohne Gelassenheits-Bonus in Sekunden. */
  readonly baseSeconds: number;
  readonly ingredients: readonly HiddenObjectIngredient[];
  readonly lists: readonly HiddenObjectList[];
}

/** Zutat eines Puzzle-Schritts: passt (pflanzlich) oder nicht (tierisch). Preis in ganzen Spiel-Euro. */
export interface PuzzleOption {
  readonly id: string;
  readonly nameKey: string;
  readonly fit: boolean;
  readonly price: number;
  /** Wissenskarte nach einem Fehlgriff auf diese Zutat; nur bei nicht passenden Zutaten. */
  readonly cardId?: string;
}

/** Schritt eines Puzzle-Levels (z. B. „Ei“) mit genau vier Zutaten. */
export interface PuzzleSlot {
  readonly id: string;
  /** Name des Platzes im Rezept. */
  readonly labelKey: string;
  /** Frage des Schritts. */
  readonly promptKey: string;
  readonly options: readonly PuzzleOption[];
}

/** Daten eines Puzzle-Levels (Mechanik `puzzle`). */
export interface PuzzleLevelData {
  /** Spielgeld ohne Budget-Bonus in ganzen Euro. */
  readonly baseMoney: number;
  /** Schritte in fester Reihenfolge. */
  readonly slots: readonly PuzzleSlot[];
}

/** Level (Station). Quiz-Stationen haben keinen Lebensbereich und keine betroffenen Lebenswerte. */
export interface LevelData {
  readonly id: string;
  readonly titleKey: string;
  readonly mechanic: Mechanic;
  readonly area?: Area;
  readonly affectedLifeValues: readonly LifeValueKey[];
  /** Pflicht bei Mechanik `reaction`, sonst nie vorhanden. */
  readonly reaction?: ReactionLevelData;
  /** Pflicht bei Mechanik `hidden-object`, sonst nie vorhanden. */
  readonly hiddenObject?: HiddenObjectLevelData;
  /** Pflicht bei Mechanik `puzzle`, sonst nie vorhanden. */
  readonly puzzle?: PuzzleLevelData;
  /** ID des Dialogs unter `data/dialogues/`; Pflicht bei Mechanik `dialogue`, sonst nie vorhanden. */
  readonly dialogueId?: string;
  /** ID des Quiz unter `data/quizzes/`; Pflicht bei Mechanik `quiz`, sonst nie vorhanden. */
  readonly quizId?: string;
}

/** Antwort einer Dialog-Runde mit Stimmungsänderung, Reaktion der Runde und optionaler Wissenskarte. */
export interface DialogueAnswer {
  readonly textKey: string;
  /** Änderung der Stimmung (z. B. +20 freundlich, 0 ausweichend, −15 belehrend). */
  readonly moodChange: number;
  readonly reactionKey?: string;
  /** Wissenskarte nach dieser Antwort; nur bei negativer Stimmungsänderung. */
  readonly cardId?: string;
}

/** Runde eines Dialogs: Sprecher, Spruch und genau drei Antworten. */
export interface DialogueRound {
  readonly speakerKey: string;
  readonly promptKey: string;
  readonly answers: readonly DialogueAnswer[];
}

/** Dialog-Datensatz (`dialogue.schema.json`); Runden in fester Reihenfolge. */
export interface DialogueData {
  readonly id: string;
  readonly rounds: readonly DialogueRound[];
}

/** Formate einer Quizfrage; gleiche Wörter wie im Quiz-Schema. */
export const QUIZ_FORMATS = ['multiple-choice', 'true-false', 'matching'] as const;
export type QuizFormat = (typeof QUIZ_FORMATS)[number];

/** Felder jeder Quizfrage. `cardId` verlangt die Inhaltsprüfung an jeder Frage einer Quiz-Station. */
interface QuizQuestionBase {
  readonly promptKey: string;
  readonly cardId?: string;
  readonly source: SourceData;
}

/** Multiple Choice: 2–4 Optionen, `correctIndex` zeigt auf die richtige (Platz in den Daten). */
export interface QuizMultipleChoice extends QuizQuestionBase {
  readonly format: 'multiple-choice';
  readonly optionKeys: readonly string[];
  readonly correctIndex: number;
}

/** Richtig/Falsch: `correct` ist die richtige Antwort auf die Aussage. */
export interface QuizTrueFalse extends QuizQuestionBase {
  readonly format: 'true-false';
  readonly correct: boolean;
}

/** Paar einer Zuordnen-Frage. */
export interface QuizPair {
  readonly leftKey: string;
  readonly rightKey: string;
}

/** Zuordnen: 2–4 Paare in der richtigen Zuordnung; die rechte Spalte mischt das Spiel. */
export interface QuizMatching extends QuizQuestionBase {
  readonly format: 'matching';
  readonly pairs: readonly QuizPair[];
}

/** Quizfrage, unterschieden nach `format`. */
export type QuizQuestion = QuizMultipleChoice | QuizTrueFalse | QuizMatching;

/** Quiz-Datensatz (`quiz.schema.json`); fünf Fragen in fester Reihenfolge. */
export interface QuizData {
  readonly id: string;
  readonly titleKey: string;
  readonly questions: readonly QuizQuestion[];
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
