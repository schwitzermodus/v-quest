// Zugriff auf Figuren und Level im Spiel. Frei von Phaser und vom Validator.
// Die Daten bündelt Vite zur Build-Zeit; jede Datei im Datenordner ist ohne Codeänderung dabei.
// Die CI prüft jede Datei gegen ihr Schema (npm run content:check), daher genügt hier `as`.
import type { CardData, CharacterData, DialogueData, LevelData, QuizData } from './types';

export {
  AREAS,
  CARD_TOPICS,
  MECHANICS,
  PRODUCT_SHAPES,
  QUIZ_FORMATS,
  type Area,
  type CardData,
  type CardTopic,
  type CharacterData,
  type DialogueAnswer,
  type DialogueData,
  type DialogueRound,
  type HiddenObjectIngredient,
  type HiddenObjectLevelData,
  type HiddenObjectList,
  type LevelData,
  type Mechanic,
  type ProductShape,
  type PuzzleLevelData,
  type PuzzleOption,
  type PuzzleSlot,
  type QuizData,
  type QuizFormat,
  type QuizMatching,
  type QuizMultipleChoice,
  type QuizPair,
  type QuizQuestion,
  type QuizTrueFalse,
  type ReactionLevelData,
  type ReactionProduct,
  type SourceData,
} from './types';

const characterModules = import.meta.glob<unknown>('./data/characters/*.json', {
  eager: true,
  import: 'default',
});
const levelModules = import.meta.glob<unknown>('./data/levels/*.json', { eager: true, import: 'default' });
const cardModules = import.meta.glob<unknown>('./data/cards/*.json', { eager: true, import: 'default' });
const dialogueModules = import.meta.glob<unknown>('./data/dialogues/*.json', { eager: true, import: 'default' });
const quizModules = import.meta.glob<unknown>('./data/quizzes/*.json', { eager: true, import: 'default' });

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

/** Kopiert und friert ein, damit keine Szene Inhalte versehentlich verändert. */
function freezeAll<T>(modules: Record<string, unknown>): T[] {
  return Object.values(modules).map((data) => deepFreeze(structuredClone(data) as T));
}

const characters: readonly CharacterData[] = Object.freeze(
  freezeAll<CharacterData>(characterModules).sort((a, b) => a.stage - b.stage),
);
const levels: readonly LevelData[] = Object.freeze(freezeAll<LevelData>(levelModules));
const levelsById: ReadonlyMap<string, LevelData> = new Map(levels.map((level) => [level.id, level]));
const cards: readonly CardData[] = Object.freeze(freezeAll<CardData>(cardModules));
const cardsById: ReadonlyMap<string, CardData> = new Map(cards.map((card) => [card.id, card]));
const dialoguesById: ReadonlyMap<string, DialogueData> = new Map(
  freezeAll<DialogueData>(dialogueModules).map((dialogue) => [dialogue.id, dialogue]),
);
const quizzesById: ReadonlyMap<string, QuizData> = new Map(freezeAll<QuizData>(quizModules).map((quiz) => [quiz.id, quiz]));
const EMPTY: readonly string[] = Object.freeze([]);

/** Alle Figuren, nach Stufe aufsteigend. */
export function getCharacters(): readonly CharacterData[] {
  return characters;
}

export function getCharacterData(id: string): CharacterData | undefined {
  return characters.find((character) => character.id === id);
}

/** Alle Level in beliebiger Reihenfolge; die Reihenfolge eines Pfads liefert getPathStationIds. */
export function getLevels(): readonly LevelData[] {
  return levels;
}

/** Level zur ID oder `undefined`, wenn es keinen Datensatz gibt. */
export function getLevel(id: string): LevelData | undefined {
  return levelsById.get(id);
}

/** Geordnete Stations-IDs des Pfads; leer bei unbekannter Figur oder leerem Pfad. */
export function getPathStationIds(characterId: string): readonly string[] {
  return getCharacterData(characterId)?.stations ?? EMPTY;
}

/** Alle Wissenskarten in beliebiger Reihenfolge. */
export function getCards(): readonly CardData[] {
  return cards;
}

/** Karte zur ID oder `undefined`, wenn es keinen Datensatz gibt. */
export function getCard(id: string): CardData | undefined {
  return cardsById.get(id);
}

/** Dialog zur ID oder `undefined`, wenn es keinen Datensatz gibt. */
export function getDialogue(id: string): DialogueData | undefined {
  return dialoguesById.get(id);
}

/** Quiz zur ID oder `undefined`, wenn es keinen Datensatz gibt. */
export function getQuiz(id: string): QuizData | undefined {
  return quizzesById.get(id);
}
