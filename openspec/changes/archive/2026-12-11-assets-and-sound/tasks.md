## 1. Audio-Kern

- [x] 1.1 `src/audio/audioService.ts` mit `AudioBackend`-Interface, Stummschaltung, Loop-Wechsel (gleicher Bereich = kein Neustart), Persistenz unter `vquest.audio` mit Rückfall bei Speicherfehlern; Unit-Tests in `tests/unit/audio.test.ts` für alle Szenarien aus `game-audio` (Fake-Backend)
- [x] 1.2 Phaser-Backend, `unlock()` beim ersten `pointerdown`, Ladefehler abfangen; Prüfung: Unit-Test mit Fake-Loader, der `loaderror` meldet, ohne Ausnahme

## 2. Assets und Credits

- [x] 2.1 Kenney-Charakter-Pack, drei bis vier Effekte (hit, miss, star, tap) und drei Loops (Einkaufen, Kochen, Soziales) auswählen (CC0 bevorzugt), unter `public/assets/` ablegen, Gesamtgröße höchstens 1,5 MB. Lizenz je Datei vor Aufnahme prüfen: Kenney-Pakete sind CC0, bei OpenGameArt und itch.io gilt die Lizenz der einzelnen Datei
- [x] 2.2 `assets/CREDITS.md` als Tabelle (Datei, Quelle-URL, Urheber, Lizenz) für jede Datei; Prüfung in der Inhaltsprüfung (fehlender Eintrag, Lizenz nicht CC0/CC-BY, Größenbudget); Unit-Tests für alle drei Fehlerfälle mit Fixtures in einem temporären Verzeichnis, unabhängig von den echten Dateien. Fremde Rohdateien unter `assets/` ebenfalls eintragen
- [x] 2.3 Falls CC-BY-Asset im Einsatz: Namensnennung als Schlüssel in `locales/de.json` auf dem Startbildschirm

## 3. Figuren mit Farbe

- [x] 3.1 Helfer `drawCharacter` mit Tint aus `character.color` und Formen-Rückfall; Unit-Test für Rückfall bei fehlender Textur
- [x] 3.2 In Start-, Pfad- und Dialog-Szene einsetzen; Prüfung: E2E `tests/e2e/assets.spec.ts` (mobil-hochkant und desktop) – keine Konsolenfehler, alle fünf Karten sichtbar, Layout-Prüfung des Hooks grün

## 4. Ton einbinden

- [x] 4.1 Ton-Schalter (Schlüssel `audio.on`, `audio.off` in `de.json`), auf allen Szenen an fester Position, mindestens 100 × 100; Prüfung: E2E auch im Fenster 375 × 635 – Schalter neben dem Zurück-Knopf sichtbar, Zustand nach Neuladen erhalten, keine Überlappung auf Start, Pfad, Minispiel, Quiz, Ergebnis, Lexikon
- [x] 4.2 Effekte an die gemeinsame Rückmeldung von `sceneUi` (alle vier Minispiele und Quiz), Ergebnis-Screen und den Tipp-Helfer (`tap`, außer Ton-Schalter) hängen, Loop je Lebensbereich beim Betreten und Verlassen eines Levels; Test-Hook meldet Ton-Zustand und ausgelöste Effekte; Prüfung: E2E zählt hit/miss in Level 1 und je ein Feedback im Dialog-Level und in der Quiz-Station, tap je Tipp und Sterne im Ergebnis, kein Loop in der Quiz-Station

## 5. Feinschliff und Playtest

- [x] 5.1 Alle Szenen einmal gegen Mindestgrößen (100 px Tippfläche, 32 px Schrift) und Rückfall bei Asset-Fehlern prüfen, Funde beheben; Prüfung: bestehende E2E-Layout-Tests laufen grün
- [x] 5.2 `docs/playtest.md` mit Ablauf, Fragen (Verständlichkeit, Ton, Figuren unterscheidbar, Stimmung) und Ergebnistabelle für drei Spieler aus verschiedenen Stufen; Prüfung: Datei vorhanden, in `docs/` verlinkt
- [x] 5.3 `bash .claude/skills/vq/scripts/check.sh` und einmal `--e2e=all`, GDD-Checkliste „Fertig, wenn“ abhaken, soweit erfüllt
