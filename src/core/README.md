# src/core

Phaser-freie Spiellogik: Lebenswerte, Sterne, Fortschritt, Spielstand und das `SaveRepository`. Wird mit Vitest ohne Browser getestet (`tests/unit/core/`). Lint verbietet hier `phaser`, `window`, `document` und `localStorage`.

Alles Öffentliche kommt aus `src/core/index.ts`. Die Browser-Anbindung liegt außerhalb in `src/session.ts` und ist die einzige Stelle mit `window.localStorage`.

## Öffentliche API

```ts
import {
  bookResult, createInitialState, getCharacter,  // reine Spielregeln
  isUnlocked, totalStars, getStationStars, isStars,
  applyLifeValueChanges, DEFAULT_LIFE_VALUES, LIFE_VALUE_KEYS,
  GameSession, StorageSaveRepository, InMemorySaveRepository, SAVE_KEY,
  parseSaveData, toSaveData, SAVE_VERSION,
} from './core';
```

| Signatur | Zweck |
|---|---|
| `createInitialState(): GameState` | Neuer Spielstand ohne Figuren und ohne gesehene Karten (`seenCards: []`) |
| `getCharacter(state, characterId): CharacterState` | Lebenswerte und Sterne einer Figur; ohne Eintrag 50/50/50 und keine Sterne, ohne den Spielstand zu ändern |
| `bookResult(state, input: ResultInput): BookResult` | Verbucht ein Ergebnis (Sterne, Lebenswert-Änderungen, optional `cardIds`) als Ganzes oder lehnt es ab; `state` bleibt unverändert |
| `isUnlocked(stars, path, stationId): boolean` | Freischaltung entlang des Level-Pfads |
| `totalStars(stars): number` | Sternesumme einer Figur |
| `getStationStars(stars, stationId): Stars \| undefined` | Beste Sterne; `undefined` = nicht gespielt |
| `applyLifeValueChanges(values, changes?): ApplyLifeValueChangesResult` | Rechenregel Lebenswerte, `{ ok: false }` bei ungültiger Änderung |
| `new GameSession(repository: SaveRepository)` | Lädt beim Erzeugen, speichert nach jeder erfolgreichen Verbuchung |
| `session.bookResult(input): SessionBookResult` | Wie `bookResult`, zusätzlich `saved: boolean` bei Erfolg |
| `session.state`, `session.getCharacter(id)` | Aktueller Spielstand, `session.state.seenCards` = gesehene Karten |
| `parseSaveData(data: unknown): GameState \| null` | Prüft gelesene Daten, `null` bei jedem Verstoß |
| `toSaveData(state): SaveDataV1` | Spielstand im Speicherformat |

### Beispiel

```ts
const path = ['jonas-01', 'jonas-02', 'jonas-03'];
const session = new GameSession(new InMemorySaveRepository());
const result = session.bookResult({
  characterId: 'jonas',
  path,
  stationId: 'jonas-01',
  stars: 3,
  lifeValueChanges: { budget: -5, serenity: 10 },
  cardIds: ['whey-is-milk'],                         // optional, landet in session.state.seenCards
});
if (result.ok) {
  const jonas = session.getCharacter('jonas');      // Budget 45, Gelassenheit 60
  isUnlocked(jonas.stars, path, 'jonas-02');        // true
  totalStars(jonas.stars);                          // 3
} else {
  console.warn(result.reason);                       // Code für die Entwicklung
}
```

Im Spiel wird die fertige Instanz aus `src/session.ts` benutzt (`import { session } from './session'`).

## Rechenregeln

- **Lebenswerte** `relationships`, `budget`, `serenity` (Beziehungen, Budget, Gelassenheit), Start 50/50/50 je Figur.
  `neu = min(100, max(0, Math.round(alt + änderung)))`: gerundet wird die Summe, halbe Werte Richtung +∞ (47,5 → 48, 52,5 → 53). Bei 0 geht es weiter, kein Game Over.
- **Sterne** 0 bis 3 je Versuch, 0 = nicht bestanden. Je Station zählt das beste Ergebnis. Lebenswert-Änderungen wirken bei jedem verbuchten Versuch, auch bei 0 Sternen und Wiederholungen.
- **Gesehene Karten:** `cardIds` ist optional. Neue IDs werden hinten an `seenCards` angehängt, bekannte ausgelassen; **auch innerhalb der Eingabe wird dedupliziert** (`['a','a']` ergibt einmal `a`), damit `seenCards` nie Wiederholungen enthält. `seenCards` gilt für den ganzen Spielstand, nicht je Figur. Ob eine ID im Inhalt existiert, prüft der Spielkern nicht, das macht der Rahmen vor dem Verbuchen.
- **Freischaltung:** Die erste Station im Pfad ist immer offen, jede weitere ab 1 Stern auf der direkt vorherigen.
- **Ablehnung** (`reason`), geprüft in dieser Reihenfolge: `invalid-character` (fehlende oder leere Figuren-ID), `invalid-stars`, `invalid-life-value-change` (unbekannter Schlüssel, keine endliche Zahl), `invalid-cards` (`cardIds` ist kein Array aus nicht leeren Zeichenketten), `unknown-station` (nicht im Pfad), `station-locked`. Abgelehnt heißt: nichts verbucht, nichts gespeichert.

## Spielstandformat (Version 1)

Speicherschlüssel `vquest.save`, Inhalt JSON:

```json
{
  "version": 1,
  "characters": {
    "jonas": {
      "lifeValues": { "relationships": 50, "budget": 45, "serenity": 60 },
      "stars": { "jonas-01": 3, "jonas-02": 0 }
    }
  },
  "seenCards": ["whey-is-milk", "vegan-label"]
}
```

`stars` enthält nur gespielte Stationen (fehlt = nicht gespielt, `0` = gespielt, nicht bestanden). Ein Spielstand mit anderer Version, falschen Typen, Kommazahlen oder Werten außerhalb von 0–100 bzw. 0–3 gilt als beschädigt: Das Spiel startet mit einem neuen Spielstand, der beim nächsten verbuchten Ergebnis den alten ersetzt. `seenCards` ist optional: fehlt es, lädt der Spielstand ohne gesehene Karten (Format bleibt Version 1); ist es kein Array aus nicht leeren, voneinander verschiedenen Zeichenketten, gilt der Spielstand als beschädigt. Unbekannte zusätzliche Felder werden ignoriert. **Hinweis zu alten Tabs:** Eine ältere Version des Spiels (etwa ein gecachter Tab) ignoriert `seenCards` und überschreibt es beim nächsten Speichern; gesehene Karten können so verloren gehen, nie Sterne oder Lebenswerte. Speicherprobleme meldet `src/session.ts` nur per `console.warn`; ist der Speicher gesperrt, hält `InMemorySaveRepository` den Spielstand für die laufende Sitzung.
