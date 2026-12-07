# src/minigames

Gemeinsamer Minispiel-Rahmen (Start, Wissenskarten, Ergebnis) und die Mechaniken. Phaser-freie Dateien sind mit Vitest testbar; `host.ts` importiert Phaser nur als Typ.

| Datei | Inhalt |
| --- | --- |
| `types.ts` | `MinigameInput` (Leveldaten, Lebenswerte, `seed`), `MinigameResult`, `MinigameHandle`, `MinigameModule` |
| `host.ts` | `MinigameHost`: was der Rahmen einem Minispiel anbietet (`scene`, `ui`, `area`, `addLabel`, `addButton`, `publish`, `finish`) und die Hook-Typen (`MinigameHookState`, `ReactionHookState`) |
| `registry.ts` | `getMinigame(mechanic)`: registrierte Minispiele, in diesem Stand nur `reaction` |
| `result.ts` | `validateMinigameResult`, `toResultInput`: Ergebnis prüfen und in eine Spielkern-Eingabe wandeln |
| `placeholder.ts` | Platzhalter-Minispiel zum Ausprobieren des Rahmens, nicht in der Registry |
| `reaction/` | Wocheneinkauf (Mechanik `reaction`, Station `jonas-01`), siehe unten |

## Schnittstelle

Ein Minispiel ist ein `MinigameModule`: Es bekommt Leveldaten, Lebenswerte und einen Startwert (`MinigameInput`) und meldet genau ein Ergebnis (`MinigameResult`: Sterne 0 bis 3, Lebenswert-Änderungen als Deltas, Karten-IDs) über `host.finish(result)`. Jeder weitere Aufruf von `finish` wirkt nicht. Texte kommen über `t()`.

- **`input.seed`** (Pflicht, ganze Zahl 0 bis 4294967295): `PlayScene.startRound` setzt ihn je Runde neu, aus `?seed=<zahl>` in der Adresse (`readSeed` in `src/seed.ts`) oder sonst zufällig (`nextSeed`). Jeder Zufall im Minispiel kommt aus diesem Startwert; `Math.random` ist unter `src/minigames` verboten. Der Platzhalter ignoriert ihn. Der Startwert erscheint nie als Text, nur im Test-Hook.
- **`host.publish(state)`**: legt einen Schnappschuss als `play.minigame` in den Test-Hook (`window.__VQUEST__`), nur für Tests, nie für die Spiellogik. Der Rahmen übernimmt ihn nur für die laufende Runde.

```ts
import { t } from "../i18n";
import type { MinigameModule } from "./types";

export const example: MinigameModule = {
  mechanic: "reaction",
  start(host, input) {
    const seed = input.seed; // einziger Zufall des Spiels
    host.addButton({
      id: "example:go", x: 360, y: 600, width: 400, height: 100,
      label: t("reaction.start"), container: "example",
      onTap: () => host.finish({ stars: seed % 2 === 0 ? 3 : 2, lifeValueChanges: {}, cardIds: [] }),
    });
    return { destroy: () => {} };
  },
};
```

## Neues Minispiel in die Registry

1. Ordner `src/minigames/<mechanik>/` (oder eine Datei `<mechanik>.ts`) mit einem `MinigameModule` anlegen; Regeln Phaser-frei in eine eigene Datei.
2. In `registry.ts` unter der Mechanik eintragen. Ab dann startet eine Station dieser Mechanik ohne Vorschau direkt das Spiel statt des „Kommt bald!“-Overlays (`resolveStationAction`); in der Vorschau öffnet sie das Overlay „Bereit?“ mit „Spiel starten“.
3. Texte nur in `locales/de.json`, Karten als Daten unter `src/content/data/cards/`, Regelwerte in den Leveldaten.

## Wocheneinkauf (`reaction/`)

| Datei | Inhalt |
| --- | --- |
| `reaction/rules.ts` | Phaser-freier Zustandsautomat mit simulierter Zeit: `createConfig`, `createRound`, `start`, `advance`, `pause`, `resume`, `tap`, `toResult`. Aus `src/content` und `src/core` nur `import type`, zur Laufzeit kein Import (Test in `reactionRules.test.ts`) |
| `reaction/random.ts` | `mulberry32`: Zufallsfolge aus dem Startwert |
| `reaction/productView.ts` | Kärtchen 230 × 170 mit gezeichneter Packungsform, Preis und Name |
| `reaction/index.ts` | `reactionMinigame`: Einführung, Kopfleiste, Regal, Wagen, Pause, Banner, Eingabe, Hook-Meldung |

Regeln (Zahlen aus `rules.ts` und `jonas-01.json`):

- **Geld**: `baseMoney + ⌊Budget / 10⌋` (Budget 50 → 25 €). **Tempo-Faktor** aus Gelassenheit: `1,1 − 0,2 · Gelassenheit / 100` (50 → 1,0).
- **Tempo**: 170 px/s × Faktor, ein neues Produkt alle 1,4 s / Faktor. Die **Steigerung** wächst linear über die Rundenzeit bis `tempoIncreasePercent` (20 %: zum Ende 204 px/s, ≈ 1,17 s).
- Drei Böden, nie zweimal hintereinander derselbe; 65 % der Produkte vegan. Ein Schritt ist höchstens 100 ms lang (Ruckler).
- **Tipp** auf ein ganz sichtbares Produkt im Regal: vegan und bezahlbar → Wagen, Geld sinkt; vegan, Geld reicht nicht → zählt `failedPurchases`; nicht vegan → Fehlgriff, Produkt bleibt im Regal, Karte des Produkts (`cardId`) merkt sich das Spiel. Durchgerutschte vegane Produkte zählen nur.
- **Ende**: Liste voll (Ziel 15) vor Zeit um (75 s) vor Geld alle.
- **Sterne** aus `Punkte = im Wagen − 2 × Fehlgriffe`: ≥ Ziel 3 ★, ≥ ⌈2/3 Ziel⌉ 2 ★, ≥ ⌈1/3 Ziel⌉ 1 ★, sonst 0 ★.
- **Lebenswerte** (Schritt 5): Budget −5, wenn einmal das Geld nicht reichte; sonst +5 bei voller Liste mit ≥ 3 € Rest. Gelassenheit +5 bei voller Liste ohne Fehlgriff; −5 bei ≥ 3 Fehlgriffen oder wenn die Zeit ablief. Beziehungen ändern sich nie; Änderungen 0 fehlen im Ergebnis.
- **Karten**: nur aus Fehlgriffen, jede höchstens einmal (Whey-Pulver → `whey-is-milk`).
- `host.publish` meldet höchstens alle 80 ms Spielzeit sowie bei Spawn, Tipp und Ende; Produkttexte werden nur gemeldet, solange ihr Kärtchen ganz sichtbar und nicht verdeckt ist.

## Regel: Minispiele verbuchen nie selbst

Der Rahmen (`src/ui/playFlow.ts`, `finishMinigame`) prüft das Ergebnis mit `validateMinigameResult` (Sterne, Lebenswerte, bekannte Karten) und verbucht es atomar, bevor irgendetwas angezeigt wird. Ein Minispiel kennt weder Spielstand noch Speicher noch Navigation. `tests/unit/minigames-guardrails.test.ts` prüft rekursiv alle Dateien unter `src/minigames/**` (auch Unterordner wie `reaction/`) auf verbotene Importe (Spielstand, Speicher, Navigation) und auf `Math.random`.

## Platzhalter

`createPlaceholderMinigame` zeigt vier Knöpfe (3 bis 0 ★) und liefert Beispielkarten (`PLACEHOLDER_CARD_IDS`). Er ist nur in der Vorschau (`?vorschau`) über „Rahmen ausprobieren“ erreichbar.
