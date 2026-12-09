## 1. Quellen, Karte, Dialog- und Leveldaten

- [x] 1.1 Quelle selbst öffnen (Inhalts-Agent): Beleg für die Aussage der Karte `plant-protein` (pflanzliche Eiweißquellen wie Hülsenfrüchte, Tofu, Getreide, Nüsse; Kandidaten DGE, Verbraucherzentrale, BZfE; Hinweis auf ärztlichen Rat bei Nährstoff-Fragen) und erneut für `b12-supplement`; Ergebnis in `docs/faktencheck.md`; prüfen: jede Zeile hat URL, Titel, Abrufdatum
- [x] 1.2 Karte `plant-protein` als JSON unter `src/content/data/cards/` (Thema `nutrition`, `source`) und Texte `cards.plant-protein.title/.text` (≤ 40 Wörter, freundlich, belehrungsfrei); prüfen: `npm run content:check`
- [x] 1.3 `level.schema.json` um `dialogueId` erweitern (Pflicht bei `dialogue`, verboten sonst, viertes `if/then` im `allOf`, design.md Entscheidung 1), Typen `DialogueData`, `DialogueRound`, `DialogueAnswer` und `LevelData.dialogueId` in `types.ts`, Loader `getDialogue(id)` in `src/content/index.ts`; prüfen: Unit-Tests in `tests/unit/content/` mit Fixtures für gültig, Verweis fehlt, Verweis im falschen Level
- [x] 1.4 `scripts/content/validateContent.ts`: Dialog existiert, Dateiname = ID, genau eine beste Antwort > 0, mindestens eine negative, Beträge ≤ 30, Karte nur an negativen und existierend, Reaktion je Antwort, Textlängen (90/60/80) und Längenabstand ≤ 30 %, Schlüssel in `de.json`; prüfen: je ein Fixture-Test je Szenario aus `content-validation`
- [x] 1.5 `src/content/data/dialogues/jonas-04-sunday-lunch.json` (5 Runden, Werte +20/0/−15), `jonas-04.json` mit `dialogueId`, Texte `dialogues.jonas-04-sunday-lunch.*` und Namen der Sprecher in `locales/de.json` (Entwurf des Produkt-Agenten, Ton und Länge prüft der Inhalts-Agent); prüfen: `tests/unit/content/gameContent.test.ts` belegt Aufbau, Sprecher und Karten
- [x] 1.6 `src/content/README.md` um Dialog-Datensatz und `dialogueId` ergänzen (Felder, Beispiel, Regeln, „Neues Dialog-Level = neue Dateien“); prüfen: README nennt alle Felder

## 2. Regeln des Dialog-Duells ohne Phaser

- [x] 2.1 `src/minigames/dialogue/rules.ts`: `createConfig` (Startstimmung, Bedenkzeit aus Lebenswerten), `createRound` (Antwort-Reihenfolge per `shuffle`), `start`; prüfen: `tests/unit/dialogueRules.test.ts` belegt „Startstimmung“, „Zeit nach Gelassenheit“, „Gleicher/Verschiedene Startwerte“
- [x] 2.2 `answer` (Stimmung mit Begrenzung, Doppeltipp, Reaktions-Phase), `tick` (Uhr nur in offener Phase, Stille −10), `next`, Pause; prüfen: Unit-Tests belegen „Antwort mit +20“, „Begrenzung“, „Doppeltipp“, „Uhr steht in der Reaktion“, „Zeit abgelaufen“, „Pause“
- [x] 2.3 `toResult` mit `starsOf`, `lifeValueChangesOf` (Änderung 0 fehlt, Budget nie), Patzer und Karten ohne Wiederholung; prüfen: Unit-Tests belegen alle Szenarien von „Sterne aus der Endstimmung“, „Beziehungen und Gelassenheit im Ergebnis“, „Wissenskarten nach negativen Antworten“; `rules.ts` ohne Laufzeit-Import aus `src/content`/`src/core` (Guardrail-Test)

## 3. Dialog-Duell in Phaser

- [x] 3.1 `dialogue/tableView.ts` (Sprecher-Schild, Spruch-Karte, Stimmungsbalken mit Zahl) und `dialogue/index.ts` (Einführung, Kopfleiste mit Restzeit, drei Felder 640 × 150, Reaktionszeile, „Weiter“, Pause über `showPausePanel`, Banner, genau ein `host.finish`, Hook `kind: 'dialogue'` in `host.ts`); alle Texte über `t()`; prüfen: `tests/unit/dialogueView.test.ts` mit `fakeScene` für Größen ≥ 100, Schrift ≥ 32, keine Überlappung, keine Hinweise auf die beste Antwort im offenen Feld
- [x] 3.2 Zurück in jeder Phase ohne Verbuchen, Pause blendet Felder aus; prüfen: Unit-Test „Abbruch nach negativer Antwort“ am Host-Fake, `minigames-guardrails.test.ts` grün

## 4. Registry, Pfad und Vorschau

- [x] 4.1 `registry.ts` trägt `dialogueMinigame` unter `dialogue` ein; `src/minigames/README.md` (Ordner `dialogue/`, Regeln mit allen Zahlen, Hook-Vereinigung); prüfen: `tests/unit/minigameRegistry.test.ts` für „Registrierte Mechaniken“, `tests/unit/placeholder.test.ts` (kein `getMinigame('dialogue')` mehr `undefined`)
- [x] 4.2 Bestehende Tests umziehen (design.md, Entscheidung 8): „Kommt bald!“, Overlay-Beispiele und Verlauf von Station 4 auf Station 5 mit `seedSave({ 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1, 'jonas-04': 1 })` in `level-path.spec.ts`, `framework.spec.ts`, `preview.spec.ts`, `sizes.spec.ts`, `pathView.test.ts`, `preview.test.ts`; prüfen: die genannten Tests laufen grün und `rg "Station 4"` in Tests findet keinen „Kommt bald!“-Bezug mehr
- [x] 4.3 Vorschau: E2E in `preview.spec.ts` belegt Station 4 mit „Bereit?“ → „Spiel starten“ → Einführung des Dialog-Duells; prüfen: `--e2e=tests/e2e/preview.spec.ts`

## 5. Läufe und Smartphone-Layout

- [x] 5.1 `tests/e2e/dialogue.spec.ts` (nur `mobil-hochkant`, `{ tag: '@smoke' }`): „Durchspielen nach Hook“, negative Antwort mit Karte im Lexikon, abgelaufene Zeit (Zeitraffer über Hook/Seed-Hilfe wie in `reaction`), Abbruch mit Zurück; prüfen: `--e2e=tests/e2e/dialogue.spec.ts`
- [x] 5.2 Lexikon-Größentests mit 11 Karten; prüfen: `sizes.spec.ts` und `lexicon.spec.ts`
- [x] 5.3 `sizes.spec.ts` (375 × 635, mit und ohne `?vorschau`): Einführung, Runde offen, mit Reaktion, mit Stille, Pause, Banner; prüfen: Layout-Prüfungen bestehen

## 6. Inhalt, Dokumentation und Abnahme

- [x] 6.1 Faktencheck- und Ton-Urteil des Inhalts-Agenten zu Dialog-Texten, Reaktionen und Karte `plant-protein` (nie belehrend, niemand vorgeführt, kein Tierleid, Tom als Gast); prüfen: `docs/faktencheck.md` vollständig
- [x] 6.2 `src/ui/README.md` (Ziel-IDs `dialogue:*`, `play.minigame` als Vereinigung mit `kind: 'dialogue'`) aktualisieren; prüfen: README nennt alle neuen Ziel-IDs
- [x] 6.3 PR-Beschreibung (Orchestrator): neue Texte, Karte, Dialog mit Urteil des Inhalts-Agenten, Annahmen 1–9, Hinweis, dass „Kommt bald!“ jetzt Station 5 zeigt
- [x] 6.4 Abschluss: `bash .claude/skills/vq/scripts/check.sh` grün, `--e2e=all` einmal; `npx -y @fission-ai/openspec@2.2.0 validate minigame-dialogue --strict` besteht
