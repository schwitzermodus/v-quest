## 1. Quellen, Karten und Leveldaten

- [x] 1.1 Quellen selbst öffnen (Inhalts-Agent): Belege dafür, dass Quark, Butterschmalz und Buttermilch Milchprodukte sind und dass Apfelmus, Leinsamen-Ei, Seidentofu, Rapsöl, Pflanzenmargarine, Kokosöl, Haferdrink, Sojadrink und Mandeldrink gängige pflanzliche Ersatz-Zutaten sind (Kandidaten: Verbraucherzentrale, ProVeg); Ergebnis zeilenweise in `docs/faktencheck.md`; prüfen: jede Zeile hat URL, Titel, Abrufdatum, unsichere Zutat gestrichen
- [x] 1.2 Karten `egg-substitutes`, `butter-substitutes`, `milk-substitutes` als JSON unter `src/content/data/cards/` (Thema `practice`, `source`) und Texte `cards.<id>.title/.text` (je ≤ 40 Wörter, freundlich, belehrungsfrei); prüfen: `npm run content:check`
- [x] 1.3 `level.schema.json` um `puzzle` erweitern (Grenzen und drittes `if/then` im `allOf` laut design.md, Entscheidung 2), Typen `PuzzleLevelData`, `PuzzleSlot`, `PuzzleOption` und `LevelData.puzzle` in `types.ts`; prüfen: Unit-Test in `tests/unit/content/` mit Fixtures für gültig, Block fehlt, Block im falschen Level
- [x] 1.4 `scripts/content/validateContent.ts`: eindeutige IDs, je Schritt ≥ 2 passende und ≥ 1 nicht passende Zutat, Karte nur an nicht passenden und existierend, Summe der billigsten passenden ≤ Grundgeld, Texte vorhanden; prüfen: je ein Fixture-Test je Szenario aus `content-validation`
- [x] 1.5 `jonas-03.json` mit Block `puzzle` (Grundgeld 4, drei Schritte, Zutaten und Preise laut Spec `game-content`) und Namen `puzzleSlots.<id>`, `puzzleOptions.<id>` in `locales/de.json`; prüfen: `tests/unit/content/gameContent.test.ts` belegt Regelwerte, Preise und Karten
- [x] 1.6 `src/content/README.md` um den Puzzle-Block ergänzen (Felder, Beispiel, Regeln, „Neues Puzzle-Level = neue Datei“); prüfen: README nennt alle Felder

## 2. Regeln des Backspiels ohne Phaser

- [x] 2.1 `src/minigames/puzzle/rules.ts`: `createConfig` (Geld aus Budget), `createRound` (Feldreihenfolge per `shuffle`), `start`; prüfen: `tests/unit/puzzleRules.test.ts` belegt „Budget bestimmt das Geld“, „Wirkung der Level davor“, „Gleicher/Verschiedene Startwerte“
- [x] 2.2 `pick` mit Passt, Fehlgriff, Zu teuer (Rest-Regel), Doppeltipp, Hinweis-Zustand, Ende; prüfen: Unit-Tests belegen „Apfelmus fürs Ei“, „Quark fürs Ei“, „Schritt bleibt“, „Teures Ei bei knappem Geld“, „Billigste Kombination“, „Grenzfall“
- [x] 2.3 `toResult` mit `starsOf`, `lifeValueChangesOf` (Änderung 0 fehlt, Gelassenheit nie) und Karten ohne Wiederholung; prüfen: Unit-Tests belegen alle Szenarien von „Sterne aus Fehlgriffen“, „Beziehungen und Budget im Ergebnis“, „Wissenskarten nach Fehlgriffen“; `rules.ts` ohne Laufzeit-Import aus `src/content`/`src/core` (Guardrail-Test)

## 3. Backspiel in Phaser

- [x] 3.1 `puzzle/recipeView.ts` (Rezeptkarte mit drei Plätzen) und `puzzle/index.ts` (Einführung, Kopfleiste, Frage, 2 × 2 Felder 320 × 150, Hinweiszeile, Wackeln, Banner „Der Kuchen duftet!“, genau ein `host.finish`, Hook `kind: 'puzzle'` in `host.ts`); alle Texte über `t()`; prüfen: `tests/unit/puzzleView.test.ts` mit `fakeScene` für Felder, Größen ≥ 100, Schrift ≥ 32, keine Überlappung, keine Hinweise auf die Lösung im offenen Feld
- [x] 3.2 Ohne Pause und ohne Uhr; Zurück in jeder Phase ohne Verbuchen; prüfen: Unit-Test „Abbruch nach Fehlgriff“ am Host-Fake, `minigames-guardrails.test.ts` grün

## 4. Registry, Pfad und Vorschau

- [x] 4.1 `registry.ts` trägt `puzzleMinigame` unter `puzzle` ein; `src/minigames/README.md` (Ordner `puzzle/`, Regeln mit allen Zahlen, Hook-Vereinigung); prüfen: `tests/unit/minigameRegistry.test.ts` für „Registrierte Mechaniken“
- [x] 4.2 Bestehende Tests umziehen (design.md, Entscheidung 10): „Kommt bald!“ und Overlay-Beispiele von Station 3 auf Station 4 mit `seedSave({ 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1 })` in `level-path.spec.ts`, `framework.spec.ts`, `preview.spec.ts`, `sizes.spec.ts`, `pathView.test.ts`, `preview.test.ts`; prüfen: die genannten Tests laufen grün und `rg "Station 3"` in Tests findet keinen „Kommt bald!“-Bezug mehr
- [x] 4.3 Vorschau: E2E in `preview.spec.ts` belegt Station 3 mit „Bereit?“ → „Spiel starten“ → Einführung des Backspiels; prüfen: `--e2e=tests/e2e/preview.spec.ts`

## 5. Läufe und Smartphone-Layout

- [x] 5.1 `tests/e2e/puzzle.spec.ts` (nur `mobil-hochkant`, `{ tag: '@smoke' }`): „Durchspielen nach Hook“, Fehlgriff mit Karte im Lexikon, „Zu teuer“ ohne Schrittwechsel, Abbruch mit Zurück; prüfen: `--e2e=tests/e2e/puzzle.spec.ts`
- [x] 5.2 Lexikon-Größentests mit 10 Karten (Seite 2 mit 4 Einträgen); prüfen: `sizes.spec.ts` und `lexicon.spec.ts`
- [x] 5.3 `sizes.spec.ts` (375 × 635, mit und ohne `?vorschau`): Einführung, jeder Schritt (offen, mit grauem Feld und Hinweis „Zu teuer“), Banner; prüfen: Layout-Prüfungen bestehen

## 6. Inhalt, Dokumentation und Abnahme

- [ ] 6.1 Faktencheck-Urteil des Inhalts-Agenten zu Zutaten, Karten und Hinweistexten (Ton: nie belehrend, kein Tierleid); prüfen: `docs/faktencheck.md` vollständig
- [x] 6.2 `src/ui/README.md` (Ziel-IDs `puzzle:*`, `play.minigame` als Vereinigung mit `kind: 'puzzle'`) aktualisieren; prüfen: README nennt alle neuen Ziel-IDs
- [ ] 6.3 PR-Beschreibung (Orchestrator): neue Texte, Karten, Zutaten mit Urteil des Inhalts-Agenten, Annahmen 1–8, Hinweis, dass „Kommt bald!“ jetzt Station 4 zeigt
- [ ] 6.4 Abschluss: `bash .claude/skills/vq/scripts/check.sh` grün, `--e2e=all` einmal; `npx -y @fission-ai/openspec@2.2.0 validate minigame-puzzle --strict` besteht
