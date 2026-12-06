# src/minigames

Gemeinsamer Minispiel-Rahmen (Start, Wissenskarten, Ergebnis) und die Mechaniken. Phaser-freie Dateien sind mit Vitest testbar; `host.ts` importiert Phaser nur als Typ.

| Datei | Inhalt |
| --- | --- |
| `types.ts` | `MinigameInput`, `MinigameResult`, `MinigameHandle`, `MinigameModule` |
| `host.ts` | `MinigameHost`: was der Rahmen einem Minispiel anbietet (`scene`, `ui`, `area`, `addLabel`, `addButton`, `finish`) |
| `registry.ts` | `getMinigame(mechanic)`: registrierte Minispiele, in diesem Stand leer |
| `result.ts` | `validateMinigameResult`, `toResultInput`: Ergebnis prüfen und in eine Spielkern-Eingabe wandeln |
| `placeholder.ts` | Platzhalter-Minispiel zum Ausprobieren des Rahmens, nicht in der Registry |

## Schnittstelle

Ein Minispiel ist ein `MinigameModule`: Es bekommt Leveldaten und Lebenswerte (`MinigameInput`) und meldet genau ein Ergebnis (`MinigameResult`: Sterne 0 bis 3, Lebenswert-Änderungen als Deltas, Karten-IDs) über `host.finish(result)`. Jeder weitere Aufruf von `finish` wirkt nicht. Texte kommen über `t()`.

```ts
import { t } from "../i18n";
import type { MinigameModule } from "./types";

export const reaction: MinigameModule = {
  mechanic: "reaction",
  start(host) {
    host.addButton({
      id: "reaction:go", x: 360, y: 600, width: 400, height: 100,
      label: t("reaction.go"), container: "reaction",
      onTap: () => host.finish({ stars: 3, lifeValueChanges: {}, cardIds: [] }),
    });
    return { destroy: () => {} };
  },
};
```

## Neues Minispiel in die Registry

1. Datei `src/minigames/<mechanik>.ts` mit einem `MinigameModule` anlegen.
2. In `registry.ts` unter der Mechanik eintragen. Ab dann startet eine Station dieser Mechanik das Spiel statt des „Kommt bald!“-Overlays (`resolveStationAction`).
3. Texte nur in `locales/de.json`, Karten als Daten unter `src/content/data/cards/`.

## Regel: Minispiele verbuchen nie selbst

Der Rahmen (`src/ui/playFlow.ts`, `finishMinigame`) prüft das Ergebnis mit `validateMinigameResult` (Sterne, Lebenswerte, bekannte Karten) und verbucht es atomar, bevor irgendetwas angezeigt wird. Ein Minispiel kennt weder Spielstand noch Speicher; `tests/unit/minigames-guardrails.test.ts` stellt das sicher.

## Platzhalter

`createPlaceholderMinigame` zeigt vier Knöpfe (3 bis 0 ★) und liefert Beispielkarten (`PLACEHOLDER_CARD_IDS`). Er ist nur in der Vorschau (`?vorschau`) über „Rahmen ausprobieren“ erreichbar.
