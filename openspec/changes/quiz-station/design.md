## Context

Vier Minispiele hängen an der gemeinsamen Schnittstelle (`MinigameModule`, `host.finish`), der Rahmen verbucht. Das Dialog-Duell (`src/minigames/dialogue/`) ist die Vorlage: Regeln in `rules.ts` ohne Phaser, Ansicht in einer Datei, Daten per ID am Level. `quiz.schema.json`, der Ordner `quizzes` in der Inhaltsprüfung und `checkQuizOptions` existieren bereits; es fehlen Datensatz, Verweis am Level, Loader und Minispiel.

## Goals / Non-Goals

**Goals:** Quiz als Daten-Level (neues Quiz = neue Dateien), Regeln testbar ohne Phaser, Wiederverwendung von Rundenleiste, Pause, Banner, Tipp-Bausteine.
**Non-Goals:** Zeitdruck, Lebenswerte, Fragen-Pools, Bilder.

## Decisions

1. **`quizId` am Level** wie `dialogueId`: Pflicht bei Mechanik `quiz`, sonst verboten (fünftes `if/then` im `allOf` des Level-Schemas). Alternative „Quiz-ID = Level-ID“ verworfen: weniger sichtbar, bricht bei Wiederverwendung.
2. **Datei `quizzes/jonas-05-first-week.json`**, Typen `QuizData`/`QuizQuestion` als Union nach `format`, Loader `getQuiz(id)`. Das Schema erlaubt `cardId` optional; für Quiz-Stationen verlangt die Prüfung `cardId` an jeder Frage (sonst gäbe ein Fehler keine Karte).
3. **Regeln** (`rules.ts`, rein, ohne Laufzeit-Import aus `content`/`core`): Zustand `{ phase: intro | asking | feedback | over, index, picks, marks }`. Funktionen `createRound(quiz, seed)` (Mischen der Optionen bzw. rechten Spalte per `shuffle`), `start`, `chooseOption(index)` (MC), `chooseTruth(bool)` (R/F), `pairItems(left, right)`, `unpair` und `check` (Zuordnen), `next`, `toResult`. Zuordnen: Antippen links dann rechts bildet ein Paar, erneutes Antippen löst es; „Prüfen“ erst aktiv, wenn alle Paare gesetzt sind. MC und R/F werten beim Antippen sofort.
4. **Wertung**: `correctCount` 0–5; Sterne `correctCount >= 5 ? 3 : >= 4 ? 2 : >= 3 ? 1 : 0`; `lifeValueChanges` leer; `cardIds` = `cardId` der falschen Fragen in Reihenfolge, ohne Doppelte.
5. **Darstellung** auf der 720-px-Spielfläche: Kopfleiste „Frage n von 5“ und Pause (wie Dialog), Fragekarte, Antwortfelder ≥ 100 px hoch, Schrift ≥ 32. Rückmeldung als Zeile unter den Antworten, grün/rot nur mit zusätzlichem Symbol und Text (nie Farbe allein), „Weiter“ nach jeder Frage; nach Frage 5 Abschluss-Banner, dann genau ein `host.finish`. Keine Hinweise auf die richtige Antwort vor dem Antworten.
6. **Test-Hook** `play.minigame` mit `kind: 'quiz'`: Phase, Frage-Nr., Format, Ziel-IDs (`quiz:option:<i>`, `quiz:true`, `quiz:false`, `quiz:left:<i>`, `quiz:right:<i>`, `quiz:check`, `quiz:next`), Markierungen und Zähler. Jedes Feld im Hook trägt seinen Textschlüssel (`key`), aber keine Lösung. Der E2E importiert den Quiz-Datensatz `jonas-05-first-week.json`, bestimmt daraus die richtigen Schlüssel (Zuordnen: die Paare) und tippt das Feld mit passendem `key` im Hook; nie feste Positionen. Falsche Antworten wählt er als beliebiges Feld ohne richtigen Schlüssel.
7. **„Kommt bald!“-Tests**: Kein echtes Level zeigt das Overlay mehr. Overlay-Tests im E2E wechseln auf die Vorschau („Bereit?“ + „Alles klar“) bzw. testen die Overlay-Ansicht in Unit-Tests mit Fixture-Level; Spec `level-path-view` bleibt für Stationen ohne Minispiel gültig.
8. **Faktencheck-Meilenstein**: Abschnitt „Sammelliste MVP“ in `docs/faktencheck.md` (Tabelle: Aussage, Karte/Frage, Quelle, Abrufdatum, Urteil), erzeugt vom Inhalts-Agenten nach erneutem Öffnen aller Quellen.

## Risks / Trade-offs

- Distraktoren dürfen keine falschen Behauptungen als Fakten aussprechen, die jemand mitnimmt: sie stehen nur als Antwortoption, die Rückmeldung nennt immer die richtige Aussage. Inhalts-Agent prüft jede Option.
- Gesundheitsfrage (B12): ärztlicher Hinweis in der Rückmeldung; Frage fragt nach der DGE-Position, nicht nach Rat.
- Zuordnen am Smartphone: Zwei-Schritt-Tippen statt Ziehen (Zuverlässigkeit, große Ziele); bei vier Paaren passt das in 635 px Höhe, geprüft im Größentest.
