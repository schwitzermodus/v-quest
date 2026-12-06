# Design

## Context

Motivation: siehe proposal.md, Abschnitt Why. Anforderungen: Specs `game-content`, `content-validation` und die Änderung an `delivery`.

Stand nach `game-core`: `src/content/` enthält nur eine README. Der Spielkern (`src/core`) bekommt den Level-Pfad als geordnete Liste von Stations-IDs übergeben (`ResultInput.path`) und kennt die Lebenswert-Schlüssel `relationships`, `budget`, `serenity` (`LIFE_VALUE_KEYS`). Texte kommen über i18next aus `locales/de.json` mit Punkt als Schlüsseltrenner. Vitest läuft mit `environment: 'node'` und findet nur `tests/unit/**/*.test.ts`. Die CI führt Lint, Typecheck, `npm test`, Build und Playwright aus. TypeScript nutzt `moduleResolution: bundler` mit Importen ohne Dateiendung; `tsconfig.json` umfasst `src`, `tests` und die Konfigurationsdateien.

## Goals / Non-Goals

**Goals:**
- JSON-Schema ist die eine Quelle der Wahrheit für das Format; die Prüfung liest genau diese Dateien.
- Die Prüfung meldet alle Fehler auf einmal, jeweils mit Datei und Stelle, damit ein Content-PR in einem Durchgang repariert werden kann.
- Der Validator gelangt nie ins Spiel-Bundle.
- Ein neues Level oder eine neue Karte ist eine neue Datei, ohne Liste im Code nachzupflegen.

**Non-Goals:**
- Keine Laufzeitprüfung der Inhalte im Browser.
- Keine Code-Generierung von TypeScript-Typen aus den Schemas.
- Kein Laufzeitzugriff auf Dialoge, Karten und Quiz; den bauen die Changes, die sie anzeigen.

## Decisions

**1. Ablage: ein Datensatz pro Datei, Ordner bestimmt das Schema**

```
src/content/schemas/source.schema.json          gemeinsames Teilschema (url, title, accessed)
src/content/schemas/character.schema.json
src/content/schemas/level.schema.json
src/content/schemas/dialogue.schema.json
src/content/schemas/knowledge-card.schema.json
src/content/schemas/quiz.schema.json
src/content/data/characters/<id>.json            tom, mia, jonas, aylin, helga
src/content/data/levels/<id>.json                jonas-01 … jonas-05
src/content/data/dialogues/  cards/  quizzes/    in diesem Change leer
src/content/types.ts, src/content/index.ts       Zugriff im Spiel
scripts/content/loadContentDir.ts               liest einen Inhaltsordner (Node, fs)
scripts/content/validateContent.ts              Schema- und Zusatzprüfung (rein)
tests/content/content-data.test.ts              prüft die echten Daten (CI-Schritt)
tests/unit/content/*.test.ts                    prüft Lader, Regeln und Spielzugriff
tests/fixtures/content/valid/data/**             gültiger Beispiel-Satz aller Typen (gleicher Aufbau wie src/content/data)
tests/fixtures/content/valid/locale.json         Platzhaltertexte zum Beispiel-Satz, außerhalb von data/
```
Ordner → Schema: `characters` → Figur, `levels` → Level, `dialogues` → Dialog, `cards` → Wissenskarte, `quizzes` → Quiz. Dateiname ohne `.json` = `id`. Ein fehlender Typordner gilt als leer (Git speichert keine leeren Ordner). Jede andere Datei oder jeder andere Ordner unterhalb des Inhaltsordners ist ein Fehler, ausdrücklich auch Dateien direkt im Inhaltsordner (etwa `data/b12.json`). Es gibt keine Ausnahme für den Wurzelordner; deshalb liegt `locale.json` der Testdaten neben `data/`, nicht darin. Fehlt der Inhaltsordner selbst, ist das ein Ladefehler (fail-closed), kein leerer Bestand.
*Alternative:* Sammeldateien je Typ (`levels.json` mit Array). Weniger Dateien, aber jede Ergänzung ändert dieselbe Datei, Fehlermeldungen brauchen Array-Indizes, und „neues Level = neue Datei“ ginge verloren.

**2. Datenmodell**

Figur (`characters/jonas.json`); der Level-Pfad steht als geordnete Liste in der Figur (Annahme 6):
```json
{
  "id": "jonas",
  "stage": 3,
  "nameKey": "characters.jonas.name",
  "stageNameKey": "stages.transition",
  "descriptionKey": "characters.jonas.description",
  "color": "#2E86AB",
  "available": true,
  "stations": ["jonas-01", "jonas-02", "jonas-03", "jonas-04", "jonas-05"]
}
```
`stage` ganzzahlig 1–5, `color` `^#[0-9A-Fa-f]{6}$`, `stations` darf leer sein, Einträge eindeutig (`uniqueItems`).

Level (`levels/jonas-01.json`):
```json
{
  "id": "jonas-01",
  "titleKey": "levels.jonas-01.title",
  "mechanic": "reaction",
  "area": "shopping-cooking",
  "affectedLifeValues": ["budget", "serenity"]
}
```
`mechanic` ∈ `reaction`, `hidden-object`, `puzzle`, `dialogue`, `quiz` (gleiche Wörter wie die Change-Namen). `area` ∈ `shopping-cooking`, `social`, `on-the-go`, `society`; per `if`/`then` Pflicht für alle Mechaniken außer `quiz`, bei `quiz` verboten. `affectedLifeValues` ⊆ `relationships`, `budget`, `serenity`, `uniqueItems`; bei `quiz` leer (`maxItems: 0`). Mechanik-spezifische Felder fügen die Minispiel-Changes später per `if`/`then` hinzu.

Wissenskarte (`cards/<id>.json`):
```json
{
  "id": "beispielkarte",
  "topic": "product",
  "titleKey": "cards.beispielkarte.title",
  "textKey": "cards.beispielkarte.text",
  "source": { "url": "https://example.org/quelle", "title": "Beispielquelle (nur Testdaten)", "accessed": "2026-12-06" }
}
```
`topic` ∈ `product`, `nutrition`, `environment`, `animals`, `practice` (Themen und Praxistipps aus dem GDD). Damit kann `minigame-framework` bei `nutrition` den Hinweis auf ärztlichen Rat zeigen, ohne dass jede Karte ihn selbst trägt.

Dialog (`dialogues/<id>.json`): `{ id, rounds: [ { speakerKey, promptKey, answers: [ { textKey, moodChange, reactionKey?, cardId? } ×3 ] } ≥1 ] }`, `moodChange` ganzzahlig −100…100.

Quiz (`quizzes/<id>.json`): `{ id, titleKey, questions: [×5] }`. Jede Frage hat `format`, `promptKey`, `source` (Pflicht), optional `cardId`, und je Format:
- `multiple-choice`: `optionKeys` (2–4), `correctIndex` (ganzzahlig ≥ 0)
- `true-false`: `correct` (boolean)
- `matching`: `pairs` (2–4) aus `{ leftKey, rightKey }`

Umgesetzt mit `oneOf` plus `discriminator` auf `format`; Ajv liefert damit eine Fehlermeldung für das gewählte Format statt einer für jede Variante.

Alle Schemas: Draft 2020-12, `additionalProperties: false` auf jeder Objektebene, `id` mit Muster `^[a-z0-9]+(-[a-z0-9]+)*$`, Kartenverweise (`cardId`) mit demselben Muster. Jedes Schema hat eine `$id` unter einer gemeinsamen Basis, `source` wird per `$ref` eingebunden. `source.url`: `format: uri` und Muster `^https://`; `source.title`: `minLength: 1`; `source.accessed`: `format: date` (prüft auch, dass es den Tag gibt, z. B. kein 30. Februar).

**3. Validator: Ajv mit ajv-formats, nur als Entwicklungs-Abhängigkeit**
`ajv` (v8, Klasse aus `ajv/dist/2020` für Draft 2020-12, `strict: true`, `allErrors: true`, `discriminator: true`) und `ajv-formats` für `uri` und `date`. Beide stehen in `devDependencies` und werden nur unter `scripts/` und `tests/` importiert.
Begründung: Ajv ist der verbreitete Standard-Validator für JSON Schema, prüft im Strict-Modus auch die Schemas selbst auf Fehler und liefert Fehlerstellen als JSON-Pointer (`instancePath`), die direkt in die Fehlermeldung wandern. `ajv-formats` stammt vom selben Projekt und prüft Datum und URL korrekter als ein selbst geschriebener regulärer Ausdruck.
*Alternativen:* handgeschriebene Prüfung wie beim Spielstandformat (bei fünf Typen mit Varianten viel Code, und das Issue verlangt JSON-Schemas, die dann niemand maschinell liest); `zod` oder TypeBox (Schema in TypeScript, aber dann sind die JSON-Schemas abgeleitet statt Quelle und Editoren erkennen sie schlechter); `@cfworker/json-schema` (ohne Abhängigkeiten, aber weniger verbreitet und ohne Strict-Prüfung der Schemas). ESLint bringt intern Ajv 6 mit; npm verschachtelt die Versionen, das stört nicht.

**4. Prüfung in zwei Stufen, rein und vollständig**
`validateContent(files, locale, options): ContentError[]` bekommt die gelesenen Dateien (`{ dir, file, data }`), das Sprachobjekt und Optionen `{ today: string; gameData: boolean }` und liefert alle Fehler als `{ file, pointer, message }`. Die Meldungen sind für die Entwicklung (deutsch, Ajv-Text angehängt), nicht für Spielende.
1. Je Datei: Schema des Ordners, dann Dateiname = `id`.
2. Über alle schemagültigen Datensätze: Stationen verweisen auf vorhandene Level; Stufen eindeutig; verfügbare Figur hat mindestens eine Station; `cardId` verweist auf vorhandene Karte; `correctIndex < optionKeys.length`; jeder Textschlüssel existiert als nicht leerer Text; Kartentext höchstens 40 Wörter; jedes `source.accessed` ≤ `today` (Vergleich als ISO-Zeichenkette); nur bei `gameData: true` zusätzlich kein Host `example.org`, `example.com`, `example.net`, `localhost` oder Unterdomain davon in `source.url`.
Stufe 2 läuft nur über schemagültige Datensätze, damit ein Formfehler keine Folgefehler auslöst. Doppelte Stationen fängt schon `uniqueItems` im Schema.
`today` wird übergeben statt intern gelesen, damit Tests mit festem Datum laufen. Der Prüfschritt für die Spieldaten setzt es auf das aktuelle Datum in `Europe/Berlin` (`Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' })`), weil Quellen in deutscher Zeit abgerufen werden und die CI in UTC läuft; sonst würde eine kurz nach Mitternacht abgerufene Quelle fälschlich als „Zukunft“ gelten.
*Alternative zu `gameData`:* Beispiel-Domains im Schema verbieten. Dann bräuchten die Testdaten echte Quellen-URLs, die wie geprüfte Fakten aussehen, ohne es zu sein.
`loadContentDir(root)` liest den Ordner mit `fs`, liefert Dateien und Ladefehler (Inhaltsordner fehlt, kaputtes JSON, unbekannter Ordner, Datei direkt im Inhaltsordner, Datei ohne `.json`) im selben Fehlerformat. Lader und Prüfung sind getrennt, damit die Regeln ohne Dateisystem mit veränderten Kopien des Beispielsatzes testbar sind.

**5. Konvention für Textschlüssel**
Jedes Feld, dessen Name auf `Key` endet, ist ein Sprachschlüssel; jedes Feld auf `Keys` eine Liste davon. Die Prüfung findet sie generisch durch Durchlaufen des Datensatzes, unabhängig vom Typ. Ausnahme: Felder unter `source` sind keine Schlüssel (Annahme 9).
Damit die Konvention nicht unterlaufen wird (ein späteres Feld `label` oder `text` mit Klartext würde sonst ungeprüft durchgehen), läuft ein Meta-Test über alle Schemas: Er durchläuft jedes Schema rekursiv (`properties`, `items`, `oneOf`, `if`/`then`/`else`, `$defs`, aufgelöste `$ref` außer `source`) und verlangt für jede Eigenschaft vom Typ `string` oder Liste von `string`: Name ist `id`, endet auf `Key`/`Keys`, oder das Feld hat `enum`, `const`, `pattern` oder `format`. Das Teilschema `source` ist ausgenommen; seine Felder sind durch `format`/`minLength` geregelt und `title` ist bewusst Originaltext. Der Test meldet Schema und Feldpfad. Auflösung wie i18next: Punkt trennt Ebenen in `locales/de.json`. Namensräume: `characters.<id>.name|description`, `stages.<stufe>`, `levels.<id>.title`; später `cards.<id>.*`, `dialogues.<id>.*`, `quizzes.<id>.*`. Neue Texte in `de.json`:

| Schlüssel | Text |
| --- | --- |
| `stages.omnivore` / `vegetarian` / `transition` / `newVegan` / `longtimeVegan` | Allesesser / Vegetarier / Im Umstieg / Frisch vegan / Langjährig vegan |
| `characters.tom.name`, `.description` | Tom / 38, Hobby-Grillmeister, Kollege von Jonas |
| `characters.mia.*` | Mia / 29, Grundschullehrerin, Partnerin von Jonas, liebt Käse |
| `characters.jonas.*` | Jonas / 31, IT-Berater, plant alles in Listen |
| `characters.aylin.*` | Aylin / 26, Hobby-Foodbloggerin, Begeisterung pur |
| `characters.helga.*` | Helga / 61, seit 25 Jahren vegan, Gemüsegarten |
| `levels.jonas-01.title` … `jonas-05.title` | Der große Wocheneinkauf / Das Kleingedruckte / Kuchen ohne Ei / Sonntagsessen bei Mias Eltern / Die erste Woche |

Farben laut Annahme 7: Tom `#E4572E`, Mia `#F2A541`, Jonas `#2E86AB`, Aylin `#A23B72`, Helga `#3BB273`.

**6. Prüfung in CI über Vitest statt eigenem Node-Skript**
`tests/content/content-data.test.ts` lädt `src/content/data` mit `loadContentDir` (Pfad relativ zur Testdatei aufgelöst, nicht zum Arbeitsverzeichnis), prüft gegen `locales/de.json` mit `{ today: <heute in Europe/Berlin>, gameData: true }` und erwartet eine leere Fehlerliste; die Assertion gibt alle Fehler lesbar aus. Zusätzlich erwartet er einen Mindestbestand von 5 Figuren und 5 Leveln und nennt sonst die gefundene Anzahl. So kann ein falscher Pfad oder ein versehentlich geleerter Ordner nie als „keine Fehler“ durchgehen. `vite.config.ts` nimmt `tests/content/**/*.test.ts` in `test.include` auf. Neues Skript `"content:check": "vitest run tests/content"`. Die CI bekommt nach dem Typecheck den Schritt „Inhalte prüfen (Schema und Quellen)“ mit `npm run content:check`; `npm test` führt den Test zusätzlich mit aus (Millisekunden, schadet nicht).
*Alternativen:* `node scripts/check-content.ts` mit Typ-Stripping von Node 24 scheitert an den Importen ohne Dateiendung (`moduleResolution: bundler`); `tsx` wäre eine weitere Abhängigkeit nur zum Starten. Vitest ist vorhanden und versteht die Projektkonfiguration.

**7. Zugriff im Spiel**
`src/content/index.ts` lädt Figuren und Level mit `import.meta.glob('./data/characters/*.json', { eager: true, import: 'default' })` (ebenso für `levels`). Vite bündelt die Daten zur Build-Zeit, Vitest versteht denselben Aufruf. Es gibt keine handgepflegte Liste. Ein Test vergleicht die Menge der geladenen IDs mit den Dateinamen, die `fs.readdirSync` im jeweiligen Datenordner findet (Spec-Szenarien „Level-Ordner bestimmt die Level“ und „Figuren-Ordner bestimmt die Figuren“). Eine temporäre Zusatzdatei zur Laufzeit wäre kein Beleg, weil `import.meta.glob` beim Transformieren ausgewertet wird.
```ts
getCharacters(): readonly CharacterData[]               // nach stage aufsteigend
getCharacterData(id: string): CharacterData | undefined
getLevel(id: string): LevelData | undefined
getPathStationIds(characterId: string): readonly string[] // leer bei unbekannter Figur oder leerem Pfad
```
`CharacterData`, `LevelData` und die Konstanten `MECHANICS`, `AREAS` stehen handgeschrieben in `src/content/types.ts`; Lebenswerte nutzen `LifeValueKey` aus `src/core`. Die geladenen JSON-Daten werden per `as` auf diese Typen gesetzt. Das ist vertretbar, weil die CI jede Datei gegen das Schema prüft; ein Test vergleicht zusätzlich die Aufzählungen im Schema mit `MECHANICS`, `AREAS` und `LIFE_VALUE_KEYS`. Rückgaben sind eingefroren (`Object.freeze`), damit keine Szene Inhalte versehentlich verändert. `src/content` bleibt frei von Phaser.
`getPathStationIds('jonas')` ist genau das `path`-Argument für `bookResult` im Spielkern; `src/core` bleibt unverändert.

**8. Leitplanken: Validator nicht im Spiel, `src/content` frei von Phaser**
In der flachen ESLint-Konfiguration ersetzt ein späterer Block, der dieselbe Regel für dieselbe Datei setzt, die Optionen eines früheren vollständig. `no-restricted-imports` wird deshalb in genau zwei sich ergänzenden Blöcken gesetzt, jeweils mit der vollständigen Liste:
- Block `src/**/*.ts`: Pakete `ajv`, `ajv-formats`; Muster für Importe aus `scripts/`.
- Danach Block `src/core/**/*.ts` und `src/content/**/*.ts`: dieselbe Liste plus `phaser` und `phaser/*`.
`no-restricted-globals` für `window`, `document`, `localStorage` bleibt in einem eigenen Block nur für `src/core/**` (dort unverändert; `src/content` braucht keine Browser-Objekte, ein Verbot ist aber nicht Teil dieses Changes). Die bestehenden Meldungstexte bleiben.
`tests/unit/core-guardrails.test.ts` bekommt Fälle mit konkreter `ruleId`: `import Phaser from 'phaser'` in `src/content/x.ts` → Fehler; `import Ajv from 'ajv'` in `src/content/x.ts`, `src/core/x.ts` und `src/scenes/x.ts` → je ein Fehler; `import Ajv from 'ajv'` in `scripts/content/x.ts` → kein Fehler. Die bestehenden Fälle (Phaser und `window` in `src/core`, `localStorage`) bleiben grün und belegen, dass der Umbau nichts überschrieben hat. Zusätzlich prüft die Integrations-Task, dass der Build keinen Ajv-Code enthält.

**9. Testdaten statt echter Beispiele**
`tests/fixtures/content/valid/data/` enthält einen vollständigen, gültigen Satz: eine verfügbare Figur mit zwei Leveln (davon eine Quiz-Station), eine Wissenskarte, einen Dialog mit einer Runde und Kartenverweis, ein Quiz mit fünf Fragen in allen drei Formaten. Daneben liegt `tests/fixtures/content/valid/locale.json` mit neutralen Platzhaltertexten ohne Faktenaussage. Quellen zeigen auf `https://example.org/…` (reservierte Beispiel-Domain) mit Abrufdatum `2026-12-06`; der Beispielsatz wird mit `gameData: false` und festem `today` geprüft. Ungültige Fälle erzeugen die Tests durch Kopieren und gezieltes Verändern dieses Satzes; Fälle auf Dateiebene (Inhaltsordner fehlt, Datei direkt im Inhaltsordner, kaputtes JSON, unbekannter Ordner, falscher Dateiname) legen sie in einem temporären Ordner an. So gibt es keine Dutzend Fehler-Fixtures, und jede Regel hat genau einen Testfall pro Spec-Szenario.

## Risks / Trade-offs

- [Handgeschriebene Typen weichen vom Schema ab] → Typen nur für Figur und Level, die das Spiel jetzt braucht; Aufzählungen per Test abgeglichen; Spielzugriff-Tests lesen jedes Feld, das `level-path` nutzen wird.
- [Ein Minispiel-Change braucht neue Felder und vergisst das Schema] → `additionalProperties: false` lässt die Inhaltsprüfung sofort fehlschlagen; das Schema muss im selben PR mitwachsen.
- [Quell-URLs sind tot oder belegen die Aussage nicht] → nicht maschinell geprüft; bleibt Aufgabe des Inhalts-Agenten mit Eintrag in `docs/faktencheck.md`.
- [Wortzählung zählt alleinstehende Gedankenstriche mit] → konservativ, schlimmstenfalls muss ein Kartentext knapper werden.
- [Inhaltsprüfung läuft in CI zweimal (eigener Schritt und `npm test`)] → bewusst; kostet Millisekunden, und `npm test` lokal deckt die Inhalte mit ab.

## Migration Plan

Keine Migration. Spielstand und Szenen bleiben unverändert; die Daten werden noch von keiner Szene gelesen. Rückweg: Revert des PRs.
