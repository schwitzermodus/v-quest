# Design

## Context

Motivation: siehe proposal.md, Abschnitt Why. Anforderungen: Specs `minigame-interface`, `knowledge-cards`, `result-screen`, `lexicon` und die Änderungen an `level-progress`, `save-game`, `game-content`, `level-path-view`, `preview-mode`.

Stand nach `level-path`:
- Szenen `start` und `path` (`src/scenes`), Overlay „Kommt bald!“ als Container in `PathScene`. Bausteine in `src/ui`: `makeTappable`, `SceneUi`, `Hint`, `LifeValuesBar`, `ComingSoonOverlay`, `Navigation` (Routen `start`, `path`, `overlay`).
- Spielkern: `bookResult`, `GameSession`, `GameState = { characters }`, Speicherformat Version 1. `src/minigames` ist leer (nur README).
- Inhalte: `src/content` lädt Figuren und Level per `import.meta.glob`; das Kartenschema (`knowledge-card.schema.json`) und die Inhaltsprüfung inklusive Quellenpflicht und 40-Wörter-Grenze existieren, aber es gibt noch keine Karte und keinen Zugriff.
- Test-Hook `window.__VQUEST__`, nur lesend, nur Kopien (Typ `HookData`).
- `docs/faktencheck.md` ist leer.

## Goals / Non-Goals

**Goals:**
- Ein neues Minispiel muss nur `MinigameModule` umsetzen und in die Registry eintragen. Es braucht weder Wissen über Spielstand, Navigation noch Ergebnis-Screen.
- Regeln (Prüfen und Umwandeln des Ergebnisses, Lebenswert-Differenz für die Anzeige, Lexikon-Seiten, Freischaltungs-Hinweis) liegen Phaser-frei und haben Unit-Tests.
- Der PO kann Karte, Ergebnis und Lexikon am iPhone erleben, ohne dass Spielende etwas Unfertiges als Spiel sehen.
- Die Verbuchung am Spielende ist atomar und geht bei Zurück-Wischgeste nie verloren.

**Non-Goals:**
- Kein echtes Minispiel, keine Pause, kein Sound, keine Bilder auf Karten.
- Kein Szenen-Router für beliebige Ansichten; die Navigation lernt genau die neuen Routen.
- Keine schreibende Testfunktion im veröffentlichten Spiel.

## Decisions

**1. Schnittstelle (Phaser-frei beschrieben, `src/minigames/types.ts`)**

```ts
export interface MinigameInput {
  readonly characterId: string;
  readonly level: LevelData;
  readonly lifeValues: LifeValues;          // Kopie, eingefroren
}
export interface MinigameResult {
  readonly stars: number;                    // vom Rahmen auf 0–3 geprüft
  readonly lifeValueChanges: LifeValueChanges;
  readonly cardIds: readonly string[];       // in Reihenfolge des Auftretens
}
export interface MinigameHost {
  readonly scene: Phaser.Scene;              // Szene 'play'; das Minispiel baut seine Objekte hier hinein
  readonly ui: SceneUi;                      // Texte und makeTappable mit Test-Hook-Meldung
  readonly area: Rect;                       // freie Fläche (unter Vorschau-Streifen und Kopfzeile)
  finish(result: MinigameResult): void;      // genau einmal; weitere Aufrufe werden ignoriert
}
export interface MinigameModule {
  readonly mechanic: Mechanic;
  start(host: MinigameHost, input: MinigameInput): { destroy(): void };
}
```
- `types.ts` (`MinigameInput`, `MinigameResult`, `MinigameModule`) und `result.ts` importieren kein Phaser. Nur `host.ts` mit `MinigameHost` verweist auf `Phaser.Scene`, und nur als Typ (`import type`); das `MinigameModule` greift auf `MinigameHost` nur im Parametertyp von `start` zu, die Laufzeit-Logik der Prüfung bleibt in `result.ts`.
- Ein Minispiel liefert Deltas der Lebenswerte, nie Absolutwerte: Der Spielkern rechnet und begrenzt (`applyLifeValueChanges`).
- **Kein Verbuchen im Minispiel:** Ein Unit-Test (Muster `core-guardrails.test.ts`) liest alle Quelldateien unter `src/minigames/` und prüft, dass sie weder `../session`, `bookResult` noch `localStorage` enthalten.
- *Alternative:* Minispiel als eigene Phaser-Szene mit Szenen-Events. Passt zu Phaser, aber jede Szene müsste Ergebnis-Übergabe, Navigation und Abbruch selbst anschließen; ein Host-Objekt hält das an einer Stelle.

**2. Ergebnis prüfen und verbuchen (`src/minigames/result.ts`, Phaser-frei)**

`validateMinigameResult(raw: unknown, knownCardIds: ReadonlySet<string>)` liefert `{ ok: true, result } | { ok: false, reason }`. Es prüft Form, `isStars`, endliche Zahlen mit bekannten Lebenswert-Schlüsseln (dieselben Regeln wie `applyLifeValueChanges`, damit der Rahmen nicht doppelt rechnet), `cardIds` als Zeichenketten, die in `knownCardIds` stehen, und entfernt Wiederholungen unter Beibehaltung der Reihenfolge. `toResultInput(characterId, path, level, result): ResultInput` baut daraus das Eingabeobjekt für `session.bookResult` mit `cardIds`.

`PlayScene` verbucht in `finish` genau einmal, bevor sie etwas anzeigt:
1. `validateMinigameResult`; bei Fehler `console.warn('[Minispiel] …')`, Zustand `error`.
2. `before = session.getCharacter(id)`, `seenBefore = session.state.seenCards`.
3. `session.bookResult(toResultInput(...))`; bei `ok: false` ebenfalls `error`.
4. Bei Erfolg Anzeigemodell bauen (Entscheidung 4) und Phasen starten.

`error` zeigt `play.error` („Das hat leider nicht geklappt. Dein Spielstand ist unverändert.“) mit „Zurück zum Pfad“.

**3. Spielkern: Karten im Spielstand (Version 1 bleibt)**

- `GameState` bekommt `seenCards: readonly string[]` (global, Reihenfolge des ersten Sehens). `createInitialState()` liefert `{ characters: {}, seenCards: [] }`.
- `ResultInput` bekommt `cardIds?: readonly string[]`. `bookResult` ergänzt nach der Lebenswert-Prüfung `invalid-cards` (kein Array oder ein Element, das keine nicht leere Zeichenkette ist), neue IDs werden hinten angehängt, bekannte ausgelassen. **Auch innerhalb der Eingabe wird dedupliziert** (`['a','a']` ergibt einmal `a`), sonst enthielte `seenCards` Wiederholungen und `parseSaveData` verwürfe den ganzen Spielstand. `BookRejectionReason` bekommt `'invalid-cards'`; Prüfreihenfolge steht im Spielkern-README.
- `SaveDataV1` bekommt optional `seenCards?: string[]`. `parseSaveData`: fehlt es → `[]`; ist es kein Array aus nicht leeren, verschiedenen Zeichenketten → `null` (beschädigt, wie bisher alle Verstöße). `toSaveData` schreibt es immer.
- *Alternative:* Version 2 mit Migration. Aufwendiger und würde einen Spielstand, den ein älterer Stand des Spiels (z. B. ein gecachter Tab) liest, als „unbekannte Version“ verwerfen. Ein additives optionales Feld ist kompatibel in beide Richtungen: Ältere Versionen ignorieren unbekannte Felder und überschreiben es allerdings beim nächsten Speichern; das ist bei einem Hobbyspiel akzeptabel und steht im Spielkern-README.
- Folgearbeiten: Bestehende Tests, die `{ characters: {} }` mit `toEqual` vergleichen, werden angepasst (Task 1.2).

**4. Anzeigemodell von Karten und Ergebnis (Phaser-frei, `src/ui/resultView.ts`)**

`buildResultView({ level, path, before, after, result, seenBefore, titleOf })` liefert:
```ts
{
  stationTitleKey: string;
  stars: Stars;                        // Sterne des Versuchs
  bestStars: Stars;                    // Bestwert nach dem Verbuchen
  titleKey: 'result.title_0' | 'result.title_1' | 'result.title_2' | 'result.title_3';
  bestNoteKey: 'result.bestKept' | null;   // nur wenn Versuch < vorheriger Bestwert
  lifeValueRows: Array<{ key: LifeValueKey; delta: number; value: number }>; // delta = tatsächliche Änderung, ≠ 0
  unlockedStationId: string | null;    // zuvor gesperrt, jetzt offen (aus isUnlocked vor/nach)
  cards: Array<{ id: string; isNew: boolean }>;   // höchstens 3, Reihenfolge wie gemeldet
}
```
- `delta` ist `neuer − alter Wert` nach Rundung und Begrenzung, nicht die gemeldete Änderung (Szenario „Begrenzung“). Zeilen mit `delta === 0` entfallen.
- `unlockedStationId` kommt ausschließlich aus `isUnlocked` des Spielkerns für den Zustand vor und nach dem Verbuchen; höchstens eine Station kann neu öffnen.
- `isNew` = ID war nicht in `seenBefore`.

**5. Szenen und Module**

```
src/minigames/types.ts          Eingabe, Ergebnis, MinigameModule (Entscheidung 1)
src/minigames/host.ts           MinigameHost-Typ (Phaser nur als Typ)
src/minigames/result.ts         validateMinigameResult, toResultInput
src/minigames/registry.ts       getMinigame(mechanic) → MinigameModule | undefined; Karte leer
src/minigames/placeholder.ts    Platzhalter-Minispiel (Entscheidung 7); nicht in der Registry
src/scenes/PlayScene.ts         Key 'play', Daten { characterId, stationId, placeholder? }
src/scenes/LexiconScene.ts      Key 'lexicon', Daten { characterId, cardId? }
src/ui/knowledgeCardView.ts     Karten-Container für PlayScene und LexiconScene (Entscheidung 8)
src/ui/resultView.ts            buildResultView (Phaser-frei) + Zeichnen des Ergebnis-Screens
src/ui/lexiconView.ts           Phaser-frei: Seitenlogik; Zeichnen in LexiconScene
src/content/index.ts            + getCards(), getCard(id); types.ts + CardData, CARD_TOPICS
```
`PlayScene` kennt die Phasen `playing → cards → result` plus `error`. Phasenwechsel sind Zustand in der Szene, keine Verlaufseinträge. `Nochmal` startet eine neue Runde in derselben Szene (alte Objekte zerstören, `module.start` erneut).

Station antippen (`PathScene`): `resolveStationAction(level, registry, { open })` (Phaser-frei, Unit-Test) liefert `'play' | 'comingSoon' | 'locked'`. Bei `play` ruft der Tipp synchron `navigation.open({ view: 'play', … })`.

*Alternative:* Karten und Ergebnis als eigene Szenen. Mehr Szenenwechsel und Verlaufseinträge je Spielende; die Phasen in einer Szene halten Zurück-Verhalten einfach (ein Eintrag, ein Zurück führt zum Pfad).

**6. Navigation: neue Routen**

`Route` und `NavEntry` bekommen:
```ts
{ view: 'play';    characterId; stationId; placeholder?: true }   // Eintrag trägt 'placeholder'
{ view: 'lexicon'; characterId }
{ view: 'card';    characterId; cardId }                          // Karte im Lexikon
```
- `depth` ergibt sich wie bisher aus dem aktuellen Eintrag + 1: Pfad 1; Spiel vom Pfad 2; Lexikon 2; Karte 3.
- **„Rahmen ausprobieren“ ersetzt den Overlay-Eintrag.** `navigation.open(route, delayMs, { replace: true })` ruft `history.replaceState` auf (nur in `navigation.ts`, synchron im Tipp-Handler, Verlaufsgrundsatz unverändert). Der Overlay-Eintrag (Tiefe 2) wird zum `play`-Eintrag derselben Tiefe 2 mit `placeholder: true`; es entsteht kein dritter Eintrag. `replace` ist nur erlaubt, wenn gerade ein Overlay gezeigt wird; sonst wie ohne `replace` mit `pushState`. Folge: Aus Spiel, Karte und Ergebnis führt jedes Zurück (Schaltfläche, Taste, Wischgeste) mit `requestBack('play')` genau einen Eintrag zurück auf den Pfad, auch beim Platzhalter. Ein zweites Zurück verlässt die Seite wie bei einem frischen Aufruf.
- `parentRoute`: `play` → immer `path` derselben Figur; `lexicon` → `path`; `card` → `lexicon`. Es gibt kein `requestBackToPath` und kein `history.go(-n)` im Betrieb (nur noch die Start-Bereinigung in `init()`).
- `requestBack` nimmt zusätzlich die Ansichten `'play' | 'lexicon' | 'card'`; Sperren, 1-s-Zeitlimit und `popstate`-Ableitung aus `event.state` bleiben wie beim Overlay. „Weiter“ und die Zurück-Schaltfläche des Ergebnisses sowie „Zurück zum Pfad“ im Fehlerfall rufen `requestBack('play')`.
- `effectiveRoute`: `play` mit unbekannter oder gesperrter Station oder unbekannter Figur → `path` bzw. Stufenwahl; `play` mit `placeholder` ohne Vorschau → `path`; **`play` ohne Platzhalter, wenn für die Mechanik der Station kein Minispiel registriert ist → `path`** (in diesem Change also jeder solche Eintrag); `card` mit unbekannter ID → `lexicon`. Neu in `NavContext`: `isPreview`, `isCardKnown`, `hasMinigame(stationId)`.
- Beim Vorwärts auf ein `play` startet das Spiel frisch und zeigt nie ein altes Ergebnis: bei registriertem Minispiel dieses, bei `placeholder` in der Vorschau den Platzhalter (er ist nicht registriert, aber in der Vorschau gültig; der Fall tritt real auf: Zurück vom Ergebnis, dann Vorwärts). Nur wenn weder das eine noch das andere zutrifft, führt der Eintrag zum Pfad.
- Neuladen: unverändert `init()` mit `history.go(-depth)`, funktioniert für die neuen Tiefen (2 und 3) ohne Änderung.
- **`pushState` bleibt synchron im Tipp**, nur in `navigation.ts`. Das gilt auch für `replaceState` bei „Rahmen ausprobieren“, die Lexikon-Schaltfläche und Karten im Lexikon. Das Ende eines Minispiels (`finish`) legt keinen Eintrag an; Karten und Ergebnis sind Phasen im selben Eintrag.
- Unit-Tests in `tests/unit/navigation.test.ts` ergänzen alle neuen Übergänge (auch Vorwärts), `open` mit `replace` (Tiefe bleibt 2, kein zusätzlicher Eintrag, ohne Overlay Rückfall auf `pushState`), `requestBack('play')` (genau ein `back`, zweiter Aufruf während der Sperre ruft nichts auf, Zeitlimit, ohne eigenen Eintrag) und alle Rückfälle von `effectiveRoute` einschließlich „`play` ohne Platzhalter und ohne registriertes Minispiel → Pfad“.

**7. Platzhalter-Minispiel**

- Datei `src/minigames/placeholder.ts`, implementiert `MinigameModule` mit `mechanic` der Station. Nicht in der Registry, damit keine echte Station es je startet.
- Erreichbar nur über „Rahmen ausprobieren“ im Overlay der Vorschau (`ComingSoonOverlay` bekommt die Option `onTryFrame`, die nur im Vorschau-Modus gesetzt wird). Der Tipp ersetzt den Overlay-Eintrag per `replaceState` (Entscheidung 6). Die Route trägt `placeholder: true`; `effectiveRoute` verwirft sie ohne Vorschau.
- Aussehen: orangefarbene Pille mit `placeholder.notice` („Platzhalter: nur ein Test des Rahmens, kein echtes Spiel“) oben in der Spielfläche, darunter der Stationstitel, die Überschrift `placeholder.choose` und vier Knöpfe (je 600 × 100, untereinander, 16 Abstand): `placeholder.option` mit Sternen und Fehlern. Die Lebenswerte der Eingabe werden zur Kontrolle als Zeile angezeigt („Beziehungen 50 · Budget 50 · Gelassenheit 50“), damit die Durchreichung am Handy sichtbar ist.
- Ergebnis: `stars` = Wahl; `lifeValueChanges` = `previewLifeValueChanges(level, stars)` aus `src/preview.ts` (wiederverwendet); `cardIds` = die ersten `3 − stars` aus `PLACEHOLDER_CARD_IDS` (`['whey-is-milk', 'vegan-label', 'b12-supplement']`), gefiltert auf Karten, die es im Inhalt gibt. Fällt `b12-supplement` weg, bleiben zwei Karten, und ein dritter Fehler löst keine weitere aus; nichts hängt an genau drei Karten.
- Das Platzhalter-Spiel verbucht nach den echten Regeln (Station muss offen sein). Die vier bestehenden Vorschau-Knöpfe bleiben als Abkürzung, ohne Ergebnis-Screen, unverändert.
- *Alternative:* Platzhalter für jeden Pfad ohne Vorschau sichtbar. Verkauft Unfertiges als Spiel; abgelehnt.
- *Alternative:* die vier Vorschau-Knöpfe durch den Platzhalter ersetzen. Würde `preview-mode`-Szenarien und Tests umschreiben, ohne dass etwas gewonnen wird.

**8. Wissenskarte und Lexikon: Darstellung**

Maße in Spielpixeln, Hochformat 720 × 1280, `top` = 0 bzw. 48 im Vorschau-Modus. Alle Schriften ≥ 32, Tippflächen ≥ 100 × 100. Die Layout-Prüfung `expectLayoutOk` und Phaser-Textmessung entscheiden im Zweifel; Texte werden nie verkleinert, sondern der Text in `de.json` gekürzt.

*Karte (`knowledgeCardView.ts`):* Vollflächiger heller Hintergrund, Karte 640 breit ab `top + 120`, weiß, Rand in Themenfarbe, Höhe aus dem Inhalt, **höchstens 940** (endet damit bei `top + 1060`, im Vorschau-Modus bei 1108, innerhalb von 1280). Von oben nach unten, Breite 580, Umbruch, Zeilenhöhe 40 bei 32 px:
- Innenabstand oben 24; Zeile 1: Plakette Thema (32, „Produktwissen“ usw., Höhe 44); Zeile 2 (eigene Zeile, nie neben der Plakette): „Neu im Lexikon“/„Schon im Lexikon“ (32, Höhe 44), Abstand 8 zwischen den Zeilen;
- Abstand 16; Titel (40, fett, bis 2 Zeilen = 100);
- Abstand 16; Text (32, ≤ 40 Wörter ≈ 9 Zeilen = 360);
- Abstand 16; „Quelle: {{title}}“ (32, bis 3 Zeilen = 120);
- Abstand 16; „Karte 1 von 3“ (32, 40) nur bei mehreren;
- Abstand 16; Schaltfläche (320 × 100), Innenabstand unten 24.

Rechnung im ungünstigsten Fall: 24 + 44 + 8 + 44 + 16 + 100 + 16 + 360 + 16 + 120 + 16 + 40 + 16 + 100 + 24 = 960. Das liegt über 940; deshalb gilt zusätzlich: Titel ≤ 1 Zeile oder Text ≤ 8 Zeilen. Der Layouttest (Task 7.4) misst die Kartenhöhe jeder echten Karte und scheitert bei > 940; dann wird der Text in `de.json` gekürzt (Inhaltsänderung), nie die Schrift. Texte werden nie mit „…“ abgeschnitten; ein zu langer Quellentitel wird als zu langer Text gemeldet. Zurück-Schaltfläche (180 × 100) oben links wie auf dem Pfad liegt oberhalb der Karte in `top + 0–120`. Schaltfläche: „Weiter“, bei der letzten Karte „Zum Ergebnis“, im Lexikon „Alles klar“. Im Lexikon-Modus entfällt „Neu im Lexikon“ (Zeile 2 entfällt, Höhe −52).

*Ergebnis (`resultView.ts`):* Kopf `top + 0–120`: Zurück-Schaltfläche links (180 × 100, führt wie „Weiter“ zum Pfad) und rechts davon der Stationstitel (40, fett, 2 Zeilen erlaubt, Breite 480). Darunter: drei Sterne (gezeichnet, je ≈ 120, mittig bei `top + 250`); Titel (44, fett); optional Bestwert-Hinweis (32); optional „Neu offen: {{title}}“ (36, fett, in Akzentfarbe, Pille); je Lebenswert-Zeile ≤ 3 à 64: Bezeichnung (links), „±Betrag“ (mittig; Farbe nur zusätzlich zum Vorzeichen), „→ Wert“ (rechts); bei keiner Änderung ein Satz (32). Unten zwei Schaltflächen 300 × 100 nebeneinander, Abstand 24: „Nochmal“ und „Weiter“ bei y ≈ 1130.

*Lexikon (`lexiconView.ts` + `LexiconScene`):* Kopf wie der Pfad (Zurück, „Lexikon“, Zahl „{{count}} Karten“). Liste ab `top + 150`: Zeilen 640 × 108, Abstand 10, höchstens 6 je Seite (6 × 118 = 708). Jede Zeile: Titel (36, fett, 1–2 Zeilen) und Thema (32). Unten, bei y ≈ 1130, „‹ Zurück“ links und „Weiter ›“ rechts (je 240 × 100, nur sichtbar, wenn mehr als eine Seite) und „Seite 1 von 3“ (32) mittig zwischen ihnen (Breite 240 reicht für ≈ 13 Zeichen bei 32 px). Nicht bedienbare Richtung: gedämpft, ohne Tippfläche. Leer: Satz (32, mittig, Breite 560) und Zahl 0.

`lexiconView.ts` (Phaser-frei): `buildLexiconPages(seenCards: readonly string[], knownCards, pageSize = 6)` → `{ pages: Array<Array<{ id; titleKey; topic }>>, total }`; filtert unbekannte IDs; `clampPage(page, pages)`. Unit-Tests: 0, 1, 6, 7 und 14 Karten, unbekannte ID, Reihenfolge.

*Pfad:* Die Zeilen der Lebenswerte-Leiste haben 50 statt 56 (Höhe der Leiste 3 × 50 + 2 × 2 + 6 = 160 laut `lifeValuesBar.ts`, also `top + 130–290`). Neue Zeile „Lexikon · {{count}} Karten“ (36, 640 × 100, Rand in Akzentfarbe) bei `top + 300–400`, 10 Abstand nach oben. Pfadbereich ab `top + 420`; die oberste Stationsmitte liegt bei `top + 520`, die unterste bei 1160. Stationsabstand ≈ 160, im Vorschau-Modus (alles +48, unten 1160) ≈ 148. Der pulsierende Ring (Radius ≈ 96) der obersten Station beginnt damit bei `top + 424`, also ≥ 24 unter der Lexikon-Zeile; in der Vorschau liegt der Ring der Nachbarstation 320 seitlich versetzt. Der Test-Hook meldet dafür die Flächen `lexicon:row` und `ring:<stationId>` (Rechteck des Rings in Ruhelage); `expectLayoutOk` prüft: Ring schneidet weder `lexicon:row` noch einen anderen Ring noch einen anderen Stationskreis, Stationen samt Titel und Sternen liegen im Spielfeld. Zählung über i18next-Plural (`path.lexicon_one`/`_other`) mit `buildLexiconPages(...).total` (nur bekannte Karten, Annahme 14).

**9. Test-Hook (nur lesend, weiterhin nur Kopien)**

Erweiterung von `VQuestTestState` (`scene: 'start' | 'path' | 'play' | 'lexicon'`):
```ts
play?: {
  phase: 'playing' | 'card' | 'result' | 'error';
  stationId: string; placeholder: boolean;
  input?: { levelId: string; lifeValues: LifeValues };
  cardIndex?: number;
};
card?: { id: string; isNew: boolean; of: number; index: number; title: string; source: string } | null;
result?: { stars: Stars; titleKey: string; lifeValueRows: …; unlockedStationId: string | null; bestKept: boolean } | null;
lexicon?: { total: number; page: number; pages: number; entries: string[] };
pathLexiconCount?: number;   // Zahl auf der Schaltfläche des Pfads, identisch zu lexicon.total
```
- Ziel-IDs neu: `placeholder:try`, `placeholder:option:<3|2|1|0>`, `card:next`, `result:again`, `result:continue`, `lexicon:open`, `lexicon:entry:<id>`, `lexicon:prev`, `lexicon:next`, `card:close`, `error:back`.
- Flächen neu: `card`, `result`, `placeholder`, `lexicon:row` (Schaltfläche auf dem Pfad), `ring:<stationId>`, `lexicon:entry:<id>` (Zeilen im Lexikon).
- `save.seenCards` erscheint mit im veröffentlichten Spielstand (Typ `GameState`, bleibt serialisierbar).
- Playwright-Hilfen: `playPlaceholder(page, stars)` (öffnet Overlay, tippt „Rahmen ausprobieren“, wählt den Knopf), `continueAfterCards(page)`.

**10. Texte in `locales/de.json` (Vorschläge, Ton laut `CLAUDE.md`)**

| Schlüssel | Text |
| --- | --- |
| `path.lexicon_one` / `path.lexicon_other` | Lexikon · {{count}} Karte / Lexikon · {{count}} Karten |
| `overlay.tryFrame` | Rahmen ausprobieren |
| `placeholder.notice` | Platzhalter: nur ein Test des Rahmens, kein echtes Spiel |
| `placeholder.choose` | Wie soll der Test ausgehen? |
| `placeholder.option_3` / `_2` / `_1` / `_0` | 3 ★ · fehlerfrei / 2 ★ · ein Fehler / 1 ★ · zwei Fehler / 0 ★ · drei Fehler |
| `placeholder.values` | Ausgangslage: Beziehungen {{relationships}} · Budget {{budget}} · Gelassenheit {{serenity}} |
| `card.heading` | Wissenskarte |
| `card.new` / `card.known` | Neu im Lexikon / Schon im Lexikon |
| `card.source` | Quelle: {{title}} |
| `card.progress` | Karte {{index}} von {{total}} |
| `card.next` / `card.toResult` / `card.close` | Weiter / Zum Ergebnis / Alles klar |
| `topics.product` / `nutrition` / `environment` / `animals` / `practice` | Produktwissen / Ernährung & Nährstoffe / Umwelt & Klima / Tiere / Praxistipps |
| `result.title_3` | Das hat richtig Spaß gemacht! |
| `result.title_2` | Schön gelöst! |
| `result.title_1` | Geschafft, und es geht weiter! |
| `result.title_0` | Das war noch nichts, aber der nächste Versuch kommt bestimmt. |
| `result.bestKept` | Dein Bestwert bleibt bei {{count}} ★. |
| `result.unlocked` | Neu offen: {{title}} |
| `result.valueRow` | {{label}} {{delta}} → {{value}} |
| `result.noChange` | Deine Lebenswerte bleiben, wie sie sind. |
| `result.again` / `result.continue` | Nochmal / Weiter |
| `play.error` | Das hat leider nicht geklappt. Dein Spielstand ist unverändert. |
| `play.errorBack` | Zurück zum Pfad |
| `lexicon.title` | Lexikon |
| `lexicon.count_one` / `_other` | {{count}} Karte / {{count}} Karten |
| `lexicon.empty` | Hier landen die Karten, die du unterwegs entdeckst. Noch ist alles ein weißes Blatt! |
| `lexicon.page` | Seite {{page}} von {{pages}} |
| `lexicon.prev` / `lexicon.next` | ‹ Zurück / Weiter › |
| `cards.<id>.title` / `.text` | je Karte, siehe Entscheidung 11 |

Das Minuszeichen bei Verlusten ist ein echtes „−“ (U+2212), die Zahl wird mit `Intl.NumberFormat(…, { signDisplay: 'exceptZero' })` formatiert, damit kein Vorzeichen im Code steht.
Ein Unit-Test löst alle neuen Schlüssel einmal mit `createI18n({ onMissingKey: throw })` auf, Platzhalter inklusive.

**11. Beispielkarten und Faktencheck**

Bis zu drei Karten unter `src/content/data/cards/`: `whey-is-milk.json`, `vegan-label.json` und optional `b12-supplement.json` (Schema: `id`, `topic`, `titleKey`, `textKey`, `source`). Die Tabelle mit Themen, Aussagerichtung und geöffneten Quellen steht in proposal.md, Annahme 10. Die ursprünglich vorgeschlagene DGE-FAQ-Adresse liefert 404 und entfällt; die Verbraucherzentrale-Adresse zu `vegan-label` leitet um. **URL und Titel stammen immer aus der vom Entwickler tatsächlich geöffneten, finalen Seite.** Die Karte `whey-is-milk` sagt nur, was die Seite trägt (Molkenprotein ist tierisches Eiweiß aus der Käseherstellung), nicht „Molkenpulver ist nicht vegan“.

Ablauf in diesem Change (Tasks Gruppe 2):
1. Entwickler öffnet jede URL, liest die relevante Stelle, formuliert Titel und Text (≤ 40 Wörter) eng an der Quelle, trägt das echte Abrufdatum ein.
2. Gibt die Quelle die geplante Aussage nicht her (etwa für B12 keine belegbare DGE-Seite), wird die Karte **ersetzt oder gestrichen, nicht umformuliert**; zwei gültige Karten genügen. `PLACEHOLDER_CARD_IDS` und die Tests ziehen mit und dürfen nicht an genau drei Karten hängen.
3. Inhalts-Agent (`vq-inhalt`) öffnet die Quellen erneut unabhängig, prüft Ton und Tierleid-Regel und trägt jede Karte in `docs/faktencheck.md` ein (Datum, Change `minigame-framework`, ID, Aussage gekürzt, Quelle, Urteil).
4. Die PR-Beschreibung listet die Karten mit Wortlaut für die Sammelliste; **Meilenstein Faktencheck:** Der PO überfliegt sie.

Hinweis zur B12-Karte: Die DGE hat ihre Position 2024 geändert (Ernährungs Umschau 7/2024). Als Quelle kommt nur die aktuelle Fassung infrage; der Faktentext trägt nur, was die geöffnete Stelle wörtlich hergibt, der Hinweis auf ärztliche Beratung ist ein Spielhinweis, keine Quellenaussage. Jede Zahl, die nicht in der Quelle steht, entfällt.

## Risks / Trade-offs

- [Wischgeste überspringt Einträge ohne Nutzergeste] → Alle `pushState`-Aufrufe synchron im Tipp (Entscheidung 6); neu betroffen sind `replaceState` bei „Rahmen ausprobieren“, Lexikon, Karte und der Start eines Minispiels. Die echte Geste auf Spiel, Ergebnis und Lexikon prüft der PO bei der Abnahme; das Abnahme-Issue nennt sie.
- [`history.back()` bei „Weiter“ ist asynchron] → gleiche Sperre und gleiches Zeitlimit wie beim Overlay; E2E „Doppeltes Tippen auf Weiter“ belegt, dass nicht die Stufenwahl erscheint.
- [Karte mit langem Quellentitel sprengt die Karte] → Layouttest läuft über alle Karten und den längsten Titel im Smartphone-Viewport; Text wird gekürzt, nicht die Schrift verkleinert.
- [Fakten falsch oder Quelle trägt die Aussage nicht] → Quelle wird geöffnet statt aus Erinnerung zitiert, Aussagen eng an der Quelle, zweiter unabhängiger Blick durch den Inhalts-Agenten, Sammelliste für den PO. Im Zweifel Aussage weglassen.
- [Platzhalter wird für ein echtes Spiel gehalten] → nur in der Vorschau, mit Dauer-Hinweis im Spiel, nicht in der Registry; Test belegt, dass er ohne `?vorschau` nirgends erscheint.
- [Spielstand mit neuem Feld wird von einem alten Tab überschrieben] → Verlust gesehener Karten möglich, nie von Sternen oder Lebenswerten; bewusst akzeptiert (Entscheidung 3).
- [Lexikon-Zeile verengt den Pfad] → Layout-Tests mit und ohne Vorschau in 375 × 635; Rückfall siehe Entscheidung 8.
- [Playwright ist Chromium, der PO nutzt Safari] → wie bei `level-path`; Gefühl und Wischgeste nimmt der PO live ab.

## Migration Plan

Spielstandformat bleibt Version 1, `seenCards` optional: bestehende Spielstände laden unverändert. Bestehende Tests mit festem Zustand `{ characters: {} }` werden im selben Change angepasst. Rollback ist ein Revert des PRs; ein bereits gespeichertes `seenCards` wird von älteren Ständen ignoriert.

## Open Questions

Keine, die eine Produktentscheidung des PO brauchen. Ob die B12-Karte eine belegbare Quelle bekommt, entscheiden Entwickler und Inhalts-Agent beim Öffnen der Quelle (Entscheidung 11); sonst entfällt sie.
