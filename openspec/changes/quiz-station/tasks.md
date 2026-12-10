## 1. Quellen, Quiz-Daten und Verweis

- [x] 1.1 Quellen selbst öffnen (Inhalts-Agent): Aussagen der fünf Quizfragen samt allen Optionen und Zuordnen-Paaren gegen die Quelle der jeweiligen Karte prüfen, wo nötig bessere Quelle wählen; Ergebnis in `docs/faktencheck.md`; prüfen: jede Zeile hat URL, Titel, Abrufdatum
- [x] 1.2 Schema und Typen: `level.schema.json` um `quizId` (Pflicht bei `quiz`, verboten sonst, `allOf`-Eintrag), `QuizData`/`QuizQuestion` (Union nach `format`) und `LevelData.quizId` in `types.ts`, Loader `getQuiz(id)` in `src/content/index.ts`; prüfen: Unit-Tests in `tests/unit/content/` mit Fixtures für gültig, Verweis fehlt, Verweis im falschen Level
- [x] 1.3 `scripts/content/validateContent.ts`: Quiz existiert, Dateiname = ID, `cardId` an jeder Frage, eindeutige Paar-Bezeichnungen, Textlängen (Prompt 140, Option 50), Schlüssel in `de.json`; prüfen: je ein Fixture-Test je Szenario aus `content-validation`
- [x] 1.4 `src/content/data/quizzes/jonas-05-first-week.json` (Fragen nach Annahme 6), `jonas-05.json` mit `quizId`, Texte `quiz.*` und `quizzes.jonas-05-first-week.*` in `locales/de.json` (Entwurf des Produkt-Agenten, Ton und Wortlaut prüft der Inhalts-Agent); prüfen: `tests/unit/content/gameContent.test.ts` belegt fünf Fragen, drei Formate, Karten aus Level 1 bis 4, Quelle je Frage; `npm run content:check`
- [x] 1.5 `src/content/README.md` um Quiz-Datensatz und `quizId` ergänzen (Felder, Beispiel, „Neues Quiz = neue Dateien“); prüfen: README nennt alle Felder

## 2. Regeln der Quiz-Station ohne Phaser

- [x] 2.1 `src/minigames/quiz/rules.ts`: `createRound` (Mischen per `shuffle`), `start`, `chooseOption`, `chooseTruth`, `pairItems`/`unpair`, `check`, `next`, Doppeltipp-Schutz; prüfen: `tests/unit/quizRules.test.ts` belegt „Multiple Choice“, „Richtig/Falsch“, „Zuordnen vollständig richtig“, „mit einem falschen Paar“, „Paar lösen“, „Prüfen zu früh“, „Doppeltipp“, „Mischen nach Startwert“
- [x] 2.2 `toResult`: Sterne 3/4/5 richtig = 1/2/3, sonst 0, `lifeValueChanges` leer, Karten falscher Fragen ohne Wiederholung; prüfen: Unit-Tests belegen alle Szenarien von „Sterne aus richtigen Antworten“ und „Wissenskarten nach falschen Antworten“; Guardrail: `rules.ts` ohne Laufzeit-Import aus `src/content`/`src/core`

## 3. Quiz-Station in Phaser

- [x] 3.1 `quiz/quizView.ts` und `quiz/index.ts`: Einführung, Kopfleiste „Frage n von 5“ mit Pause (`showPausePanel`), Fragekarte, Felder für alle drei Formate (Zuordnen mit Zwei-Schritt-Tippen), Rückmeldungszeile mit Symbol, „Weiter“, Banner, genau ein `host.finish`, Hook `kind: 'quiz'` in `host.ts`; alle Texte über `t()`; prüfen: `tests/unit/quizView.test.ts` mit `fakeScene` für Größen ≥ 100, Schrift ≥ 32, keine Überlappung, kein Hinweis auf die richtige Antwort bei offener Frage
- [x] 3.2 Zurück in jeder Phase ohne Verbuchen, Pause verdeckt Frage und behält Paare; prüfen: Unit-Test „Abbruch nach drei Fragen“ am Host-Fake, `minigames-guardrails.test.ts` grün

## 4. Registry, Pfad und Vorschau

- [x] 4.1 `registry.ts` trägt `quizMinigame` unter `quiz` ein; `src/minigames/README.md` (Ordner `quiz/`, Regeln mit Zahlen, Hook-Vereinigung); prüfen: `tests/unit/minigameRegistry.test.ts` für „Registrierte Mechaniken“, `tests/unit/placeholder.test.ts` angepasst
- [x] 4.2 Bestehende Tests umziehen (design.md, Entscheidung 7): Overlay-Szenarien von Station 5 nach Vorschau („Bereit?“) bzw. Unit-Test mit leerer Registry, in `level-path.spec.ts`, `framework.spec.ts`, `preview.spec.ts`, `sizes.spec.ts`, `pathView.test.ts`, `preview.test.ts`; prüfen: genannte Tests grün, kein Test erwartet „Kommt bald!“ für ein echtes Level
- [x] 4.3 Vorschau: E2E in `preview.spec.ts` belegt Station 5 mit „Bereit?“ → „Spiel starten“ → Einführung des Quiz; prüfen: `--e2e=tests/e2e/preview.spec.ts`

## 5. Läufe und Smartphone-Layout

- [x] 5.1 `tests/e2e/quiz.spec.ts` (nur `mobil-hochkant`, `{ tag: '@smoke' }`): fehlerfrei mit 3 Sternen (richtige Schlüssel aus dem importierten Quiz-JSON, Felder über `key` im Hook, design.md Entscheidung 6), drei richtig mit 1 Stern, zwei falsche mit Karten im Lexikon und „Nochmal“ bei 0 Sternen, Abbruch mit Zurück; prüfen: `--e2e=tests/e2e/quiz.spec.ts`
- [x] 5.2 `sizes.spec.ts` (375 × 635, mit und ohne `?vorschau`): Einführung, je ein Format offen und mit Rückmeldung, Zuordnen vollständig, Pause, Banner; prüfen: Layout-Prüfungen bestehen

## 6. Faktencheck-Meilenstein, Dokumentation und Abnahme

- [x] 6.1 Faktencheck-Sammelliste (Inhalts-Agent): Abschnitt „Sammelliste MVP“ in `docs/faktencheck.md` mit allen 11 Karten und 5 Quizfragen (Aussage, Quelle, Abrufdatum, Urteil, Ton-Urteil); unsichere Aussagen entfernen; prüfen: Zeilenzahl = 16, jede mit URL
- [x] 6.2 `src/ui/README.md` (Ziel-IDs `quiz:*`, `play.minigame` mit `kind: 'quiz'`) aktualisieren; prüfen: README nennt alle neuen Ziel-IDs
- [ ] 6.3 PR-Beschreibung (Orchestrator): neue Texte, Quizfragen mit Urteil des Inhalts-Agenten, Annahmen 1–7, Hinweis „Kommt bald!“ erscheint nicht mehr, Sammelliste für den PO (Meilenstein)
- [ ] 6.4 Abschluss: `bash .claude/skills/vq/scripts/check.sh` grün, `--e2e=all` einmal; `npx -y @fission-ai/openspec@2.2.0 validate quiz-station --strict` besteht
