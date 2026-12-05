// Öffentliche API des Spielkerns. Frei von Phaser und Browser-Objekten.
export {
  applyLifeValueChanges,
  DEFAULT_LIFE_VALUES,
  isLifeValueKey,
  LIFE_VALUE_KEYS,
  MAX_LIFE_VALUE,
  MIN_LIFE_VALUE,
  type ApplyLifeValueChangesResult,
  type LifeValueChanges,
  type LifeValueKey,
  type LifeValues,
} from './lifeValues';
export {
  getStationStars,
  isStars,
  isUnlocked,
  MAX_STARS,
  totalStars,
  type Stars,
  type StationStars,
} from './progress';
export {
  bookResult,
  createInitialState,
  getCharacter,
  type BookRejectionReason,
  type BookResult,
  type CharacterState,
  type GameState,
  type ResultInput,
} from './gameState';
export { parseSaveData, SAVE_VERSION, toSaveData, type SaveDataV1 } from './saveFormat';
export {
  InMemorySaveRepository,
  SAVE_KEY,
  StorageSaveRepository,
  type SaveRepository,
  type SaveWarning,
  type StorageLike,
} from './saveRepository';
export { GameSession, type SessionBookResult } from './gameSession';
