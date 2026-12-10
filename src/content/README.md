# src/content

Spielinhalte als JSON-Daten mit JSON-Schema: Figuren, Level, Dialoge, Wissenskarten und Quiz.
Ein neues Level oder eine neue Karte ist eine neue Datei, kein neuer Code.

## Ordner

```
src/content/
  schemas/                       JSON-Schemas (Draft 2020-12), die eine Quelle der Wahrheit für das Format
    source.schema.json           gemeinsames Teilschema für Quellen (url, title, accessed)
    character.schema.json        Figur
    level.schema.json            Level (Station)
    dialogue.schema.json         Dialog
    knowledge-card.schema.json   Wissenskarte
    quiz.schema.json             Quiz
  data/                          Spieldaten, ein Datensatz pro Datei
    characters/<id>.json         → character.schema.json
    levels/<id>.json             → level.schema.json
    dialogues/<id>.json          → dialogue.schema.json
    cards/<id>.json              → knowledge-card.schema.json
    quizzes/<id>.json            → quiz.schema.json
  types.ts, index.ts             Zugriff im Spiel (ohne Phaser, ohne Validator)
```

- **Nur Dateien in Typordnern.** Der Ordner bestimmt das Schema. Jede andere Datei unter `data/` ist ein Fehler, auch eine Datei direkt in `data/` (etwa `data/b12.json`), ein unbekannter Ordner, ein Unterordner oder eine Datei ohne `.json`. Ein fehlender Typordner gilt als leer.
- **Dateiname = `id`.** `levels/jonas-03.json` enthält `"id": "jonas-03"`. IDs bestehen aus Kleinbuchstaben, Ziffern und einzelnen Bindestrichen.
- Jedes Schema verbietet unbekannte Felder (`additionalProperties: false`). Braucht ein Minispiel neue Felder, wächst das Schema im selben PR mit.

## Texte nur über Schlüssel

- Jedes Feld, dessen Name auf `Key` endet, ist ein Schlüssel in `locales/de.json` (Punkt trennt Ebenen wie bei i18next); jedes Feld auf `Keys` ist eine Liste davon. Die Prüfung findet sie generisch und verlangt einen nicht leeren Text.
- Namensräume: `characters.<id>.name|description`, `stages.<stufe>`, `levels.<id>.title`; später `cards.<id>.*`, `dialogues.<id>.*`, `quizzes.<id>.*`.
- Ausnahme: Die Felder unter `source` sind keine Schlüssel. Der Quellentitel ist der Originaltitel.
- **Meta-Test** (`tests/unit/content/schemas.test.ts`): Jedes Textfeld in einem Schema außerhalb von `source` ist `id`, endet auf `Key`/`Keys` oder ist durch `enum`, `const`, `pattern` oder `format` eingeschränkt. Ein Feld wie `label` mit Klartext lässt die Tests fehlschlagen.

## Quellenpflicht

Jede Wissenskarte und jede Quizfrage hat `source` mit
- `url`: `https`-Adresse,
- `title`: nicht leer,
- `accessed`: Abrufdatum `JJJJ-MM-TT` (es muss den Tag geben, kein 30. Februar).

Plausibilität: Das Abrufdatum liegt nicht nach dem heutigen Datum in Deutschland (`Europe/Berlin`). In Spieldaten sind Beispiel-Adressen verboten (`example.org`, `example.com`, `example.net`, `localhost` und deren Unterdomains); nur Testdaten unter `tests/fixtures/content/` dürfen sie verwenden. Jede geprüfte Aussage steht zusätzlich in `docs/faktencheck.md`.

## Weitere Regeln der Prüfung

- Stationen in `stations` verweisen auf vorhandene Level, ohne Wiederholung; jede Stufe 1–5 gehört höchstens einer Figur; eine Figur mit `"available": true` hat mindestens eine Station.
- `cardId` in Dialogen und Quizfragen verweist auf eine vorhandene Wissenskarte.
- Level mit Minispiel-Mechanik haben genau einen Lebensbereich (`area`); eine Quiz-Station hat keinen und keine betroffenen Lebenswerte.
- Kartentext höchstens 40 Wörter (durch Leerraum getrennt).
- Dialog: mindestens eine Runde, jede mit genau drei Antworten (`moodChange` ganzzahlig −100…100, weitere Regeln unter „Dialog-Level“). Quiz: genau fünf Fragen; `multiple-choice` (2–4 `optionKeys`, `correctIndex` innerhalb der Optionen), `true-false` (`correct`) oder `matching` (2–4 `pairs`), weitere Regeln unter „Quiz-Level“.
- Die Spieldaten enthalten mindestens 5 Figuren und 5 Level, damit ein falscher Ordnerpfad nie als fehlerfrei gilt.

## Neues Level ergänzen

1. Datei `src/content/data/levels/<id>.json` anlegen, zum Beispiel:
   ```json
   {
     "id": "jonas-06",
     "titleKey": "levels.jonas-06.title",
     "mechanic": "reaction",
     "area": "on-the-go",
     "affectedLifeValues": ["budget", "serenity"]
   }
   ```
   `mechanic`: `reaction`, `hidden-object`, `puzzle`, `dialogue` oder `quiz` (bei `quiz` zusätzlich `quizId`). `area`: `shopping-cooking`, `social`, `on-the-go` oder `society` (bei `quiz` weglassen). `affectedLifeValues`: Auswahl aus `relationships`, `budget`, `serenity` (bei `quiz` leer).
2. Titel unter `levels.<id>.title` in `locales/de.json` eintragen.
3. Die ID an der richtigen Stelle in `stations` der Figur einfügen.
4. `npm run content:check` ausführen.

## Reaktions-Level (Mechanik `reaction`)

Ein Level mit `"mechanic": "reaction"` braucht den Block `reaction`; jedes andere Level darf ihn nicht haben (Schema, `if/then`). **Neues Reaktions-Level = neue Datei**: Das Minispiel liest alle Werte aus diesem Block, der Code kennt keine Produktnamen.

| Feld | Inhalt |
| --- | --- |
| `goal` | Listenziel: so viele vegane Produkte sollen in den Wagen (ganze Zahl 1–30) |
| `durationSeconds` | Rundendauer in Sekunden (30–120) |
| `baseMoney` | Spielgeld ohne Budget-Bonus in ganzen Euro (1–99); im Spiel kommt 1 € je volle 10 Punkte Budget dazu |
| `tempoIncreasePercent` | Steigerung von Tempo und Takt über die Rundendauer in Prozent (0–50, ganze Zahl) |
| `products` | 2–40 Produkte, siehe unten |

Je Produkt: `id` (ID-Muster, im Level eindeutig), `nameKey` (Schlüssel `products.<id>` in `locales/de.json`), `vegan` (`true`/`false`), `price` (Spielpreis, ganze Euro 1–9, Fantasiepreis), `shape` (`bottle`, `block`, `box`, `can`, `tub`, `wedge`, `bag`, `round`, `pack`), `color` (`#RRGGBB` in Großbuchstaben), optional `cardId` (Wissenskarte nach einem Fehlgriff auf dieses Produkt). Ein Feld für eine Karte bei durchgerutschten Produkten gibt es bewusst nicht.

```json
"reaction": {
  "goal": 15,
  "durationSeconds": 75,
  "baseMoney": 20,
  "tempoIncreasePercent": 20,
  "products": [
    { "id": "cow-milk", "nameKey": "products.cow-milk", "vegan": false, "price": 1, "shape": "bottle", "color": "#8EC9E8" },
    { "id": "oat-drink", "nameKey": "products.oat-drink", "vegan": true, "price": 2, "shape": "bottle", "color": "#8EC9E8" }
  ]
}
```

Regeln der Inhaltsprüfung (damit nichts verrät, ob ein Produkt vegan ist):
- **Zwillingsregel:** Zu jedem nicht veganen Produkt gibt es ein veganes Produkt mit derselben Form und derselben Farbe.
- **Preisregel:** Jeder Preis eines nicht veganen Produkts kommt auch bei mindestens einem veganen Produkt vor.
- Mindestens ein veganes und ein nicht veganes Produkt; Produkt-IDs eindeutig; `nameKey` und `cardId` müssen auflösbar sein.

Produktnamen brechen nur an Leerzeichen um (höchstens zwei Zeilen à 206 Spielpixel). Ist ein einzelnes Wort zu breit, bekommt der Name in `locales/de.json` einen Bindestrich oder einen festen Zeilenumbruch, nie eine kleinere Schrift.

## Such-Level (Mechanik `hidden-object`)

Ein Level mit `"mechanic": "hidden-object"` braucht den Block `hiddenObject`; jedes andere Level darf ihn nicht haben (Schema, zweites `if/then` im `allOf`). **Neues Such-Level = neue Datei**: Das Minispiel „Das Kleingedruckte“ liest alle Werte aus diesem Block, der Code kennt keine Zutatennamen.

| Feld | Inhalt |
| --- | --- |
| `baseSeconds` | Grundzeit der Bedenkzeit in Sekunden (ganze Zahl 30–120); im Spiel kommen 3 s je volle 10 Punkte Gelassenheit dazu |
| `ingredients` | Zutatenkatalog, 2–60 Einträge: `id` (ID-Muster, im Level eindeutig), `nameKey` (Schlüssel `ingredients.<id>` in `locales/de.json`), `animal` (`true` tierisch / `false` nicht tierisch, also pflanzlich oder mineralisch), optional `cardId` (Wissenskarte, wenn die Zutat übersehen wird; nur bei tierischen Zutaten) |
| `lists` | 1–10 Zutatenlisten fiktiver Produkte: `id` (eindeutig), `nameKey` (Schlüssel `ingredientLists.<id>`), `ingredients` (3–8 Zutaten-IDs ohne Wiederholung, in der Reihenfolge der Anzeige) |

```json
"hiddenObject": {
  "baseSeconds": 60,
  "ingredients": [
    { "id": "gelatine", "nameKey": "ingredients.gelatine", "animal": true, "cardId": "gelatine" },
    { "id": "pectin", "nameKey": "ingredients.pectin", "animal": false },
    { "id": "apple-puree", "nameKey": "ingredients.apple-puree", "animal": false }
  ],
  "lists": [
    { "id": "fruit-gums", "nameKey": "ingredientLists.fruit-gums", "ingredients": ["apple-puree", "gelatine", "pectin"] }
  ]
}
```

Regeln der Inhaltsprüfung:
- Zutaten- und Listen-IDs sind im Level eindeutig; Listen nennen nur Zutaten des Katalogs, keine doppelt, 3–8 je Liste.
- Jede Zutat des Katalogs kommt in mindestens einer Liste vor.
- Mindestens eine tierische und eine nicht tierische Zutat; `cardId` nur an tierischen Zutaten und auf vorhandene Karten.
- `nameKey` muss auflösbar sein (generische Schlüsselprüfung).

Inhaltliche Leitlinien (Unit-Test in `tests/unit/content/gameContent.test.ts`):
- **Nur eindeutige Zutaten:** Jede Zutat ist klar tierisch oder klar nicht tierisch. Mehrdeutige Zutaten (Mono- und Diglyceride, „Aroma“, Vitamin D3, Lecithin ohne Pflanzenangabe, Glycerin, Magnesiumstearat, Zucker) und Säfte oder Wein (mögliche Klärung mit Gelatine) kommen nicht vor.
- Felder zeigen Namen, keine E-Nummern; Produktnamen sind fiktiv, ohne Marken und ohne Tiere.
- Zutatennamen brechen nur an Leerzeichen oder Bindestrich um (höchstens zwei Zeilen à 280 Spielpixel). Ist ein Wort zu breit, bekommt es in `locales/de.json` einen Bindestrich („Sonnenblumen-Lecithin“), nie eine kleinere Schrift.

## Puzzle-Level (Mechanik `puzzle`)

Ein Level mit `"mechanic": "puzzle"` braucht den Block `puzzle`; jedes andere Level darf ihn nicht haben (Schema, drittes `if/then` im `allOf`). **Neues Puzzle-Level = neue Datei**: Das Minispiel „Kuchen ohne Ei“ liest Grundgeld, Schritte, Zutaten und Preise aus diesem Block, der Code kennt keine Zutatennamen.

| Feld | Inhalt |
| --- | --- |
| `baseMoney` | Spielgeld ohne Budget-Bonus in ganzen Euro (1–20); im Spiel kommt 1 € je volle 10 Punkte Budget dazu |
| `slots` | 1–4 Schritte in fester Reihenfolge: `id` (ID-Muster, im Level eindeutig), `labelKey` (Name des Rezeptplatzes, Schlüssel `puzzleSlots.<id>`), `promptKey` (Frage des Schritts, Schlüssel `puzzle.prompts.<id>`), `options` (genau 4 Zutaten) |
| `options[]` | `id` (im ganzen Level eindeutig), `nameKey` (Schlüssel `puzzleOptions.<id>`), `fit` (`true` passt, pflanzlich / `false` passt nicht, tierisch), `price` (ganze Euro 0–9, Fantasiepreis), optional `cardId` (Wissenskarte nach einem Fehlgriff; nur bei nicht passenden Zutaten) |

```json
"puzzle": {
  "baseMoney": 4,
  "slots": [
    {
      "id": "egg",
      "labelKey": "puzzleSlots.egg",
      "promptKey": "puzzle.prompts.egg",
      "options": [
        { "id": "apple-sauce", "nameKey": "puzzleOptions.apple-sauce", "fit": true, "price": 1 },
        { "id": "flax-egg", "nameKey": "puzzleOptions.flax-egg", "fit": true, "price": 2 },
        { "id": "silken-tofu", "nameKey": "puzzleOptions.silken-tofu", "fit": true, "price": 3 },
        { "id": "quark", "nameKey": "puzzleOptions.quark", "fit": false, "price": 2, "cardId": "egg-substitutes" }
      ]
    }
  ]
}
```

Regeln der Inhaltsprüfung:
- Schritt- und Zutaten-IDs sind im Level eindeutig.
- Je Schritt mindestens 2 passende und mindestens 1 nicht passende Zutat; passende Zutaten eines Schritts haben verschiedene Preise.
- `cardId` nur an nicht passenden Zutaten und auf vorhandene Karten.
- Die billigsten passenden Zutaten aller Schritte kosten zusammen höchstens `baseMoney`, damit die Runde auch mit Budget 0 lösbar ist.
- `labelKey`, `promptKey` und `nameKey` müssen auflösbar sein (generische Schlüsselprüfung).

Inhaltliche Leitlinien: Passende Zutaten sind eindeutig pflanzlich, nicht passende eindeutig tierisch, jede Zeile steht mit Quelle in `docs/faktencheck.md`. Der Hinweis nach einem Fehlgriff lautet „… ist ein Milchprodukt“; ein Level mit anderen tierischen Zutaten braucht dafür einen eigenen Hinweistext. Zutatennamen brechen nur an Leerzeichen oder Bindestrich um (höchstens zwei Zeilen im Feld).

## Dialog-Level (Mechanik `dialogue`)

Ein Level mit `"mechanic": "dialogue"` braucht das Feld `dialogueId`; jedes andere Level darf es nicht haben (Schema, viertes `if/then` im `allOf`). Der Dialog liegt unter `data/dialogues/<id>.json` (Dateiname = ID) und folgt `dialogue.schema.json`. **Neues Dialog-Level = neue Dateien** (Level, Dialog, Texte): Das Dialog-Duell liest Runden, Sprecher, Antworten, Stimmungswerte, Reaktionen und Karten nur aus den Daten.

| Feld | Inhalt |
| --- | --- |
| `dialogueId` (Level) | ID eines vorhandenen Dialogs (ID-Muster) |
| `id` (Dialog) | ID, gleich dem Dateinamen |
| `rounds` | Runden in fester Reihenfolge: `speakerKey` (Name des Sprechers, z. B. `dialogues.<id>.speakers.<rolle>` oder `characters.tom.name`), `promptKey` (Spruch, `dialogues.<id>.<runde>.prompt`), `answers` (genau 3) |
| `answers[]` | `textKey` (Antwort), `moodChange` (ganze Zahl, Betrag ≤ 30; im MVP +20 freundlich-souverän, 0 ausweichend, −15 belehrend), `reactionKey` (Reaktion der Runde, Pflicht laut Inhaltsprüfung), optional `cardId` (nur bei negativem `moodChange`) |

```json
{
  "id": "jonas-04-sunday-lunch",
  "rounds": [
    {
      "speakerKey": "dialogues.jonas-04-sunday-lunch.speakers.uncle",
      "promptKey": "dialogues.jonas-04-sunday-lunch.uncle.prompt",
      "answers": [
        { "textKey": "dialogues.jonas-04-sunday-lunch.uncle.friendly", "moodChange": 20, "reactionKey": "dialogues.jonas-04-sunday-lunch.uncle.friendlyReaction" },
        { "textKey": "dialogues.jonas-04-sunday-lunch.uncle.evasive", "moodChange": 0, "reactionKey": "dialogues.jonas-04-sunday-lunch.uncle.evasiveReaction" },
        { "textKey": "dialogues.jonas-04-sunday-lunch.uncle.lecturing", "moodChange": -15, "reactionKey": "dialogues.jonas-04-sunday-lunch.uncle.lecturingReaction", "cardId": "plant-protein" }
      ]
    }
  ]
}
```

Regeln der Inhaltsprüfung:
- `dialogueId` zeigt auf einen vorhandenen Dialog; der Dateiname eines Dialogs ist seine ID.
- Je Runde genau eine Antwort mit dem höchsten `moodChange`, und der ist größer als 0; mindestens eine Antwort ist negativ; jeder Betrag ist höchstens 30.
- `cardId` nur an negativen Antworten und auf vorhandene Karten.
- Jede Antwort hat eine Reaktion; alle Schlüssel sind in `locales/de.json` auflösbar.
- Längen in Zeichen: Spruch ≤ 90, Antwort ≤ 60, Reaktion ≤ 80. Die Antworten einer Runde sind höchstens 30 % kürzer als die längste, damit die beste nicht an der Länge erkennbar ist. Bei Konflikt Texte kürzen.

Inhaltliche Leitlinien: Die freundlich-souveräne Antwort gewinnt, die schlechteste ist nur belehrend oder ausweichend, nie bösartig; die Familie ist neugierig, niemand wird vorgeführt. Reaktionen sind kurz und warm. Antworten mit Wissensbezug verweisen über die Karte auf geprüftes Wissen (`docs/faktencheck.md`).

## Quiz-Level (Mechanik `quiz`)

Ein Level mit `"mechanic": "quiz"` braucht das Feld `quizId`; jedes andere Level darf es nicht haben (Schema, fünftes `if/then` im `allOf`). Das Quiz liegt unter `data/quizzes/<id>.json` (Dateiname = ID) und folgt `quiz.schema.json`. **Neues Quiz = neue Dateien** (Level, Quiz, Texte): Die Quiz-Station liest Fragen, Formate, Optionen, Paare und Karten nur aus den Daten.

| Feld | Inhalt |
| --- | --- |
| `quizId` (Level) | ID eines vorhandenen Quiz (ID-Muster) |
| `id` (Quiz) | ID, gleich dem Dateinamen |
| `titleKey` | Titel des Quiz (`quizzes.<id>.title`) |
| `questions` | genau 5 Fragen in fester Reihenfolge (so werden sie gezeigt) |
| `questions[].format` | `multiple-choice`, `true-false` oder `matching` |
| `questions[].promptKey` | Fragetext bzw. Aussage, höchstens 140 Zeichen |
| `optionKeys`, `correctIndex` | nur `multiple-choice`: 2–4 Optionen (je höchstens 50 Zeichen), Platz der richtigen in den Daten; das Spiel mischt die Anzeige |
| `correct` | nur `true-false`: `true`, wenn die Aussage stimmt |
| `pairs` | nur `matching`: 2–4 Paare `{ leftKey, rightKey }` in der richtigen Zuordnung (je höchstens 50 Zeichen, links und rechts je eindeutig); das Spiel mischt die rechte Spalte |
| `questions[].cardId` | Wissenskarte, die nach einer falschen Antwort erscheint (Pflicht laut Inhaltsprüfung) |
| `questions[].source` | Quelle der Aussage (`url`, `title`, `accessed`) |

```json
{
  "id": "jonas-05-first-week",
  "titleKey": "quizzes.jonas-05-first-week.title",
  "questions": [
    {
      "format": "true-false",
      "promptKey": "quizzes.jonas-05-first-week.label.prompt",
      "correct": false,
      "cardId": "vegan-label",
      "source": { "url": "https://www.verbraucherzentrale.de/…", "title": "Vegetarische und vegane Lebensmittel erkennen: Worauf muss ich achten?", "accessed": "2026-12-10" }
    }
  ]
}
```

Regeln der Inhaltsprüfung:
- `quizId` zeigt auf ein vorhandenes Quiz; der Dateiname eines Quiz ist seine ID.
- Jede Frage hat `cardId` auf eine vorhandene Karte; `correctIndex` liegt innerhalb der Optionen.
- Linke und rechte Bezeichnungen einer Zuordnen-Frage sind je eindeutig (Schlüssel und Text).
- Längen in Zeichen: Fragetext ≤ 140, Option bzw. Paar-Bezeichnung ≤ 50; alle Schlüssel sind auflösbar.

Inhaltliche Leitlinien: Falsche Optionen stehen nur als Antwortmöglichkeit da, die Rückmeldung nennt immer die richtige Lösung. Fragen zu Nährstoffen fragen nach der Position der Quelle (etwa der DGE), nicht nach Rat; bei Karten zum Thema `nutrition` hängt die Rückmeldung einen Hinweis auf ärztlichen Rat an. Jede Frage steht mit Quelle in `docs/faktencheck.md`.

## Neue Wissenskarte ergänzen

1. Datei `src/content/data/cards/<id>.json` mit `id`, `topic` (`product`, `nutrition`, `environment`, `animals`, `practice`), `titleKey`, `textKey` und `source` anlegen.
2. Titel und Text (höchstens 40 Wörter) unter `cards.<id>.title` und `cards.<id>.text` in `locales/de.json` eintragen.
3. Quelle tatsächlich aufrufen und die Aussage in `docs/faktencheck.md` festhalten.
4. `npm run content:check` ausführen.

## Prüfen

```
npm run content:check
```

Läuft auch in `npm test` und in der CI als Schritt „Inhalte prüfen (Schema und Quellen)“. Die Prüfung meldet alle Fehler auf einmal, je mit Datei und Stelle (JSON-Pointer). Der Validator (`ajv`, `ajv-formats`) liegt unter `scripts/content/` und gelangt nie ins Spiel; Lint verbietet seinen Import unter `src/`.

## Zugriff im Spiel

Über `src/content/index.ts` (frei von Phaser, Rückgaben eingefroren):

- `getCharacters()`: alle Figuren, nach Stufe aufsteigend
- `getCharacterData(id)`: Figur oder `undefined`
- `getLevels()`: alle Level
- `getLevel(id)`: Level oder `undefined`
- `getPathStationIds(characterId)`: geordnete Stations-IDs, direkt als `path` für `bookResult` im Spielkern; leer bei unbekannter Figur oder leerem Pfad
- `getCards()`: alle Wissenskarten (Thema, Titel- und Textschlüssel, Quelle)
- `getCard(id)`: Karte oder `undefined`
- `getDialogue(id)`: Dialog (Runden, Sprecher, Antworten) oder `undefined`
- `getQuiz(id)`: Quiz (Titel, Fragen) oder `undefined`

Neue Dateien in `data/characters`, `data/levels`, `data/cards`, `data/dialogues` und `data/quizzes` sind nach dem nächsten Build ohne Codeänderung abfragbar (`import.meta.glob`).

Beispiel: `getCard('whey-is-milk')?.source.title` liefert den Titel der Quelle, `t(card.titleKey)` den Kartentitel aus `locales/de.json`.
