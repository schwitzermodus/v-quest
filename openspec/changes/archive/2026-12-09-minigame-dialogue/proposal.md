## Why

Station 4 „Sonntagsessen bei Mias Eltern“ zeigt noch „Kommt bald!“. Mit dem Dialog-Duell ist die vierte und letzte Mechanik des MVP spielbar: Jonas sitzt am Familientisch, Fragen und Sprüche kommen, und ein Stimmungsbalken zeigt, wie freundlich und souverän die Antworten ankommen. Tom ist als Gast dabei. Issue #12.

## What Changes

- Neue Mechanik `dialogue` als Minispiel „Sonntagsessen bei Mias Eltern“: 5 Runden, je ein Spruch und drei Antworten (freundlich-souverän, ausweichend, belehrend), Stimmungsbalken 0–100, Bedenkzeit pro Runde, Sterne aus der Endstimmung, Lebenswerte Beziehungen und Gelassenheit, Wissenskarten nach der schlechtesten Antwort.
- Level `jonas-04` bekommt ein Feld `dialogueId` und einen Dialog-Datensatz (`src/content/data/dialogues/`); Schema, Typen, Loader und Inhaltsprüfung werden erweitert. Das bestehende `dialogue.schema.json` bleibt unverändert.
- Eine neue Wissenskarte mit Quelle (`plant-protein`); die vorhandene Karte `b12-supplement` wird wiederverwendet.
- Registry trägt das Minispiel ein; „Kommt bald!“ wandert in Tests und Specs von Station 4 auf Station 5 (Quiz).

## Capabilities

### New Capabilities
- `minigame-dialogue`: Ablauf, Stimmung, Bedenkzeit, Sterne, Lebenswerte, Karten, Darstellung und Test-Hook des Dialog-Duells.

### Modified Capabilities
- `content-validation`: Dialog-Verweis am Level und stimmige Dialoge.
- `game-content`: Daten von `jonas-04` und seinem Dialog.
- `minigame-interface`: Registry nennt Dialog-Duell als registriert.
- `level-path-view`: „Kommt bald!“-Beispiel und Vorwärts-Szenario beziehen sich auf Station 5.
- `preview-mode`: Szenario „Ohne Vorschau“ bezieht sich auf Station 5.

## Impact

- `src/minigames/dialogue/` (neu: `rules.ts`, `tableView.ts`, `index.ts`), `registry.ts`, `host.ts` (Hook-Typ `dialogue`), `shared/` wiederverwendet.
- `src/content/` (Schema `level`, Typen `DialogueData`, Loader, `jonas-04.json`, `dialogues/jonas-04-sunday-lunch.json`, eine Karte, README), `scripts/content/validateContent.ts`, `locales/de.json`.
- Tests: Unit (Regeln, Ansicht, Registry, Inhalt), E2E `dialogue.spec.ts`, Anpassung von `level-path`, `framework`, `preview`, `sizes`, Lexikon (11 statt 10 Karten), `docs/faktencheck.md`.

## Annahmen

1. Das GDD sagt nur „aus drei Antworten die passende wählen, Stimmungsbalken“. Entscheidung: 5 Runden (Mutter, Onkel, Vater, Tom, Tante), je Runde genau eine freundlich-souveräne Antwort (+20), eine ausweichende (0), eine belehrende oder patzige (−15). Das trägt 3–5 Minuten.
2. Startstimmung 40 + ⌊Beziehungen / 10⌋ (Beziehungen 50 = 45), damit „Stimmung in Dialog-Duellen“ laut GDD von Beziehungen abhängt. Der Balken wird bei 0 und 100 begrenzt.
3. Sterne aus der Endstimmung: ab 90 = 3, ab 65 = 2, ab 40 = 1, sonst 0. Lauter ausweichende Antworten ergeben bei Beziehungen 50 gerade 1 Stern; ein Patzer ohne Ausgleich kostet ihn. Feintuning später per Daten und Konstanten.
4. Bedenkzeit je Runde 20 s + 1 s je volle 10 Punkte Gelassenheit (Gelassenheit 50 = 25 s), laut GDD „Bedenkzeit … in Dialogleveln“. Läuft sie ab, zählt das als Stille: Stimmung −10, ein Patzer, kein Game Over, nächste Runde. Die Uhr steht in Pause und Auto-Pause.
5. Lebenswerte in 5er-Schritten: Beziehungen +5 bei 3 Sternen, −5 bei 0 Sternen; Gelassenheit +5 ohne Patzer (Patzer = negative Antwort oder abgelaufene Zeit), −5 ab 2 Patzern. Budget ändert sich nie.
6. Die Familie ist freundlich-neugierig, niemand wird vorgeführt; auch die „schlechteste“ Antwort ist nur belehrend oder ausweichend, nie bösartig. Nach jeder Antwort steht eine kurze, warme Reaktion der Runde. Tom ist Verbündeter: Er fragt neugierig, probiert mit.
7. Karten hängen nur an negativen Antworten in Runden mit Wissensbezug (Protein, Vitamin B12). Quelle für `plant-protein` öffnet der Inhalts-Agent selbst (Kandidaten: DGE, Verbraucherzentrale, BZfE); `b12-supplement` ist bereits geprüft. Gesundheitsaussagen mit Hinweis auf ärztlichen Rat.
8. Keine Sprecher-Bilder und keine neuen Assets: Sprecher sind Namens-Schilder mit Farbpunkt, wie die Rezeptkarte im Puzzle nur gezeichnet.
9. Nach „Weiter“ statt automatisch zur nächsten Runde: Lesen der Reaktion braucht keine Eile, die Uhr läuft nur beim Antworten.

## Nicht im Scope

- Verzweigte Dialoge, Dialogbäume, Stimmungs-Gesichter, Figurenbilder, Sprachausgabe, Ton.
- Weitere Dialog-Level (kommen als Daten in Phase 2).
- Quiz-Station (Station 5).
- Änderungen am Spielkern oder Spielstand (nur Rahmen-Verbuchung wie bisher).
