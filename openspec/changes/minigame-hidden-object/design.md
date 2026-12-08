# Design

## Context

Motivation: siehe proposal.md, Abschnitt Why. Anforderungen: Spec `minigame-hidden-object` und die Deltas zu `minigame-interface`, `level-path-view`, `preview-mode`, `game-content`, `content-validation`, `knowledge-cards`.

Stand nach `minigame-reaction`:
- `src/minigames/types.ts`: `MinigameInput { characterId, level, lifeValues, seed }`, `MinigameResult`, `MinigameModule`. `host.ts`: `MinigameHost { scene, ui, area, addLabel, addButton, finish, publish }`; `MinigameHookState = ReactionHookState`.
- `src/minigames/reaction/`: `random.ts` (mulberry32, `nextRandom`), `rules.ts` (Zustandsmaschine, nur `import type` aus `src/content`, enthält `formatClock`), `index.ts` (Phaser; lokale Helfer `addButton`, `pill`, Pause-Tafel, Banner, Auto-Pause über `Phaser.Core.Events.HIDDEN/BLUR`), `productView.ts`.
- `registry.ts` kennt nur `reaction`. `resolveStationAction`, `effectiveRoute` und das Vorschau-Overlay („Bereit?“/„Spiel starten“) arbeiten generisch über `getMinigame` und brauchen für Station 2 keine Codeänderung.
- `jonas-02.json`: Mechanik `hidden-object`, Bereich Einkaufen & Kochen, betrifft nur Gelassenheit.
- Wächter-Test liest `src/minigames/**` rekursiv (kein `session`, kein Speicher, kein `Math.random`); die Lint-Regel gegen Literaltexte gilt für `src/minigames/**`.
- `PlayScene`: Spielfläche ab `top + 120`, mindestens 1112 Spielpixel hoch (Vorschau), Seed je Runde aus `readSeed(location.search) ?? nextSeed()`.
- Viele E2E-Tests öffnen das „Kommt bald!“-Overlay an Station 2 (`level-path.spec.ts`, `framework.spec.ts`, `preview.spec.ts`, `sizes.spec.ts`).
- CI „Prüfen und bauen“ braucht ≈ 13–14 min von 30; neue E2E müssen kurz sein.

## Goals / Non-Goals

**Goals:**
- Alle Regeln (Reihenfolge, Antippen, Blättern, Aufdecken, Bedenkzeit, Ende, Sterne, Gelassenheit, Karten) in einer Phaser-freien Zustandsmaschine mit simulierter Zeit, vollständig per Vitest belegt.
- Ein Such-Level ist reine Daten; der Code kennt keine Zutatennamen.
- Lesbarkeit am iPhone im Hochformat ist Pflicht und per Größentest jeder Liste belegt.
- E2E ohne lange Wartezeiten: Felder stehen still, ein Bot tippt nach Hook.

**Non-Goals:**
- Kein Pause-Dienst im Rahmen, keine Sounds, keine Sprites.
- Keine Änderung an Spielkern, Ergebnis-Screen, Lexikon oder Spielstandformat; keine Verhaltensänderung des Wocheneinkaufs.

## Decisions

**1. Aufteilung und gemeinsame Bausteine**

```
src/minigames/shared/random.ts      nextRandom, mulberry32, shuffle(state, items) (Phaser-frei)
src/minigames/shared/clock.ts       formatClock(seconds) → "m:ss" (Phaser-frei)
src/minigames/shared/text.ts        breakAtHyphens(name) (aus reaction/productView.ts verschoben, Phaser-frei)
src/minigames/shared/roundUi.ts     addRoundButton, drawPill, showPausePanel, showEndBanner, bindAutoPause (Phaser)
src/minigames/reaction/random.ts    re-exportiert shared/random (Tests und reactionSim bleiben gültig)
src/minigames/reaction/rules.ts     re-exportiert formatClock aus shared/clock
src/minigames/reaction/productView.ts importiert breakAtHyphens aus shared/text (Re-Export für bestehende Tests)
src/minigames/reaction/index.ts     nutzt roundUi statt lokaler Helfer; Maße, Farben, Texte, IDs unverändert
src/minigames/hiddenObject/rules.ts Zustandsmaschine (Entscheidung 4), nur `import type` aus src/content
src/minigames/hiddenObject/labelView.ts Etikett und Felder zeichnen (Phaser)
src/minigames/hiddenObject/index.ts hiddenObjectMinigame: MinigameModule
```
`showPausePanel(host, parent, { rect, dimAlpha, … })` bekommt Fläche und Deckkraft als Parameter; `roundUi` kennt keine Spielwerte. Die Werte des Wocheneinkaufs (Pause-Fläche Alpha 0,45, Farben, Tafelmaße, Banner-Dauer 1000 ms) bleiben **benannte Konstanten in `reaction/index.ts`** und werden übergeben; das Kleingedruckte übergibt Alpha 1 (deckend) über dem Etikett. `bindAutoPause(scene, onAutoPause)` meldet `HIDDEN`/`BLUR` an und liefert eine Abmeldefunktion für `destroy()`. Ein Unit-Test mit Attrappen-Szene (zeichnet nur auf) belegt: `showPausePanel` mit Alpha 0,45 bzw. 1, Klicksperre der Fläche, und dass nach der Abmeldung von `bindAutoPause` kein Aufruf mehr ankommt. Dieser Umbau ist ein eigener grüner Zwischenstand vor dem neuen Spiel (Task 2.2).
`breakAtHyphens` wird gemeinsam: Phaser bricht ohne `useAdvancedWrap` nur an Leerzeichen um; ist ein Wort breiter als die Umbruchbreite (etwa „Sonnenblumen-Lecithin“ ≈ 336 px bei 32 px), setzt der Rückfall nach dem Bindestrich einen festen Umbruch – genau wie beim Wocheneinkauf.
*Alternative:* Helfer kopieren. Schneller, aber zwei Pause-Tafeln würden auseinanderlaufen; die Reaction-Proposal hat gemeinsame Teile ausdrücklich für das zweite Minispiel mit Zeitdruck vorgesehen. Ein Pause-Dienst im Rahmen bleibt Non-Goal, weil die Pause-Logik (was steht still, was ist verdeckt) je Spiel verschieden ist.

**2. Leveldaten (`jonas-02.json`, Schema-Erweiterung)**

```json
"hiddenObject": {
  "baseSeconds": 60,
  "ingredients": [
    { "id": "gelatine", "nameKey": "ingredients.gelatine", "animal": true, "cardId": "gelatine" },
    { "id": "pectin", "nameKey": "ingredients.pectin", "animal": false }
  ],
  "lists": [
    { "id": "fruit-gums", "nameKey": "ingredientLists.fruit-gums", "ingredients": ["apple-puree", "corn-starch", "gelatine", "pectin", "beeswax", "carnauba-wax"] }
  ]
}
```
- Schema: `hiddenObject` mit `additionalProperties: false`; `baseSeconds` ganze Zahl 30–120; `ingredients` 2–60 Einträge (`id` ID-Muster, `nameKey`, `animal` boolean, optional `cardId` ID-Muster); `lists` 1–10 Einträge (`id`, `nameKey`, `ingredients`: 3–8 IDs, `uniqueItems`). Feldname `ingredients` in Listen ist eine ID-Liste; der Test „Schemas erlauben keinen Freitext“ akzeptiert sie über das ID-Muster. Im `allOf` des Schemas ein zweites `if/then`: `mechanic = hidden-object` ⇒ `hiddenObject` Pflicht; sonst `hiddenObject: false`.
- `validateContent` ergänzt: eindeutige Zutaten- und Listen-IDs, Listen verweisen nur auf bekannte Zutaten, jede Zutat kommt vor, mindestens eine tierische und eine nicht tierische Zutat, `cardId` nur bei `animal: true` (Spec `content-validation`). `cardId` und `*Key` prüft die vorhandene rekursive Prüfung bereits.
- Typen in `src/content/types.ts`: `HiddenObjectLevelData`, `HiddenObjectIngredient`, `HiddenObjectList`; `LevelData.hiddenObject?`.

**3. Inhalt: nur eindeutige Zutaten (Entscheidung zu mehrdeutigen Zutaten)**

„Nicht tierisch“ statt „pflanzlich“: Unter den Zutaten ist auch Meersalz (Mineral). Spiel, Hinweise, Daten (`animal: false`) und Specs sprechen deshalb von „nicht tierisch“.

Mehrdeutige Zutaten (Herkunft je nach Hersteller tierisch oder nicht: Mono- und Diglyceride E 471, „Aroma“, Vitamin D3, „Lecithin“ ohne Pflanzenangabe, Glycerin, Magnesiumstearat; Zucker wegen möglicher Filtration mit Knochenkohle außerhalb der EU) **kommen nicht vor**. Gründe: (a) Ein Suchspiel mit „richtig/falsch“ wäre bei ihnen unfair, gleich wie man es wertet. (b) Ein dritter Zustand „unklar, nachfragen“ bräuchte eine eigene Bedienung (zweite Tippart oder Auswahl) und eigene Wertung; das macht das Spiel am Handy schwerer und den Change größer. (c) Die Botschaft „Das Zutatenverzeichnis verrät nicht alles“ bleibt bei der vorhandenen Karte `vegan-label` (Station 1 bzw. spätere Level) und steckt hier in der Karte `gelatine`.

**Säfte und Wein fehlen bewusst.** Die Karte `gelatine` sagt (belegt), dass Gelatine beim Klären von Saft oder Wein helfen kann, ohne im Zutatenverzeichnis zu stehen. Ein Saft als „nicht tierisch“-Feld würde dieser Karte widersprechen und wäre streng genommen mehrdeutig. Deshalb: „Apfelmark“ statt „Fruchtsaft“, „Rote Bete“ statt „Rote-Bete-Saft“; der Satz in der Karte bleibt, weil er gerade das Thema „Kleingedrucktes“ trifft. Ein Unit-Test (Wortliste „saft“, „Wein“) hält die Leitlinie.

**Haferdrink:** Wie im Faktencheck von `jonas-01` gemeint ist der Grundtyp aus Hafer und Wasser; angereicherte Haferdrinks können zugesetzte Vitamine unklarer Herkunft enthalten (VZ „Vegetarische und vegane Lebensmittel erkennen“: Herkunft zugesetzter Vitamine muss nicht angegeben werden). Der Inhalts-Agent übernimmt diesen Hinweis in den Eintrag; streicht er Haferdrink, ersetzt „Hafer“ ihn im Pudding.

Zutatenkatalog (Namen in `ingredients.<id>`; Belege vom Produkt-Agenten am 2026-12-08 geöffnet):

| ID | Name | tierisch | Karte | Beleg |
| --- | --- | --- | --- | --- |
| `gelatine` | Gelatine | ja | `gelatine` | VZ „Vegetarische und vegane Lebensmittel erkennen“: Gelatine „wird aus dem Bindegewebe von Tieren gewonnen“ |
| `beeswax` | Bienenwachs | ja | `glazing-agents` | VZ Hamburg „Trennmittel: untrennbar von Lebensmitteln?“: aus Waben von Bienenstöcken, „Bienenwachs enthält tierische Bestandteile“ |
| `shellac` | Schellack | ja | `glazing-agents` | VZ Hamburg, ebd.: aus Ausscheidungen von Schildläusen, enthält tierische Bestandteile; VZ NRW „Vegan oder tierisch? Woraus bestehen Vitaminkapseln?“: aus Ausscheidungen der Lackschildlaus |
| `carmine` | Karmin | ja | `carmine` | VZ Hamburg „Farbstoffe in Lebensmitteln“: E 120 „aus Schildläusen gewonnen“; VZ „Vegetarische und vegane Lebensmittel erkennen“ |
| `whey-powder` | Molkenpulver | ja | `whey-is-milk` | VZ „Whey-Protein“: Molke bleibt bei der Käseherstellung zurück (Milch) |
| `lactose` | Laktose | ja | `lactose` | VZ NRW „Vitaminkapseln“: „Laktose, also Milchzucker“; „Da dieser aus Molke gewonnen wird, ist er nicht vegan.“ |
| `cocoa-butter` | Kakaobutter | nein | – | Name nennt die Pflanze (Kakao), wie bei `jonas-01`. Ergänzend vzbv „Rein pflanzliche Produkte dürfen nicht ‚Tofubutter‘ … heißen“ (EuGH C-422/16): „Butter“ ist Milcherzeugnissen vorbehalten, außer bei Bezeichnungen im Ausnahmeverzeichnis; VZ Niedersachsen „Pflanzliche Produktbezeichnungen“ nennt „Kakao- oder Erdnussbutter“ als zulässige Ausnahme. Diese Quellen belegen die **Zulässigkeit des Namens**, nicht die Zusammensetzung. |
| `peanut-butter` | Erdnussbutter | nein | – | wie Kakaobutter (Name nennt Erdnuss) |
| `coconut-milk` | Kokosmilch | nein | – | Name nennt die Kokosnuss; vzbv (EuGH): „Milch“ ist Milch tierischen Ursprungs vorbehalten, außer Ausnahmen; VZ Niedersachsen: „Kokosmilch“ zulässig aufgrund einer Ausnahmeregelung (nur Zulässigkeit des Namens) |
| `sunflower-lecithin` | Sonnenblumen-Lecithin | nein | – | VZ NRW „Vitaminkapseln“: „Lecithin aus Soja oder Sonnenblumen“; Name nennt ausdrücklich die Pflanze |
| `carnauba-wax` | Carnaubawachs | nein | – | VZ NRW „Vitaminkapseln“: vegane Ersatzstoffe sind „Carnaubawachs (E 903)“ … |
| `pectin` | Pektin | nein | – | VZ Hamburg „Verdickungsmittel“: „Keiner der Stoffe enthält tierische Bestandteile“ – gilt für die Bio-zugelassenen Verdickungsmittel; dass E 440 darunter ist, prüft der Faktencheck |
| `agar-agar` | Agar-Agar | nein | – | ebd.; Agar-Agar „vor allem als Ersatzstoff für Gelatine genutzt“ (Zugehörigkeit zur Bio-Liste prüft der Faktencheck) |
| `sea-salt` | Meersalz | nein | – | Mineral, Grundprodukt |
| übrige | Apfelmark, Maisstärke, Kakaomasse, Haselnüsse, Reismehl, Haferdrink, Himbeeren, Rote Bete, Datteln, Haferflocken, Kartoffeln, Sonnenblumenöl, Paprikapulver, Kichererbsen, Tomaten, Currypulver, Reis | nein | – | Grundprodukte, Name nennt die Pflanze (wie Produktliste `jonas-01`) |

Listen (Namen in `ingredientLists.<id>`; fiktive Produkte, Reihenfolge erfunden):

| ID | Name | Zutaten (tierische fett) |
| --- | --- | --- |
| `fruit-gums` | Fruchtgummi Regenbogen | Apfelmark, Maisstärke, **Gelatine**, Pektin, **Bienenwachs**, Carnaubawachs |
| `choco-drops` | Schoko-Knusperkugeln | Kakaomasse, Kakaobutter, Haselnüsse, Reismehl, **Schellack** |
| `raspberry-pudding` | Himbeer-Pudding | Haferdrink, Maisstärke, Himbeeren, Agar-Agar, **Karmin**, Rote Bete |
| `protein-bar` | Proteinriegel Powerpaket | Datteln, Haferflocken, **Molkenpulver**, Erdnussbutter, Sonnenblumen-Lecithin, Meersalz |
| `paprika-chips` | Paprika-Chips Knusperwelle | Kartoffeln, Sonnenblumenöl, Paprikapulver, **Laktose**, Meersalz |
| `coconut-curry` | Kokos-Curry Sonntagstopf | Kichererbsen, Kokosmilch, Tomaten, Currypulver, Reis, Meersalz |

T = 6. Jede tierische Zutat hat einen nicht tierischen „Klingt-ähnlich“-Gegenpart (Gelatine/Pektin/Agar-Agar, Bienenwachs/Carnaubawachs, Karmin/Rote Bete, Molkenpulver/Erdnussbutter, Laktose/Kokosmilch). Streicht der Inhalts-Agent eine Zutat, ändern sich nur Daten, Tabelle und die Szenarien aus `game-content`.

Neue Karten (Thema `product`, Texte in `cards.<id>.title/.text`, je eine Quelle, abgerufen am Tag der Umsetzung nach erneutem Öffnen):

| ID | Titel | Text (≤ 40 Wörter) | Quelle |
| --- | --- | --- | --- |
| `gelatine` | Gelatine kommt vom Tier | Gelatine wird aus dem Bindegewebe von Tieren gewonnen. Beim Klären von Saft oder Wein kann sie sogar mithelfen, ohne im Zutatenverzeichnis zu stehen. Kleingedruckt ist eben nicht immer alles gedruckt. | https://www.verbraucherzentrale.de/wissen/lebensmittel/gesund-ernaehren/vegetarische-und-vegane-lebensmittel-erkennen-worauf-muss-ich-achten-68457 („Vegetarische und vegane Lebensmittel erkennen: Worauf muss ich achten?“) |
| `glazing-agents` | Glanz mit Herkunft | Bienenwachs (E 901) wird aus Bienenwaben gewonnen, Schellack (E 904) aus Ausscheidungen von Schildläusen. Beide stecken oft in glänzenden Überzügen, etwa auf Süßigkeiten, Nüssen oder Kaffeebohnen. | https://www.vzhh.de/themen/lebensmittel-ernaehrung/zusatzstoffe-e-nummern/trennmittel-untrennbar-von-lebensmitteln („Trennmittel: untrennbar von Lebensmitteln?“, Verbraucherzentrale Hamburg) |
| `carmine` | Karmin färbt rot | Der rote Farbstoff Karmin (E 120) wird aus Schildläusen gewonnen. Er steckt zum Beispiel in Bonbons, Marmelade, Softdrinks oder Pudding. Die meisten anderen Farbstoffe enthalten keine tierischen Bestandteile. | https://www.vzhh.de/themen/lebensmittel-ernaehrung/zusatzstoffe-e-nummern/farbstoffe-lebensmitteln-das-wird-uns-zu-bunt („Farbstoffe in Lebensmitteln – das wird uns zu bunt!“, Verbraucherzentrale Hamburg) |
| `lactose` | Laktose ist Milchzucker | Laktose heißt auf Deutsch Milchzucker. Sie wird aus Molke gewonnen und ist deshalb nicht vegan. Früher steckte sie zum Beispiel oft in Tabletten. | https://www.verbraucherzentrale.nrw/wissen/lebensmittel/nahrungsergaenzungsmittel/vegan-oder-tierisch-woraus-bestehen-vitamintabletten-54944 („Vegan oder tierisch? Woraus bestehen Vitaminkapseln?“, Verbraucherzentrale NRW) |


Bewusst nicht in Karten: das Mitverarbeiten lebender Läuse bei Schellack (Leitplanke kein Tierleid), Gesundheitsbewertungen von Zusatzstoffen, Rinder-/Schweineherkunft der Gelatine.

**4. Regeln als Zustandsmaschine (`hiddenObject/rules.ts`)**

```ts
createConfig(level: LevelData, lifeValues: LifeValues): HiddenObjectConfig   // wirft ohne Block
createRound(config, seed): HiddenObjectState          // phase 'intro', Reihenfolge per shuffle(seed)
start(state) / pause(state) / resume(state)
advance(state, dtMs): { state; events }                // 'running': Zeit (dt ≤ 100); 'reveal': Aufdeckzeit (dt ≤ 100), danach nächste Liste oder Ende
tapIngredient(state, index): { state; event: 'found' | 'notAnimal' | 'none' }
nextList(state): { state; event: 'next' | 'reveal' | 'end' | 'none' }
toResult(state): MinigameResult                        // nur in 'over'
```
- Zustand: `phase: 'intro' | 'running' | 'reveal' | 'paused' | 'over'`, `elapsedMs`, `durationMs`, `order: string[]` (Listen-IDs), `listIndex`, `marks: Record<chipIndex, 'open' | 'found' | 'notAnimal' | 'missed'>` der aktuellen Liste, `hint: 'found' | 'notAnimal' | 'missed' | null` (Art des stehenden Hinweises) mit `hintIngredientIds`, `found`, `mistakes`, `missed`, `missedCardIds` (Reihenfolge des ersten Übersehens, ohne Wiederholung), `revealLeftMs`, `endReason: 'done' | 'time' | null`, `total` (T).
- Konstanten: `SECONDS_PER_SERENITY_STEP = 3`, `SERENITY_STEP = 10`, `REVEAL_MS = 1500`, `MAX_STEP_MS = 100`, `LIFE_VALUE_STEP = 5`, `MANY_ERRORS = 3`, `MAX_MISTAKES_FOR_BONUS = 1`, `CHIP_WIDTH = 320`, `CHIP_HEIGHT = 110`, `CHIP_GAP_X = 20`, `CHIP_GAP_Y = 15`, `CHIP_COLUMNS = [190, 530]` (Mitten), `CHIP_WRAP = 280`.
- `durationMs = (baseSeconds + 3 × floor(serenity / 10)) × 1000`.
- `nextList`: nur in `running`. Offene tierische Felder → `missed`, `missed += n`, Karten merken; gibt es welche, `phase = 'reveal'`, `revealLeftMs = 1500`, sonst sofort nächste Liste bzw. Ende `done` (letzte Liste). Nach `reveal` dasselbe.
- `advance` in `running`: `elapsedMs += min(dt, 100)`; bei `elapsedMs ≥ durationMs` → offene tierische Felder der aktuellen Liste als `missed` (mit Karten), `endReason = 'time'`, `phase = 'over'` (kein Aufdecken; das Banner „Zeit um!“ folgt). In `reveal` läuft nur `revealLeftMs`.
- `tapIngredient`: nur in `running`, nur offene Felder; tierisch → `found`, `found + 1`, `hint = found`; nicht tierisch → `notAnimal`, `mistakes + 1`, `hint = notAnimal`. `nextList` setzt `hint = missed` beim Aufdecken bzw. `null` auf der neuen Liste. Der Hinweis steht also bis zum nächsten Tipp oder Blättern, nicht nach Zeit (robust für E2E und für langsame Leser).
- `toResult`: `p = found − mistakes`; Sterne `p ≥ T → 3`, `p ≥ ceil(2T/3) → 2`, `p ≥ ceil(T/3) → 1`, sonst 0. Gelassenheit +5 bei `endReason = 'done' && missed = 0 && mistakes ≤ 1`, −5 bei `endReason = 'time' || mistakes + missed ≥ 3`, sonst weglassen. Karten = `missedCardIds`.
- Rechnung Rundenlänge: 6 Listen mit 5–6 Feldern, Lesen ≈ 6–10 s je Liste ⇒ 40–60 s Bedenkzeit verbraucht; mit Einführung (≈ 10 s), Aufdecken (je 1,5 s) und Banner ≈ 1–1,5 min; bei Gelassenheit 0 (60 s) wird es spürbar knapp, nie unmöglich.
- *Alternative:* Zahl der tierischen Zutaten je Liste anzeigen und automatisch weiterblättern. Leichter, aber dann verrät die Anzeige die Liste ohne tierische Zutat, und „genau hinschauen“ wird zum Abzählen.
- *Alternative:* Markieren und erst beim Blättern auswerten (Umschalten möglich). Näher am echten Lesen, aber unsichtbare Rückmeldung pro Tipp, eine zweite Tippart (Abwählen) und schwerer testbar; sofortige Rückmeldung ist am Handy klarer und lehrt sofort.

**5. Darstellung und Layout (Spielpixel relativ zu `area.y`; Fläche ≥ 1112 hoch)**

- Kopfleiste 10–110: Zeit-Pille (x 20–250, „Zeit 1:15“), Listen-Pille (x 262–492, „Liste 2 von 6“), „Pause“ (x 510–700, 190 × 100, Ziel `hidden:pause`) – gleiche Maße wie im Wocheneinkauf über `roundUi`.
- Etikett 130–830 (x 20–700, weiß, Radius 28, Rand `COLORS.cardMutedBorder`): Produktname ab 150 (44, fett, Umbruch 640, höchstens 2 Zeilen, Container `hidden:label`), „Zutaten:“ bei 270 (32, `textMuted`), Felder-Raster ab 330: zwei Spalten mit Mitten x 190 und 530, Feld 320 × 110 (Spalten 30–350 und 370–690, Lücke 20), Reihenabstand 15; Reihe r bei y = 330 + r × 125 (höchstens 4 Reihen, letzte endet bei 815). Feld: Radius 24, Füllung weiß, Rand 4 in `COLORS.cardMutedBorder`, Name mittig (32, normal, Umbruch 280, ohne `useAdvancedWrap`, höchstens 2 Zeilen; ist der Text danach breiter als 280, Rückfall `breakAtHyphens` aus `shared/text.ts`). Ziel-ID `hidden:chip:<index>` über `makeTappable` (Hüpf-Rückmeldung, ganze Feldfläche).
- Zustände: gefunden = Füllung `COLORS.primary`, weißer Text, gezeichneter Haken (Graphics) oben rechts; nicht tierisch angetippt = Wackeln (±8 px, `WOBBLE_MS = 240`), Alpha 0,5, grau; übersehen = Füllung hell-orange, Rand `COLORS.accentValue`. Offene Felder sehen alle gleich aus (Spec „Gleiche Felder“): `labelView` bekommt je Feld nur Name und Zustand, nie `animal`; ein Unit-Test belegt, dass die Zeichenparameter offener Felder für „Gelatine“ und „Pektin“ bis auf den Namen gleich sind.
- Hinweiszeile 845–935 (32, fett, Umbruch 680, höchstens 2 Zeilen); steht bis zum nächsten Tipp bzw. Blättern (Zustand `hint`).
- „Nächste Liste ›“ bzw. „Fertig!“ bei 950–1050 (440 × 100, mittig, `COLORS.primary`, Ziel `hidden:next`); während des Aufdeckens deaktiviert.
- Einführung: Stationstitel (44, fett), Regeltext (32, Umbruch 600), „Los geht’s!“ (400 × 100, Ziel `hidden:start`).
- Pause: **deckende** Fläche über dem Etikett (130–830) in Hintergrundfarbe, darauf die Tafel „Kurze Pause“ (560 breit, wie Wocheneinkauf) mit „Weiter“ (Ziel `hidden:resume`). Felder sind keine Ziele (`setEnabled(false)`), „Nächste Liste ›“ ebenfalls nicht.
- Abschluss-Banner über dem Etikett, 1000 ms, danach genau ein `host.finish`.
- Umbruch nur an Leerzeichen/Bindestrich; zu lange Wörter bekommen in `de.json` einen Bindestrich („Sonnenblumen-Lecithin“), und `breakAtHyphens` bricht danach um, nie kleinere Schrift. Rechnung: 280 px bei 32 px normal ≈ 17 Zeichen je Zeile; längste Namen „Sonnenblumen-Lecithin“ (2 Zeilen), „Paprika-Chips Knusperwelle“ (Produktname, 44 fett, 640 breit → 1–2 Zeilen).
- Ein Unit-Test rechnet für jede Liste die Rasterhöhe (≤ 4 Reihen bei ≤ 8 Zutaten) und belegt, dass die letzte Reihe im Etikett liegt; die tatsächliche Textbreite belegt der Größentest (Task 6.3).

**6. Eingabe, Zeit, Pause, Abbruch (`hiddenObject/index.ts`)**

- Felder und Schaltflächen über `makeTappable` (Maus und Touch gleich, Doppeltipp durch Zustand abgefangen). Kein `pointerdown`-Treffertest nötig, weil nichts sich bewegt.
- Zeit: `scene.events.on('update', (_, delta) => advance(state, delta))`; Hook-Meldung bei jedem Ereignis und in `running` spätestens alle 100 ms Spielzeit (gedrosselt wie beim Wocheneinkauf).
- Auto-Pause über `bindAutoPause` nur in `running`; `reveal`, `intro`, `over` pausieren nicht.
- Abbruch unverändert über den Rahmen; `destroy()` meldet Listener ab, räumt Tweens, Timer und Container; `finish` genau einmal.

**7. Test-Hook**

- `MinigameHookState = ReactionHookState | HiddenObjectHookState` (Unterscheidung über `kind`). E2E-Helfer `reactionState` prüft `kind === 'reaction'`.
- `HiddenObjectHookState`: `{ kind: 'hidden-object', phase, seed, elapsedMs, durationMs, listIndex, listCount, listId, found, mistakes, missed, total, endReason, hint, publishedAt, chips: [{ index, ingredientId, animal, x, y, width, height, state }] }`. In `paused` und `over` ist `chips` leer und Etikett-Texte werden nicht gemeldet (`setTextsReported('hidden:label', false)` bzw. Felder-Container).
- Ziele: `hidden:start`, `hidden:pause`, `hidden:resume`, `hidden:next`, `hidden:chip:<index>`. Alles steht still, daher sind Layout-Schnappschüsse stabil; trotzdem misst der Test erst nach einer Meldung mit passender `listIndex` und `phase` (atomarer Schnappschuss, Lehre aus `minigame-reaction`), nach einem Fehlgriff zusätzlich erst bei `publishedAt ≥ Tippzeit + WOBBLE_MS` (Wackeln vorbei, Feld steht). Größentests säen Gelassenheit 100 (90 s Bedenkzeit), damit sechs Listen samt Messung sicher in die Zeit passen.
- Playwright-Helfer in `tests/e2e/helpers.ts`: `startHiddenObject(page, { preview?, seed? })`, `waitForHiddenPhase`, `playHiddenBot(page, { skip?: string[]; tapNotAnimal?: string[] })` (tippt je Liste die als tierisch gemeldeten Felder außer `skip`, dazu Felder aus `tapNotAnimal`, wartet je Tipp auf den passenden `hint`, dann `hidden:next`, wartet Aufdecken ab).

**8. Pfad, Vorschau, Umzug der „Kommt bald!“-Beispiele**

- Keine Codeänderung an `resolveStationAction`, `effectiveRoute` oder Overlay: Sobald `hidden-object` registriert ist, startet Station 2 direkt bzw. zeigt in der Vorschau „Bereit?“. `pathView.test.ts` bekommt Fälle für Station 2; `navigation.test.ts` bekommt eine eigene Attrappe mit `hasMinigame` für `jonas-02` (die bestehende Attrappe bleibt, ihre Fälle mit Station 2 als Station ohne Minispiel bleiben gültig). `tests/unit/placeholder.test.ts` erwartet heute `getMinigame('hidden-object')` als `undefined` und wird auf eine Mechanik ohne Minispiel (`puzzle`) umgestellt.
- E2E-Tests, die ohne Vorschau das „Kommt bald!“-Overlay an Station 2 öffnen, nutzen Station 3 mit `seedSave({ 'jonas-01': 1, 'jonas-02': 1 })`: `level-path.spec.ts` („Kommt bald!“-Overlay, Vorwärts zum Overlay, Overlay schließen), `framework.spec.ts` (Zeilen mit `openOverlay(page, 'jonas-02')`), `preview.spec.ts` („Normale Adresse …“, „Ohne Vorschau …“), `sizes.spec.ts` (Overlay ohne Vorschau). Erwartete Texte: „Kuchen ohne Ei“, „Puzzle & Kombinieren“.

**9. Texte in `locales/de.json` (Vorschläge, Ton laut `CLAUDE.md`)**

| Schlüssel | Text |
| --- | --- |
| `hiddenObject.intro` | Jonas liest das Kleingedruckte: Tipp auf jede tierische Zutat. Ist eine Liste fertig, blätterst du weiter. {{lists}} Listen, {{time}} Bedenkzeit. |
| `hiddenObject.start` | Los geht’s! |
| `hiddenObject.time` | Zeit {{time}} |
| `hiddenObject.list` | Liste {{index}} von {{count}} |
| `hiddenObject.ingredients` | Zutaten: |
| `hiddenObject.next` | Nächste Liste › |
| `hiddenObject.finish` | Fertig! |
| `hiddenObject.found` | Gut entdeckt: {{ingredient}} ist tierisch. |
| `hiddenObject.notAnimal` | {{ingredient}} ist nicht tierisch. Genau hinschauen lohnt sich. |
| `hiddenObject.missed` | Übersehen: {{ingredients}} |
| `hiddenObject.separator` | „, “ (Trenner für `{{ingredients}}`) |
| `hiddenObject.pause` / `pausedTitle` / `resume` | Pause / Kurze Pause / Weiter |
| `hiddenObject.pausedText` | Die Zutatenliste läuft nicht weg. |
| `hiddenObject.endDone` | Alles gelesen! |
| `hiddenObject.endTime` | Zeit um! |
| `ingredients.<id>`, `ingredientLists.<id>` | Namen laut Tabellen in Entscheidung 3 |
| `cards.gelatine|glazing-agents|carmine|lactose.title/.text` | laut Tabelle in Entscheidung 3 |

`{{ingredients}}` wird aus Namen mit dem Trenner `hiddenObject.separator` verbunden (kein Zeichen im Code). Die Bedenkzeit `{{time}}` als `m:ss` über `formatClock`. Ein Unit-Test löst jeden neuen Schlüssel mit `onMissingKey: throw` auf.

**10. E2E schlank halten (CI-Budget)**

- Kein Test wartet die Bedenkzeit ab; Zeitablauf, Ruckler und Aufdeckzeit belegen Unit-Tests mit simulierter Zeit. Die Uhr-Anzeige nach 10 s und „Pause und Weiter“ nutzen höchstens ≈ 12 s Echtzeit.
- Volle Läufe (Bot, ≈ 10–15 s) nur im Projekt `mobil-hochkant`; im Projekt `desktop` ein Rauchtest per Maus (Start, ein Fund, ein Fehlgriff, Zurück). Größentests nur `mobil-hochkant`. Erwarteter Zuwachs der CI-Laufzeit: unter 1 min.
- Wartezeiten großzügig (bis 15 s je Phasenwechsel), keine festen `waitForTimeout` für Logik; `test.setTimeout(60_000)` für volle Läufe.

## Risks / Trade-offs

- [Namen passen unter Linux-CI anders als am iPhone] → Rückfallschrift Arial/Liberation Sans ist schmaler; Umbruchbreite 280 bei Feldbreite 320, Rückfall `breakAtHyphens`; zu lange Wörter mit Bindestrich in `de.json`.
- [Fakten kippen beim Faktencheck] → Jede Zutat ist eine Datenzeile; Streichen ändert keine Regeln. Szenarien in `game-content` sagen „sofern der Faktencheck nichts streicht“.
- [Zu leicht, weil Namen wie „Molkenpulver“ sich verraten] → Gewollt für Jonas’ Umstiegsstufe; Stolpersteine (Kakaobutter, Kokosmilch, Carnaubawachs, Pektin) sorgen für Spannung. Balancing nach Playtest.
- [Refactoring der Bausteine verschiebt etwas im Wocheneinkauf] → Werte des Wocheneinkaufs bleiben benannte Konstanten in `reaction/index.ts`; bestehende `reaction.spec.ts` (einmalig `--repeat-each=3`), `sizes.spec.ts`, `reactionRules.test.ts` und `reactionSim.test.ts` müssen als eigener Zwischenstand vor dem neuen Spiel grün sein.
- [Fokusverlust am Desktop pausiert oft] → gewollt sicherer Fall; „Weiter“ ist ein Tipp.
- [Hook-Typ als Vereinigung bricht bestehende Helfer] → `reactionState` prüft `kind`; Typecheck deckt Fehlnutzung auf.

## Migration Plan

Keine Datenmigration; Spielstandformat unverändert. Bestehende Spielstände mit Sternen an Station 2 (nur über die Vorschau möglich, die nicht speichert) entstehen nicht. Rollback ist ein Revert des PRs; Station 2 zeigt dann wieder „Kommt bald!“.
