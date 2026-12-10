## Why

Station 5 „Die erste Woche“ zeigt noch „Kommt bald!“. Mit der Quiz-Station ist der Vertical Slice von Jonas durchspielbar: fünf Fragen aus den Wissenskarten der Level 1–4 bündeln, was in der ersten Woche hängen geblieben ist, und vergeben 1–3 Sterne. Roadmap-Issue #13, zugleich Meilenstein „MVP-Inhalte komplett“ mit Faktencheck-Sammelliste für den PO.

## What Changes

- Neues Minispiel `quiz` („Die erste Woche“): 5 Fragen nacheinander in den Formaten Multiple Choice, Richtig/Falsch und Zuordnen, ohne Zeitdruck, nach jeder Frage kurze freundliche Rückmeldung. 3 / 4 / 5 richtig = 1 / 2 / 3 Sterne, weniger als 3 = 0 Sterne. Keine Lebenswerte.
- Falsch beantwortete Fragen lösen ihre Wissenskarte aus (über den bestehenden Rahmen: Karte, Lexikon, Ergebnis-Screen).
- Level `jonas-05` bekommt ein Feld `quizId` und einen Quiz-Datensatz `src/content/data/quizzes/jonas-05-first-week.json`; Schema (`level`), Typen, Loader `getQuiz` und Inhaltsprüfung werden erweitert. `quiz.schema.json` bleibt unverändert.
- Registry trägt das Quiz unter `quiz` ein. „Kommt bald!“ erscheint damit auf keiner Station von Jonas mehr (nur noch für Mechaniken ohne Minispiel und in Tests über Fixtures).
- Faktencheck-Sammelliste: `docs/faktencheck.md` bekommt einen Abschnitt mit allen Aussagen der 11 Wissenskarten und 5 Quizfragen samt Quelle und Urteil; der Orchestrator reicht ihn im PR an den PO.

## Capabilities

### New Capabilities
- `minigame-quiz`: Ablauf, Formate, Wertung, Sterne, Karten, Darstellung und Test-Hook der Quiz-Station.

### Modified Capabilities
- `content-validation`: Quiz-Verweis am Level, stimmige Quiz-Fragen.
- `game-content`: Daten von `jonas-05` und seinem Quiz.
- `minigame-interface`: Registry nennt Quiz als registriert, es gibt keine Mechanik ohne Minispiel mehr unter den bekannten.
- `level-path-view`: Antippen von Station 5 startet das Quiz; Verlaufs-Szenario zum Overlay nutzt die Vorschau.
- `preview-mode`: Szenario „Ohne Vorschau“ für Station 5.

## Impact

- `src/minigames/quiz/` (neu: `rules.ts`, `quizView.ts`, `index.ts`), `registry.ts`, `host.ts` (Hook-Typ `quiz`), `shared/` wiederverwendet.
- `src/content/` (Schema `level`, Typ `QuizData`, Loader `getQuiz`, `jonas-05.json`, `quizzes/jonas-05-first-week.json`, README), `scripts/content/validateContent.ts`, `locales/de.json`.
- Tests: Unit (Regeln, Ansicht, Registry, Inhalt), E2E `quiz.spec.ts`, Anpassung von `level-path`, `framework`, `preview`, `sizes`, `docs/faktencheck.md`.

## Annahmen

1. Aufbau: eine Frage je Bild, feste Reihenfolge der Fragen aus dem Datensatz (Level 1 bis 4 aufsteigend); Optionen bei Multiple Choice und rechte Spalte beim Zuordnen per Startwert gemischt (`shuffle`), Richtig/Falsch immer „Richtig“ links, „Falsch“ rechts.
2. Kein Zeitdruck (GDD: Quiz ist Wissensabschluss, Gelassenheit nicht betroffen); keine Lebenswerte, wie im GDD-Level 5 („Lebenswerte –“).
3. Wertung: Zuordnen zählt nur als richtig, wenn alle Paare stimmen. Nach der Antwort ist sie gesperrt, die Rückmeldung nennt bei „falsch“ die richtige Lösung („Knapp daneben: …“), nie Spott. Kein Zurückspringen.
4. 0–2 richtig = 0 Sterne (Pfad bleibt gesperrt, Quiz ist letzte Station, „Nochmal“ geht immer). Das passt zur Aufstiegs-Regel „letzte Quiz-Station bestanden“.
5. Karten nur zu falschen Fragen, ohne Wiederholung, in Fragenreihenfolge; ohne Fehler keine Karte. Jede Frage trägt `cardId` ihrer Karte.
6. Die fünf Fragen (Entwurf des Produkt-Agenten; Wortlaut, Antworten und Quellen prüft der Inhalts-Agent): (1) MC Whey, Karte `whey-is-milk`; (2) Richtig/Falsch „Auf allem Veganen steht ‚vegan‘ drauf“ (falsch), `vegan-label`; (3) Zuordnen Gelatine → Bindegewebe von Tieren, Karmin → Schildläuse, Bienenwachs → Bienenwaben, Karte `carmine`, Level 2; (4) Zuordnen Ei → Apfelmus, Butter → Rapsöl, Milch → Haferdrink, Karte `egg-substitutes`, Level 3; (5) MC Vitamin B12 laut DGE, `b12-supplement`, mit Hinweis auf ärztlichen Rat. Formate: 2 MC, 1 Richtig/Falsch, 2 Zuordnen decken je Level 1–4 ab. `source` je Frage = Quelle der zugehörigen Karte, sofern sie die Aussage trägt, sonst vom Inhalts-Agenten ersetzt.
7. Meilenstein-Faktencheck: Der Inhalts-Agent prüft alle Aussagen erneut (Quellen öffnen) und führt die Sammelliste; unsichere Aussagen entfallen, auch aus bereits gemergten Karten, und werden im PR genannt.

## Nicht im Scope

- Weitere Quiz-Stationen, Quiz für andere Figuren, Fragen-Pools oder Zufallsauswahl aus allen Karten.
- Bilder in Fragen, Ton, Zeitlimit, Joker, Rangliste.
- Aufstieg zur nächsten Stufe und Änderungen am Spielkern oder Spielstand.
- Testspieler-Feedback (eigener Meilenstein).
