# src/minigames

Gemeinsamer Minispiel-Rahmen (Start, Wissenskarten, Ergebnis) und die Mechaniken. Phaser-freie Dateien sind mit Vitest testbar; `host.ts` importiert Phaser nur als Typ.

| Datei | Inhalt |
| --- | --- |
| `types.ts` | `MinigameInput` (Leveldaten, Lebenswerte, `seed`), `MinigameResult`, `MinigameHandle`, `MinigameModule` |
| `host.ts` | `MinigameHost`: was der Rahmen einem Minispiel anbietet (`scene`, `ui`, `area`, `addLabel`, `addButton`, `publish`, `finish`) und die Hook-Typen: `MinigameHookState` = `ReactionHookState | HiddenObjectHookState | PuzzleHookState | DialogueHookState | QuizHookState`, unterschieden über `kind` (`'reaction'`, `'hidden-object'`, `'puzzle'`, `'dialogue'` bzw. `'quiz'`) |
| `registry.ts` | `getMinigame(mechanic)`: registrierte Minispiele, in diesem Stand `reaction`, `hidden-object`, `puzzle`, `dialogue` und `quiz` (alle bekannten Mechaniken; „Kommt bald!“ erscheint nur noch mit Testdaten ohne Minispiel) |
| `result.ts` | `validateMinigameResult`, `toResultInput`: Ergebnis prüfen und in eine Spielkern-Eingabe wandeln |
| `placeholder.ts` | Platzhalter-Minispiel zum Ausprobieren des Rahmens, nicht in der Registry |
| `shared/` | Gemeinsame Bausteine aller Minispiele, siehe unten |
| `reaction/` | Wocheneinkauf (Mechanik `reaction`, Station `jonas-01`), siehe unten |
| `hiddenObject/` | Das Kleingedruckte (Mechanik `hidden-object`, Station `jonas-02`), siehe unten |
| `puzzle/` | Kuchen ohne Ei (Mechanik `puzzle`, Station `jonas-03`), siehe unten |
| `dialogue/` | Sonntagsessen bei Mias Eltern (Mechanik `dialogue`, Station `jonas-04`), siehe unten |
| `quiz/` | Quiz-Station „Die erste Woche“ (Mechanik `quiz`, Station `jonas-05`), siehe unten |

## Schnittstelle

Ein Minispiel ist ein `MinigameModule`: Es bekommt Leveldaten, Lebenswerte und einen Startwert (`MinigameInput`) und meldet genau ein Ergebnis (`MinigameResult`: Sterne 0 bis 3, Lebenswert-Änderungen als Deltas, Karten-IDs) über `host.finish(result)`. Jeder weitere Aufruf von `finish` wirkt nicht. Texte kommen über `t()`.

- **`input.seed`** (Pflicht, ganze Zahl 0 bis 4294967295): `PlayScene.startRound` setzt ihn je Runde neu, aus `?seed=<zahl>` in der Adresse (`readSeed` in `src/seed.ts`) oder sonst zufällig (`nextSeed`). Jeder Zufall im Minispiel kommt aus diesem Startwert; `Math.random` ist unter `src/minigames` verboten. Der Platzhalter ignoriert ihn. Der Startwert erscheint nie als Text, nur im Test-Hook.
- **`host.publish(state)`**: legt einen Schnappschuss als `play.minigame` in den Test-Hook (`window.__VQUEST__`), nur für Tests, nie für die Spiellogik. Der Rahmen übernimmt ihn nur für die laufende Runde. Jeder Schnappschuss trägt `kind`; Tests prüfen `kind`, bevor sie Felder einer Mechanik lesen.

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

## Gemeinsame Bausteine (`shared/`)

| Datei | Inhalt |
| --- | --- |
| `shared/random.ts` | `nextRandom`, `mulberry32` (Zufall aus dem Startwert) und `shuffle` (Fisher-Yates, gleicher Zustand → gleiche Reihenfolge) |
| `shared/clock.ts` | `formatClock`: Sekunden als `m:ss` |
| `shared/text.ts` | `breakAtHyphens`: fester Umbruch nach Bindestrichen für Wörter breiter als die Umbruchbreite |
| `host.ui.outcome` | gemeinsame Rückmeldung für den Ton: `outcome('hit')` bei Treffer, `outcome('miss')` bei Fehler, genau einmal je Aktion (Effekt `hit`/`miss`) |
| `shared/roundUi.ts` | `addRoundButton`, `drawPill` (Kopfleiste), `showPausePanel` (deckende Pause-Tafel mit „Weiter“), `showEndBanner` (Abschluss-Banner mit Zeitglied), `bindAutoPause` (Pause bei `HIDDEN`/`BLUR`) |

`reaction/random.ts`, `reaction/rules.ts` (`formatClock`) und `reaction/productView.ts` (`breakAtHyphens`) reichen die gemeinsamen Bausteine weiter; das Verhalten des Wocheneinkaufs ist unverändert.

## Wocheneinkauf (`reaction/`)

| Datei | Inhalt |
| --- | --- |
| `reaction/rules.ts` | Phaser-freier Zustandsautomat mit simulierter Zeit: `createConfig`, `createRound`, `start`, `advance`, `pause`, `resume`, `tap`, `toResult`. Aus `src/content` und `src/core` nur `import type`, zur Laufzeit kein Import (Test in `reactionRules.test.ts`) |
| `reaction/random.ts` | `mulberry32`: Zufallsfolge aus dem Startwert (aus `shared/random.ts` weitergereicht) |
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

## Das Kleingedruckte (`hiddenObject/`)

| Datei | Inhalt |
| --- | --- |
| `hiddenObject/rules.ts` | Phaser-freier Zustandsautomat mit simulierter Zeit: `createConfig`, `createRound`, `start`, `advance`, `pause`, `resume`, `tapIngredient`, `nextList`, `toResult`, dazu `thinkingSecondsOf`, `scoreOf`, `starsOf`, `lifeValueChangesOf`, `chipRect`. Aus `src/content` und `src/core` nur `import type` (Test in `hiddenObjectRules.test.ts`) |
| `hiddenObject/labelView.ts` | Etikett mit Produktname, „Zutaten:“ und Feldern; je Feld nur Name und Markierung (offen, gefunden mit gezeichnetem Haken, nicht tierisch, übersehen), nie `animal` |
| `hiddenObject/index.ts` | `hiddenObjectMinigame`: Einführung, Kopfleiste (Zeit, Liste, Pause), Etikett, Hinweiszeile, „Nächste Liste ›“/„Fertig!“, Aufdecken, Pause, Banner, Hook-Meldung |

Regeln (Zahlen aus `rules.ts` und `jonas-02.json`):

- **Listen**: alle sechs Zutatenlisten des Levels in einer Reihenfolge aus dem Startwert (`shuffle`), je 3 bis 8 Zutaten in einem Raster aus Feldern 320 × 110 (zwei Spalten, Mitten 190 und 530, Lücken 20/15, höchstens 4 Reihen).
- **Bedenkzeit** für die ganze Runde: `baseSeconds + 3 · ⌊Gelassenheit / 10⌋` (60 s Basis: Gelassenheit 50 → 1:15, 60 → 1:18, 100 → 1:30). Ein Schritt ist höchstens 100 ms lang.
- **Tipp** auf ein offenes Feld: tierisch → gefunden (Hinweis „Gut entdeckt …“); nicht tierisch → Fehlgriff (Hinweis „Nicht tierisch: … Genau hinschauen lohnt sich.“, Feld wackelt 240 ms). Markierte Felder wirken nicht mehr.
- **Blättern** („Nächste Liste ›“, auf der letzten Liste „Fertig!“): ungetippte tierische Zutaten zählen als übersehen und werden 1,5 s aufgedeckt („Übersehen: …“), die Zeit steht so lange; sonst geht es sofort weiter.
- **Ende**: alle Listen gelesen („Alles gelesen!“) oder Zeit um („Zeit um!“); bei Zeit um zählen die offenen tierischen Zutaten der aktuellen Liste als übersehen, spätere Listen erscheinen nicht. Danach 1 s Banner, dann genau ein `host.finish`.
- **Sterne** aus `Punkte = Gefundene − Fehlgriffe`, Maßstab T = tierische Zutaten aller Listen: ≥ T 3 ★, ≥ ⌈2/3 T⌉ 2 ★, ≥ ⌈1/3 T⌉ 1 ★, sonst 0 ★.
- **Lebenswerte** (Schritt 5, nur Gelassenheit): +5 bei „Alles gelesen“ ohne Übersehenes und mit höchstens 1 Fehlgriff; −5, wenn die Zeit ablief oder Fehlgriffe plus Übersehene ≥ 3; sonst keine Änderung.
- **Karten**: nur aus übersehenen Zutaten mit `cardId`, jede höchstens einmal (etwa Gelatine → `gelatine`, Molkenpulver → `whey-is-milk`).
- **Pause** über die Schaltfläche oder von selbst bei `HIDDEN`/`BLUR`, nur in einer laufenden Liste (nicht in Einführung, Aufdecken oder nach dem Ende). Die Tafel deckt Etikett, Hinweis und Blättern ab; Felder und Blättern sind keine Ziele.
- `host.publish` meldet höchstens alle 100 ms Spielzeit sowie bei Tipp, Blättern, Pause und Ende. `chips` ist außerhalb von `running`/`reveal` leer; Etikett-Texte werden nur in `running`/`reveal` gemeldet, Hinweis und Blättern nicht in der Pause.

## Kuchen ohne Ei (`puzzle/`)

| Datei | Inhalt |
| --- | --- |
| `puzzle/rules.ts` | Phaser-freier Zustandsautomat ohne Uhr: `createConfig`, `createRound`, `start`, `pick`, `toResult`, dazu `moneyOf`, `isAffordable`, `spendableNow`, `starsOf`, `lifeValueChangesOf`, `tileRect`. Aus `src/content` und `src/core` nur `import type` (Test in `puzzleRules.test.ts`) |
| `puzzle/recipeView.ts` | Gezeichnete Rezeptkarte mit Titel und einem Platz je Schritt („fehlt noch“ bzw. Name der gewählten Zutat) |
| `puzzle/index.ts` | `puzzleMinigame`: Einführung, Kopfleiste (Schritt, Geld), Rezept, Frage, 2 × 2 Felder, Hinweiszeile, Wackeln, Banner, Hook-Meldung |

Regeln (Zahlen aus `rules.ts` und `jonas-03.json`):

- **Geld**: `baseMoney + ⌊Budget / 10⌋` (Grundgeld 4 €: Budget 0 → 4 €, 50 → 9 €, 100 → 14 €). Es sinkt nur durch passende Tipps um den Preis der Zutat.
- **Schritte** in Datenreihenfolge (Ei, Butter, Milch), je vier Felder 320 × 150 in zwei Spalten (Mitten 190 und 530, Lücken 20, erste Reihe ab 590 unter der Oberkante der Spielfläche); die Feldreihenfolge je Schritt kommt aus dem Startwert (`shuffle`).
- **Tipp** auf ein offenes Feld: passt und bezahlbar → Zutat ins Rezept, Geld sinkt, nächster Schritt (Hinweis „Passt: …“); die neuen Felder sind 300 ms gesperrt, damit ein Doppeltipp nicht durchschlägt. Passt nicht → Fehlgriff, Feld wackelt 240 ms, wird grau und wirkt nicht mehr, Hinweis „Nicht ganz: … ist ein Milchprodukt. …“. Passt, aber zu teuer → nur Hinweis „Zu teuer: …“, kein Fehlgriff, kein Abzug, kein Schrittwechsel.
- **Zu teuer** heißt: Preis > Geld − Summe der billigsten passenden Zutaten der Schritte danach. So bleibt jede Runde lösbar (die billigste Kombination 1 + 2 + 1 = 4 € passt auch bei Budget 0).
- **Ende** nach dem letzten passenden Tipp: Banner „Der Kuchen duftet!“ 1 s, dann genau ein `host.finish`. Keine Uhr, keine Pause.
- **Sterne**: 3 − Fehlgriffe, mindestens 0 (höchstens ein Fehlgriff je Schritt).
- **Lebenswerte** (Schritt 5): Beziehungen +5 ohne Fehlgriff, −5 bei 3 Fehlgriffen; Budget +5 bei ≥ 3 € Rest, −5 bei 0 € Rest; Gelassenheit nie; Änderungen 0 fehlen.
- **Karten**: nur aus Fehlgriffen mit `cardId`, in der Reihenfolge des ersten Fehlgriffs, jede höchstens einmal (Quark → `egg-substitutes`, Butterschmalz → `butter-substitutes`, Buttermilch → `milk-substitutes`).
- `host.publish` meldet bei Start, jedem wirksamen Tipp, dem Ende der Sperre und dem Ende. `tiles` ist außerhalb von `picking` leer; `ready` ist `false`, solange die Felder gesperrt sind.

## Sonntagsessen bei Mias Eltern (`dialogue/`)

| Datei | Inhalt |
| --- | --- |
| `dialogue/rules.ts` | Phaser-freier Zustandsautomat `intro` → `asking` (Uhr läuft) ⇄ `paused` → `reacting` (wartet auf „Weiter“) → … → `done`: `createConfig`, `createRound`, `start`, `answer`, `tick`, `next`, `pause`, `resume`, `toResult`, dazu `startMoodOf`, `thinkMsOf`, `starsOf`, `lifeValueChangesOf`, `answerRect`. Aus `src/content` und `src/core` nur `import type` (Test in `dialogueRules.test.ts`) |
| `dialogue/tableView.ts` | Stimmungszeile („Stimmung 45“ und Balken), Spruch-Karte mit Sprecher-Schild (Farbpunkt und Name) |
| `dialogue/index.ts` | `dialogueMinigame`: lädt den Dialog über `getDialogue(level.dialogueId)`; Einführung, Kopfleiste (Runde, Zeit, Pause), Zeitstreifen, drei Felder, Reaktionszeile, „Weiter“, Pause-Tafel, Banner, Hook-Meldung |

Regeln (Zahlen aus `rules.ts` und `jonas-04-sunday-lunch.json`):

- **Startstimmung** `40 + ⌊Beziehungen / 10⌋` (0 → 40, 50 → 45, 100 → 50); jede Änderung wird auf 0–100 begrenzt.
- **Bedenkzeit** je Runde `20 s + 1 s × ⌊Gelassenheit / 10⌋` (0 → 20 s, 50 → 25 s, 100 → 30 s), Uhr in simulierten Millisekunden, höchstens 100 ms je Bild. Sie läuft nur in `asking` und steht in Pause, Auto-Pause, Reaktion und Einführung.
- **Runden** in Datenreihenfolge (Mutter, Onkel, Vater, Tom, Tante), je drei Felder 640 × 150 untereinander (Lücken 20, ab 410 unter der Oberkante der Spielfläche); die Reihenfolge der Antworten je Runde kommt aus dem Startwert (`shuffle`). Offene Felder sehen bis auf den Text gleich aus.
- **Antwort**: Stimmung um `moodChange` (+20 / 0 / −15), Reaktion der Antwort, Felder gesperrt (gewählte Antwort mit grünem Rand, die anderen blass), „Weiter“ erscheint. Ein Doppeltipp zählt nicht.
- **Stille**: Läuft die Zeit ab, sinkt die Stimmung um 10, Reaktion „Stille am Tisch …“, keine Karte, weiter mit „Weiter“. Kein Game Over; es gibt immer 5 Runden.
- **Ende** nach „Weiter“ in Runde 5: Banner „Der Nachtisch kommt!“ 1 s, dann genau ein `host.finish`.
- **Sterne** aus der Endstimmung: ab 90 → 3, ab 65 → 2, ab 40 → 1, sonst 0 (nur ausweichend bei Beziehungen 50 → 45 → 1 Stern).
- **Lebenswerte** (Schritt 5): Beziehungen +5 bei 3 Sternen, −5 bei 0 Sternen; Gelassenheit +5 ohne Patzer, −5 ab 2 Patzern (Patzer = negative Antwort oder Stille); Budget nie; Änderungen 0 fehlen.
- **Karten**: nur aus gewählten negativen Antworten mit `cardId`, in der Reihenfolge des Auftretens, jede höchstens einmal (Onkel → `plant-protein`, Tante → `b12-supplement`).
- **Pause** nur in einer offenen Runde (Schaltfläche oder Auto-Pause); die Tafel verdeckt Spruch-Karte, Felder und Reaktion ganz, „Weiter geht’s“ setzt fort.
- **IDs**: Runde `round-<n>`, Antwort `answer-<n>` nach dem Platz in den Daten (ab 1), unabhängig von der gemischten Reihenfolge.
- `host.publish` meldet bei Start, jeder Antwort, Stille, „Weiter“, Pause und Ende, in einer offenen Runde zusätzlich alle 100 ms Spielzeit. `answers` ist nur in `asking` und `reacting` gefüllt.

## Regel: Minispiele verbuchen nie selbst

Der Rahmen (`src/ui/playFlow.ts`, `finishMinigame`) prüft das Ergebnis mit `validateMinigameResult` (Sterne, Lebenswerte, bekannte Karten) und verbucht es atomar, bevor irgendetwas angezeigt wird. Ein Minispiel kennt weder Spielstand noch Speicher noch Navigation. `tests/unit/minigames-guardrails.test.ts` prüft rekursiv alle Dateien unter `src/minigames/**` (auch Unterordner wie `reaction/`) auf verbotene Importe (Spielstand, Speicher, Navigation) und auf `Math.random`.

## Platzhalter

`createPlaceholderMinigame` zeigt vier Knöpfe (3 bis 0 ★) und liefert Beispielkarten (`PLACEHOLDER_CARD_IDS`). Er ist nur in der Vorschau (`?vorschau`) über „Rahmen ausprobieren“ erreichbar.

## Quiz-Station „Die erste Woche“ (`quiz/`)

| Datei | Inhalt |
| --- | --- |
| `quiz/rules.ts` | Phaser-freier Zustandsautomat `intro` → `asking` → `feedback` (wartet auf „Weiter“) → … → `over`: `createRound`, `start`, `chooseOption`, `chooseTruth`, `tapLeft`/`tapRight` (bzw. `pairItems`, `unpair`), `canCheck`, `check`, `next`, `toResult`, dazu Marker `choiceMark`, `leftMark`, `rightMark` und `starsOf`, `cardIdsOf`. Aus `src/content` und `src/core` nur `import type` (Test in `quizRules.test.ts`) |
| `quiz/quizView.ts` | Lage der Bereiche (`LAYOUT`), Fragekarte und Antwortfeld (offen, gewählt, richtig ✓, falsch ✗; nie Farbe allein) |
| `quiz/index.ts` | `quizMinigame`: lädt das Quiz über `getQuiz(level.quizId)`; Einführung, Kopfleiste („Frage n von 5“, Pause), Fragekarte, Felder je Format, Rückmeldungszeile, „Prüfen“/„Weiter“, Pause-Tafel, Banner, Hook-Meldung |

Regeln (Zahlen aus `rules.ts` und `jonas-05-first-week.json`):

- **Ablauf**: Einführung, dann die 5 Fragen in Datensatz-Reihenfolge, je eine pro Bild. Kein Zeitdruck, keine Uhr. Nach jeder Antwort Rückmeldung, Felder gesperrt, „Weiter“; nach Frage 5 Banner „Woche geschafft!“ 1 s, dann genau ein `host.finish`.
- **Multiple Choice** (Felder 640 × 100 untereinander, Lücken 16, ab 372 unter der Oberkante der Spielfläche): Tipp wertet sofort. Reihenfolge der Optionen aus dem Startwert (`shuffle`).
- **Richtig/Falsch** (zwei Felder 310 × 150 nebeneinander): „Richtig“ links, „Falsch“ rechts, Tipp wertet sofort.
- **Zuordnen** (zwei Spalten à 330 × 100): Tipp links wählt aus, Tipp rechts bildet das Paar (beide zeigen die Paarnummer „1 · …“), Tipp auf ein gepaartes Feld löst das Paar. „Prüfen“ erst mit allen Paaren; richtig nur, wenn alle stimmen. Die rechte Spalte ist per Startwert gemischt und steht nie schon vollständig richtig. Nach dem Prüfen rücken die richtigen Partner nebeneinander, jede Zeile mit ✓ oder ✗.
- **Rückmeldung**: „✓ Genau richtig!“ bzw. „✗ Knapp daneben! …“ mit der richtigen Lösung; bei Karten zum Thema `nutrition` zusätzlich der Hinweis auf ärztlichen Rat. Vor der Antwort sehen alle Felder gleich aus.
- **Doppeltipp** zählt nicht (Antworten wirken nur in `asking`). **Pause** nur bei offener Frage (auch automatisch), verdeckt Fragekarte, Felder und Rückmeldung; Paare bleiben erhalten.
- **Sterne**: 5 richtig → 3, 4 → 2, 3 → 1, sonst 0. **Lebenswerte**: nie (`lifeValueChanges` leer).
- **Karten**: `cardId` der falsch beantworteten Fragen in Fragenreihenfolge, ohne Wiederholung (Frage 1 → `whey-is-milk`, 2 → `vegan-label`, 3 → `carmine`, 4 → `egg-substitutes`, 5 → `b12-supplement`).
- `host.publish` meldet bei Start und jedem wirksamen Tipp. `fields` ist in Einführung, Pause und nach dem Ende leer; jedes Feld trägt Ziel-ID, Textschlüssel `key`, Lage, Marker `offen`/`gewählt`/`richtig`/`falsch` und (links) `pairedWith`. Die Lösung steht erst nach der Antwort im Hook.
