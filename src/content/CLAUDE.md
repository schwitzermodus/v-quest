# Regeln für Inhalte (gilt auch für `locales/de.json`)

Aufbau, Felder und Beispiele: `README.md` in diesem Ordner. Prüfen: `npm run content:check`.

## Ton-Leitplanken (alle Texte, Dialoge, Karten)

- Humorvoll und warmherzig. Witze entstehen aus Situationen, nie auf Kosten von Menschen oder Tieren.
- Weder Allesesser noch Veganer werden vorgeführt. Das Spiel bewertet keine Lebensentscheidung.
- In Dialog-Duellen gewinnen freundliche, souveräne Antworten, nicht rechthaberische.
- Kein Tierleid zeigen oder beschreiben (keine Schlachtung, keine Massentierhaltungsbilder). Probleme dürfen sachlich angesprochen werden. Tiere erscheinen ausschließlich positiv.
- Aktivismus nur freundlich (Info-Stand, Kostproben), keine Schockbilder.
- Natürliches Deutsch, verständlich ab 16, typografische Anführungszeichen („…“), inklusiv formuliert.
- Neue Dialoge und Karten im PR-Text auflisten; der Inhalts-Agent prüft sie, der PO sieht sie bei der Abnahme.

## Quellenpflicht

- Jede Wissenskarte und jede Quizfrage mit Faktenaussage hat `source` mit `url`, `title`, `accessed` (ISO-Datum). Ohne Quelle schlägt die CI fehl.
- Gesundheit/Nährstoffe: DGE, BfR oder Fachstudien. Klima/Umwelt-Zahlen: Umweltbundesamt oder begutachtete Studien. Produktwissen: Verbraucherzentrale, Lebensmittelrecht, V-Label. Praxistipps: ProVeg, The Vegan Society. Tiere: zoologische Fachquellen.
- Quellen tatsächlich aufrufen und prüfen, nie erfinden. Unsichere Aussagen weglassen. Jede geprüfte Aussage steht in `docs/faktencheck.md`.
- Nährstoff-Karten verweisen auf ärztlichen Rat; das Spiel ersetzt keine Ernährungsberatung.

## Daten

- Texte nur als Schlüssel; der Text selbst steht in `locales/de.json`. Mehrzahl über i18next-Pluralformen, nicht per Hand.
- Neues Feld im Level → Schema (`schemas/`), Typen (`types.ts`) und Prüfung (`scripts/content/validateContent.ts`) zusammen ändern, mit Testdaten unter `tests/fixtures/content`.
