# V Quest – Konventionen für Claude Code

Produktvision: [docs/game-design.md](docs/game-design.md). Verbindliche Details: `openspec/specs/`.
Projektkontext für OpenSpec: `openspec/config.yaml`.

## Arbeitsweise

- **Spec-driven:** Jede Änderung beginnt als OpenSpec-Change (`/openspec-propose`). Gebaut wird erst, wenn Sascha (Product Owner) das Proposal freigegeben hat.
- **Ein Change pro Pull Request**, auf eigenem Branch `change/<change-name>`. Die CI muss grün sein. Gemergt wird nur durch Sascha.
- Nach dem Merge: Change archivieren (`/openspec-archive-change`), damit die Specs den aktuellen Stand zeigen.
- Kommunikation, Specs, Commit-Messages und Code-Kommentare auf Deutsch; Bezeichner im Code auf Englisch.
- Commit-Messages ohne gerade Anführungszeichen (`"`), stattdessen „…“ oder gar keine.

## Leitplanken zum Ton (gilt für alle Texte, Dialoge, Karten)

- Humorvoll und warmherzig. Witze entstehen aus Situationen, nie auf Kosten von Menschen oder Tieren.
- Weder Allesesser noch Veganer werden vorgeführt. Das Spiel bewertet keine Lebensentscheidung.
- In Dialog-Duellen gewinnen freundliche, souveräne Antworten, nicht rechthaberische.
- Kein Tierleid zeigen oder beschreiben (keine Schlachtung, keine Massentierhaltungsbilder). Probleme dürfen sachlich angesprochen werden. Tiere erscheinen ausschließlich positiv.
- Aktivismus nur freundlich (Info-Stand, Kostproben), keine Schockbilder.
- Neue Dialoge und Karten im PR-Beschreibungstext auflisten, damit Sascha sie gegenlesen kann.

## Quellenpflicht

- Jede Wissenskarte und jede Quizfrage mit Faktenaussage hat ein Feld `source` mit `url`, `title`, `accessed` (ISO-Datum). Ohne Quelle schlägt die CI fehl.
- Gesundheit/Nährstoffe: DGE, BfR oder Fachstudien. Klima/Umwelt-Zahlen: Umweltbundesamt oder begutachtete Studien. Produktwissen: Verbraucherzentrale, Lebensmittelrecht, V-Label. Praxistipps: ProVeg, The Vegan Society. Tiere: zoologische Fachquellen.
- Quellen tatsächlich aufrufen und prüfen, nie erfinden. Unsichere Aussagen weglassen.
- Nährstoff-Karten verweisen auf ärztlichen Rat; das Spiel ersetzt keine Ernährungsberatung.

## Code

- **Keine sichtbaren Texte im Code.** Alles über i18next aus `locales/de.json`. Auch Fallbacks und Fehlermeldungen für Spielende.
- TypeScript strict, kein `any` ohne Begründung.
- Inhalte (Level, Dialoge, Karten, Quiz, Figuren) sind JSON-Daten mit JSON-Schema. Ein neues Level ist ein neuer Datensatz, kein neuer Code.
- Minispiel-Module haben eine gemeinsame Schnittstelle: Eingabe Leveldaten + Lebenswerte, Ausgabe Ergebnis (Sterne, Lebenswert-Änderungen, Wissenskarten).
- Spielstand nur über `SaveRepository`, nie direkt `localStorage` in Spiellogik oder Szenen.
- Spiellogik in `core` bleibt frei von Phaser, damit Vitest sie ohne Browser testet.
- Mobile-first: große Touch-Ziele, Maus muss ebenfalls funktionieren.

## Assets

- Nur CC0 oder CC-BY (Basis Kenney, ergänzt durch itch.io, OpenGameArt).
- Jede Datei mit Quelle und Lizenz in `assets/CREDITS.md`.
- Assets klein halten (mobile Performance).
