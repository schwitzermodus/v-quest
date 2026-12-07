// Gemeinsame Minispiel-Schnittstelle, frei von Phaser (testbar mit Vitest).
// Ein Minispiel bekommt Leveldaten und Lebenswerte und meldet genau ein Ergebnis an den Rahmen.
// Es verbucht nie selbst: Prüfen und Verbuchen übernimmt der Rahmen (src/ui/playFlow.ts).
import type { LevelData, Mechanic } from '../content';
import type { LifeValueChanges, LifeValues } from '../core';
import type { MinigameHost } from './host';

/** Eingabe eines Minispiels. `lifeValues` ist eine eingefrorene Kopie. */
export interface MinigameInput {
  readonly characterId: string;
  readonly level: LevelData;
  readonly lifeValues: LifeValues;
  /**
   * Startwert für Zufall, ganze Zahl von 0 bis 4294967295. Jeder Zufall eines Minispiels kommt
   * allein hieraus (nie aus dem Zufall des Browsers). Mit `seed=<Zahl>` in der Adresse fest, sonst je Runde zufällig.
   */
  readonly seed: number;
}

/** Ergebnis eines Minispiels. Der Rahmen prüft es, bevor er es verbucht. */
export interface MinigameResult {
  /** Sterne 0 bis 3. */
  readonly stars: number;
  /** Änderungen (Deltas), nie Absolutwerte; der Spielkern rechnet und begrenzt. */
  readonly lifeValueChanges: LifeValueChanges;
  /** IDs der ausgelösten Wissenskarten in der Reihenfolge des Auftretens. */
  readonly cardIds: readonly string[];
}

export interface MinigameHandle {
  /** Räumt alle Objekte des Minispiels auf. */
  destroy(): void;
}

export interface MinigameModule {
  readonly mechanic: Mechanic;
  start(host: MinigameHost, input: MinigameInput): MinigameHandle;
}
