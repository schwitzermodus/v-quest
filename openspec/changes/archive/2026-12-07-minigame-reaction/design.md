# Design

## Context

Motivation: siehe proposal.md, Abschnitt Why. Anforderungen: Spec `minigame-reaction` und die Änderungen an `minigame-interface`, `level-path-view`, `preview-mode`, `game-content`, `content-validation`.

Stand nach `minigame-framework`:
- `src/minigames`: `types.ts` (`MinigameInput { characterId, level, lifeValues }`, `MinigameResult`, `MinigameModule`), `host.ts` (`MinigameHost { scene, ui, area, addLabel, addButton, finish }`), `registry.ts` (leer), `result.ts`, `placeholder.ts`.
- `src/scenes/PlayScene.ts`: Kopfzeile 120 Spielpixel mit Zurück-Schaltfläche links, `area` darunter bis 1280; Phasen `playing → card → result | error`; `finish` wird genau einmal je Runde ausgewertet (`src/ui/playFlow.ts`), „Nochmal“ ruft `module.start` erneut. Abbruch per Zurück verbucht nichts.
- `PathScene.onStationTap` → `resolveStationAction(level, getMinigame, { open })` → `play | comingSoon | locked`. Vorschau-Overlay (`comingSoonOverlay.ts`) mit Knöpfen 0–3 ★ und „Rahmen ausprobieren“ (`navigation.open(…, { replace: true })`).
- `navigation.effectiveRoute`: `play` ohne registriertes Minispiel → Pfad; Overlay-Einträge werden nur auf „Station offen“ geprüft.
- Phaser-Konfiguration: `fps.smoothStep: false`, `activePointers: 2`, Skalierung FIT auf 720 × 1280.
- Inhaltsprüfung (`scripts/content/validateContent.ts`) prüft Schemas, jeden Schlüssel `*Key` gegen `de.json` und jedes Feld `cardId` gegen die Karten, rekursiv.
- Wächter-Test `tests/unit/minigames-guardrails.test.ts` liest nur Dateien direkt in `src/minigames/`.

## Goals / Non-Goals

**Goals:**
- Alle Spielregeln (Ablauf, Geld, Treffer, Ende, Sterne, Lebenswerte, Karten, Wirkung der Lebenswerte) liegen in einer Phaser-freien Zustandsmaschine mit simulierter Zeit und sind vollständig per Vitest belegt.
- Ein Reaktions-Level ist reine Daten; der Code kennt keine Produktnamen.
- E2E-Tests spielen eine Runde deterministisch durch, ohne schreibenden Test-Hook und ohne für Spielende sichtbare Spuren.

**Non-Goals:**
- Kein allgemeiner Pause-Dienst im Rahmen, keine Sounds, keine Sprites, keine Partikel.
- Keine Änderung an Ergebnis-Screen, Karten, Lexikon, Spielkern oder Spielstandformat.

## Decisions

**1. Aufteilung in Regeln und Darstellung**

```
src/minigames/reaction/random.ts    mulberry32(seed) → () => [0, 1); Phaser-frei
src/minigames/reaction/rules.ts     Zustandsmaschine (Entscheidung 3); Phaser-frei
src/minigames/reaction/index.ts     reactionMinigame: MinigameModule (Phaser über host.scene)
src/minigames/reaction/productView.ts  Kärtchen zeichnen (Packungsformen), Phaser
src/seed.ts                         readSeed(search) und nextSeed(): Startwert aus der Adresse oder zufällig
```
`index.ts` hält keine Spielregel: Es ruft je Bild `advance(state, dt)`, bei Eingabe `tap(state, x, y)`, zeichnet nach dem Zustand und reicht bei Phase `over` nach dem Banner `toResult(state)` an `host.finish`.
*Alternative:* Regeln direkt in Phaser-Objekten (Tweens, Arcade-Physik). Schneller geschrieben, aber nicht ohne Browser testbar und nicht deterministisch.

**2. Leveldaten (`jonas-01.json`, Schema-Erweiterung)**

```json
"reaction": {
  "goal": 15,
  "durationSeconds": 75,
  "baseMoney": 20,
  "tempoIncreasePercent": 20,
  "products": [
    { "id": "oat-drink", "nameKey": "products.oat-drink", "vegan": true, "price": 2, "shape": "bottle", "color": "#8EC9E8" }
  ]
}
```
- Schema: `reaction` als Objekt mit `additionalProperties: false`; `goal` 1–30, `durationSeconds` 30–120, `baseMoney` 1–99, `tempoIncreasePercent` 0–50 (ganze Zahl), `products[].cardId` als ID-Muster (die Inhaltsprüfung löst Feldnamen `cardId` bereits auf). Es gibt bewusst kein Feld für eine Karte bei durchgerutschten Produkten, `products` 2–40 Einträge mit `id` (ID-Muster), `nameKey`, `vegan` (boolean), `price` (ganze Zahl 1–9), `shape` (Enum `bottle | block | box | can | tub | wedge | bag | round | pack`), `color` (`^#[0-9A-F]{6}$`). Im `if/then` des Schemas: `mechanic = reaction` ⇒ `reaction` Pflicht; sonst `reaction: false`.
- `validateContent` ergänzt: eindeutige Produkt-IDs, mindestens ein veganes und ein nicht veganes Produkt, Zwilling gleicher Form und Farbe für jedes nicht vegane Produkt, jeder Preis eines nicht veganen Produkts auch bei einem veganen (Spec `content-validation`).
- `LevelData` bekommt `reaction?: ReactionLevelData` (Typen in `src/content/types.ts`, Meta-Test gleicht `PRODUCT_SHAPES` mit dem Schema ab wie bei `MECHANICS`).

Produkte (Spielpreise sind Fantasiepreise, Annahme 6; Farben je Zwillingspaar gleich):

| ID | Name (`products.<id>`) | vegan | € | Form | Farbe | Karte |
| --- | --- | --- | --- | --- | --- | --- |
| `cow-milk` | Kuhmilch | nein | 1 | bottle | #8EC9E8 | – |
| `oat-drink` | Haferdrink | ja | 2 | bottle | #8EC9E8 | – |
| `butter` | Butter | nein | 2 | block | #F3E3A0 | – |
| `tofu` | Tofu | ja | 2 | block | #F3E3A0 | – |
| `eggs` | Eier | nein | 2 | box | #F2A65A | – |
| `oats` | Haferflocken | ja | 1 | box | #F2A65A | – |
| `gouda` | Gouda | nein | 4 | wedge | #F7C948 | – |
| `vegan-cheese` | Veganer Käse | ja | 4 | wedge | #F7C948 | – |
| `whey` | Whey-Pulver | nein | 4 | tub | #9B8FD1 | `whey-is-milk` |
| `pea-protein` | Erbsen-Protein | ja | 4 | tub | #9B8FD1 | – |
| `vegan-sausages` | Vegane Würstchen | ja | 4 | pack | #E8998D | – |
| `lentils` | Linsen | ja | 1 | bag | #C98B5B | – |
| `rice` | Reis | ja | 1 | bag | #E9E4D4 | – |
| `potatoes` | Kartoffeln | ja | 2 | bag | #B9935A | – |
| `chickpeas` | Kichererbsen | ja | 1 | can | #D9B26F | – |
| `onions` | Zwiebeln | ja | 1 | round | #D9A066 | – |
| `carrots` | Karotten | ja | 1 | round | #F28C38 | – |

Preise: nicht vegan 1, 2, 4 €; vegan 1, 2, 4 € (keine Preisstufe nur bei nicht veganen Produkten). Neun vegane Produkte kosten höchstens 2 € (Durchschnitt ≈ 1,33 €), drei kosten 4 €. Äpfel sind gestrichen (mögliche Überzüge E 901/E 904). Streicht der Inhalts-Agent ein Produkt, entfällt die Zeile; fällt dabei ein Zwilling weg, entfällt auch das zugehörige nicht vegane Produkt (die Prüfung aus `content-validation` erzwingt das).

**3. Regeln als Zustandsmaschine (`rules.ts`)**

```ts
interface ReactionConfig { goal; durationMs; speed; spawnIntervalMs; money; tempoIncrease; products; lanes: readonly number[]; field: { left: 0; right: 720 }; card: { width: 230; height: 170 } }
createConfig(level: LevelData, lifeValues: LifeValues): ReactionConfig
createRound(config, seed): ReactionState                    // phase 'intro'
start(state): ReactionState                                  // 'intro' → 'running'
advance(state, dtMs): { state; events: ReactionEvent[] }     // nur in 'running', dt auf 100 begrenzt
tap(state, x, y): { state; event: 'cart' | 'notVegan' | 'noMoney' | 'none' }
pause(state) / resume(state)                                 // 'running' ↔ 'paused'
toResult(state): MinigameResult                              // nur in 'over'
```
Zustand (unveränderlich, jede Funktion liefert eine Kopie): `phase: 'intro' | 'running' | 'paused' | 'over'`, `elapsedMs`, `moneyLeft`, `inCart`, `mistakes`, `missed`, `failedPurchases`, `mistakeCardIds` (Reihenfolge des ersten Fehlgriffs, ohne Wiederholung), `items: Array<{ key; productId; lane; x; state: 'shelf' | 'taken' | 'rejected' }>`, `nextSpawnMs`, `spawnCount`, `lastLane`, `endReason: 'goal' | 'time' | 'money' | null`, `rng`-Zustand (Zahl).

Werte (Mechanik-Konstanten in `rules.ts`, Level-Werte aus den Daten):
- Grundtempo 170 Spielpixel/s, Grundtakt 1400 ms. Faktor `f = 1.1 − 0.2 × serenity / 100`, Steigerung `g(t) = 1 + tempoIncrease × elapsedMs / durationMs` (Wocheneinkauf 0,2); `speed(t) = 170 × f × g(t)`, Takt `1400 / (f × g(t))`. Alle Produkte haben zu jeder Zeit dasselbe Tempo; der Abstand auf einem Boden ist beim Erscheinen ≥ 2 × 238 = 476 > 230 und wächst danach nur (keine Überlappung, weil nie derselbe Boden zweimal hintereinander). Die Steigerung hängt an der Spielzeit und steht damit in der Pause still.
- `money = baseMoney + floor(budget / 10)`.
- Erstes Produkt bei `elapsedMs = 0` mit linker Kante bei x = 720 (gerade außerhalb, sichtbar im ersten Bild durch Bewegung). Produktwahl: mit Wahrscheinlichkeit 0,65 (Mechanik-Konstante) ein zufälliges veganes, sonst ein zufälliges nicht veganes Produkt; Boden zufällig unter den zwei Böden ≠ `lastLane`. Alles über `random.ts`.
- `advance`: `dt = min(dtMs, 100)`; Zeit, Bewegung `x −= speed × dt / 1000`, Spawns bei Erreichen von `nextSpawnMs` (mehrere in einem Schritt möglich, je mit korrekter Startposition), Verlassen links (`x + width < 0`): veganes, nicht genommenes Produkt → `missed += 1` (nur Zähler für den Hook, ohne Wirkung auf Sterne, Lebenswerte oder Karten). Danach Ende prüfen: `inCart ≥ goal` → `goal`; sonst `elapsedMs ≥ durationMs` → `time`; sonst `moneyLeft < minVeganPrice` → `money`.
- `tap`: nur in `running`; Treffer = oberstes Produkt mit `state = 'shelf'`, dessen Kärtchenfläche (230 × 170, ≥ 100 × 100) den Punkt enthält und im Spielfeld liegt. Vegan und bezahlbar → `taken`, Geld −, `inCart + 1`, sofort Ende prüfen (Liste voll geht vor Geld). Vegan, nicht bezahlbar → bleibt `shelf`, `failedPurchases + 1`, Ereignis `noMoney`. Nicht vegan → `rejected` (bleibt sichtbar, nicht mehr antippbar), `mistakes + 1`, Karte merken.
- `toResult`: Punkte `p = inCart − 2 × mistakes`; Sterne `p ≥ goal → 3`, `p ≥ ceil(2/3 × goal) → 2`, `p ≥ ceil(1/3 × goal) → 1`, sonst 0 (bei 15: 15/10/5). Lebenswerte nach Spec (Budget zuerst −5 bei `failedPurchases > 0`, sonst +5 bei voller Liste und `moneyLeft ≥ 3`; Gelassenheit +5 bei voller Liste ohne Fehlgriff, −5 bei `mistakes ≥ 3` oder `endReason = 'time'`). Änderungen 0 werden weggelassen. Karten: genau `mistakeCardIds`.
- Alle Zahlen außer den Leveldaten stehen als benannte Konstanten in `rules.ts` und im README.
- **`rules.ts` importiert zur Laufzeit nichts aus `src/content`** (dort steht `import.meta.glob`, das in Node ohne Vite nicht läuft), nur `import type`. Die Leveldaten kommen als Parameter herein. So können Vitest und Playwright-Tests (`findSeed`) die Regeln in Node laufen lassen; ein Unit-Test prüft das am Quelltext.
- Rechnung Rundenlänge: passende Produkte (vegan, ≤ 2 €) ≈ 0,65 × 9/12 ≈ 0,49 je Takt; 15 Treffer brauchen ≈ 31 Takte ≈ 40 s (mit Steigerung etwas weniger) plus ≈ 4 s Laufweg ⇒ fehlerfreier, kluger Lauf ≈ 45 s, normale Läufe 50–75 s, also im GDD-Fenster. Wer jedes vegane Produkt nimmt, stößt ans Geld (15 × ≈ 1,9 € ≈ 29 € > 25 €).

*Alternative:* Sterne nach Zeit statt nach Treffern. Belohnt Hektik und ist bei verschiedenen Tempi (Gelassenheit) unfair; die Liste ist für alle gleich.

**4. Startwert (`MinigameInput.seed`, `src/seed.ts`)**

- `MinigameInput` bekommt `readonly seed: number` (ganze Zahl 0 … 2³² − 1). `PlayScene.startRound` setzt ihn je Runde: `readSeed(location.search) ?? nextSeed()`. `readSeed` akzeptiert nur `^\d+$` im Bereich; sonst `null`. `nextSeed` nutzt `crypto.getRandomValues` (Rückfall `Math.random`), ausschließlich in `src/seed.ts`, nicht unter `src/minigames`.
- Der Wächter-Test wird rekursiv und verbietet unter `src/minigames/**` zusätzlich `Math.random` (Spec `minigame-interface`). Der Platzhalter ignoriert den Startwert.
- *Alternative:* Zeitsteuerung per `page.clock` in Playwright. Fälscht `requestAnimationFrame` und `performance`, wechselwirkt aber mit Phasers Schleife und den Tipp-Rückmeldungen der übrigen Tests; der Startwert allein reicht, weil die Tests Positionen aus dem Hook lesen.

**5. Darstellung und Layout (Spielpixel, `top` = 0 bzw. 48 in der Vorschau, `area.y = top + 120`)**

Relativ zu `area.y` (Fläche mindestens 1112 hoch, auch in der Vorschau):
- Kopfleiste 10–110: Zeit-Pille links (x 20–250, Restzeit „Zeit 0:42“), Geld-Pille (x 262–492, „Geld 23 €“), Schaltfläche „Pause“ rechts (x 510–700, 190 × 100, Ziel `reaction:pause`).
- Regal 130–730: drei Böden, Kärtchen-Mittelpunkte bei 230, 430, 630; je Boden eine Regallinie (Farbe `COLORS.path`) unter dem Kärtchen. Kärtchen 230 × 170, weiß, Radius 24, Rand 4 in Produktfarbe; oben links Packungsform (≈ 44 hoch) in Produktfarbe, oben rechts Preis (32, fett, „2 €“); darunter Name (32, normal, Umbruch 206, höchstens 2 Zeilen). Längster Name „Vegane Würstchen“ → „Vegane“ / „Würstchen“.
- Hinweiszeile 745–825 (32, mittig, Umbruch 680, höchstens 2 Zeilen, 1,6 s sichtbar, neuer Hinweis ersetzt den alten).
- Wagen 840–1100: einfacher gezeichneter Einkaufswagen (Korb als Trapez, zwei Räder) mittig, darin „Im Wagen: 3 von 15“ (32, fett). Genommene Produkte fliegen in 280 ms zum Wagen und verschwinden; abgelehnte wackeln (±8 px, 240 ms), bleiben grau überblendet (Alpha 0,5) im Regal und ziehen weiter.
- Einführung: Stationstitel (44, fett), Regeltext (32, Umbruch 600), Schaltfläche „Los geht’s!“ (400 × 100, Ziel `reaction:start`).
- Pause: halbtransparente Fläche über dem Regal, Tafel 560 breit mit „Kurze Pause“ (44, fett), Satz (32) und „Weiter“ (320 × 100, Ziel `reaction:resume`). Produkte sind in der Pause keine Ziele.
- Abschluss-Banner: Pille (44, fett) mittig über dem Regal, 1000 ms, danach `host.finish`.
- Packungsformen werden mit `Graphics` gezeichnet (Rechtecke, Kreise, Dreiecke), keine Texturen, keine Emojis. Keine Tiere.
- Umbruch der Namen nur an Leerzeichen oder Bindestrich: Phaser-Umbruch ohne `useAdvancedWrap` (der bricht lange Wörter mitten im Wort). Wörter, die allein breiter als 206 sind, bekommen in `de.json` einen Bindestrich bzw. festen Zeilenumbruch („Hafer-flocken“ ist zu vermeiden; zuerst prüfen, ob „Haferflocken“, „Kichererbsen“ und „Erbsen-Protein“ in 206 passen, sonst „Kicher-erbsen“ als festes `
`). Der Layouttest prüft, dass jede Zeile eines Namens an einer Wortgrenze, einem Bindestrich oder einem festen Umbruch endet.
- Lesbarkeit wird über `expectLayoutOk` geprüft (Entscheidung 7). Passt ein Name nicht in zwei Zeilen, wird er in `de.json` gekürzt oder mit Bindestrich getrennt, nie die Schrift verkleinert.

**6. Eingabe, Zeit und Pause (`index.ts`)**

- Eingabe: `scene.input.on('pointerdown')` → `tap(state, pointer.x, pointer.y)` (Spielkoordinaten, gilt für Maus und Touch, zwei Finger). Ein Wisch, der auf einem Produkt beginnt, ist damit schon genommen; `pointermove` wird nicht ausgewertet (Annahme 10). Schaltflächen (Start, Pause, Weiter) laufen über `host.addButton`/`makeTappable` mit Hüpf-Rückmeldung; Produkte geben ihre Rückmeldung über Flug bzw. Wackeln.
- Zeit: `scene.events.on('update', (_, delta) => advance(state, delta))`; `advance` begrenzt auf 100 ms (Spec „Spielzeit nach echter Zeit“).
- Automatische Pause: `scene.game.events` `Phaser.Core.Events.HIDDEN` und `BLUR` → `pause(state)`, nur in `running`. `VISIBLE`/`FOCUS` setzen nicht fort. Phaser hält seine Schleife im Hintergrund ohnehin an; die eigene Begrenzung schützt zusätzlich. Abmelden in `destroy()`.
- Abbruch: unverändert über den Rahmen (Zurück → `requestBack('play')`, `destroy()` räumt Listener und Tweens ab). Nach `over` werden Eingaben ignoriert; `finish` wird genau einmal aufgerufen, auch wenn das Banner-Zeitglied nach einem Abbruch noch feuern würde (Prüfung auf zerstörten Zustand).

**7. Test-Hook**

- `MinigameHost` bekommt `publish(state: MinigameHookState)`; `PlayScene` legt das als `play.minigame` in den Hook (`HookData`-geprüft, nur Kopien). Unter `src/minigames` gibt es weiter keinen Import von `testHook` oder `session`.
- Inhalt: `{ kind: 'reaction', phase, seed, elapsedMs, durationMs, moneyLeft, inCart, goal, mistakes, missed, failedPurchases, endReason, speed, publishedAt, items: [{ key, productId, vegan, price, x, y, width, height, state }] }` mit `publishedAt = performance.now()`. Gemeldet bei jedem Ereignis und in `running` gedrosselt alle 100 ms Spielzeit (nicht jedes Bild, wegen `structuredClone`).
- Ziele im Hook: `reaction:start`, `reaction:pause`, `reaction:resume`; Produkte sind keine `targets` (sie bewegen sich), sondern stehen unter `items`. Dass ihre Tippfläche (230 × 170) mindestens 100 × 100 ist, belegt ein Unit-Test an den Konstanten von `rules.ts`.
- Texte und Flächen der Kärtchen: Bei jeder gedrosselten Meldung werden Kärtchen-Flächen (`items[].x/y/width/height`) mitgeführt. Name und Preis eines Kärtchens erscheinen in `texts`/`textInfo` und seine Fläche unter `containers` (`product:<key>`) **nur, solange das Kärtchen im Zustand `shelf` oder `rejected` ist, ganz im Feld 0–720 liegt und keine Pause-Tafel es verdeckt**; teilweise sichtbare, verdeckte und gerade in den Wagen fliegende (`taken`) Kärtchen melden keine Texte. In der Pause meldet der Hook nur die Tafel und Kopfleiste, nicht die verdeckten Kärtchen. `SceneUi` bekommt dafür eine Möglichkeit, Texte eines Containers ein- und auszublenden (`setTextsReported(container, boolean)`), die `index.ts` bei jeder Meldung setzt.
- Messzeitpunkt für Layouttests: Jede Hook-Meldung ist ein in sich stimmiger Schnappschuss (Texte, Kärtchen-Flächen und Kopfleiste im selben Bild erfasst). `expectLayoutOk` prüft daher während der laufenden Runde den jeweils letzten Schnappschuss; die Bewegung zwischen Meldung und Auslesen spielt keine Rolle, und es gibt nur Texte ganz sichtbarer Kärtchen. Der Test sammelt Schnappschüsse, bis jede Produkt-ID mindestens einmal ganz sichtbar gemessen wurde. Pause-Tafel, Einführung und Abschluss-Banner werden bei stehender Runde gemessen; in der Pause gelten nur Tafel und Kopfleiste als sichtbar, nie Tafel und verdeckte Kärtchen gemeinsam.
- Playwright-Helfer in `tests/e2e/helpers.ts`: `startReaction(page, { seed, preview? })` (Pfad → Station 1 bzw. Overlay → „Spiel starten“ → „Los geht’s!“) und `waitForReactionPhase` entstehen mit Task 4.2. `tapProduct(page, key)` rechnet in `page.evaluate` die Lage aus `x − speed × (performance.now() − publishedAt + vorhalt) / 1000`, wobei `vorhalt` die zuletzt gemessene Dauer zwischen Rechnung und Ankunft des Tipps ist (Start 30 ms); es tippt nur, wenn das Kärtchen danach noch ganz im Feld liegt, prüft über den Hook (`inCart`, `mistakes` bzw. `failedPurchases` oder `state` des Produkts), ob der Tipp wirkte, und wiederholt einmal, solange das Kärtchen ganz sichtbar ist. `playReactionBot(page, { tapWhey?: boolean; maxPrice: number; maxItems?: number })` tippt jedes passende Produkt, sobald es ganz sichtbar ist.
- Testauswahl des Startwerts: `findSeed(predicate)` importiert `rules.ts` (Phaser-frei, ohne Laufzeit-Import aus `src/content`, siehe Entscheidung 3) und die Leveldaten als JSON, simuliert Runden samt Bot-Strategie und liefert den ersten passenden Startwert ab 1, z. B. „Whey-Pulver unter den ersten 6 Produkten“ oder „Bot ≤ 2 € füllt die Liste in ≤ 60 s mit ≥ 5 € Rest, auch wenn er zwei zufällig gewählte passende Produkte verpasst“ (Spielraum für E2E-Verzögerungen). Die Simulation nutzt immer die Lebenswerte des Tests (neuer Spielstand: 50/50/50; „Wirkung nach einem Versuch“: Budget 55, Gelassenheit 50 aus `seedSave`), weil Geld und Tempo davon abhängen. So hängt kein Test an einer zufällig gewählten Zahl, und die Zusicherung „volle Liste“ ist vorab gerechnet.

**8. Pfad, Vorschau-Overlay und Navigation**

- `resolveStationAction(level, getMinigame, { open, preview })` liefert zusätzlich `'previewPlay'` (offen, registriert, Vorschau). `PathScene` öffnet dafür das Overlay (`view: 'overlay'`), sonst wie bisher.
- `ComingSoonOverlay` bekommt `onPlay?: () => void`. Ist es gesetzt: Titel `overlay.playTitle` statt `comingSoon.title`, statt des Kommt-bald-Satzes die Schaltfläche „Spiel starten“ (480 × 100, Ziel `overlay:play`, gefüllt `COLORS.primary`), danach „Alles klar“ und der Vorschau-Bereich wie bisher. Der Tipp ruft synchron `navigation.open({ view: 'play', characterId, stationId }, SWITCH_DELAY_MS, { replace: true })`. Kartenhöhe in der Vorschau ≈ 54 + 90 + 50 + 50 + 126 + 100 + 24 + 388 + 68 ≈ 950 ≤ 1100.
- `effectiveRoute`: `overlay` einer offenen Station, deren Mechanik registriert ist, ohne Vorschau → `path` (veralteter Eintrag). `NavContext` hat `hasMinigame` und `isPreview` bereits.
- Unit-Tests: `pathView.test.ts` (vier Fälle von `resolveStationAction`), `navigation.test.ts` (veralteter Overlay-Eintrag → Pfad; mit Vorschau bleibt Overlay; „Spiel starten“ ersetzt den Overlay-Eintrag, Tiefe bleibt 2).
- Bestehende E2E-Tests in `level-path.spec.ts`, die im normalen Spiel das Overlay von Station 1 öffnen, nutzen Station 2 mit `seedSave` (Station 1: 1 Stern). Vorschau-Tests (`preview.spec.ts`, `framework.spec.ts`, `lexicon.spec.ts`, `sizes.spec.ts`) bleiben bei Station 1, weil die Vorschau dort weiter ein Overlay zeigt.

**9. Abbruch, Fokus und E2E-Zeitlimits**

- E2E-Läufe bis zum Rundenende dauern 45–75 s Echtzeit. Diese Tests setzen `test.setTimeout(180_000)` und Wartezeiten bis 120 s; alle anderen bleiben beim Standard. **Vollständige Läufe nur im Projekt `mobil-hochkant` (Touch)**; im Projekt `desktop` (Maus) laufen Rauchtests (Start, Kauf per Klick, Fehlgriff per Klick, Pause, Abbruch), damit die Laufzeit der CI begrenzt bleibt. `--repeat-each` wird nur einmalig lokal zur Flacker-Prüfung genutzt, nicht in der CI. Seiten-Hintergrund wird im Test durch Überschreiben von `document.hidden`/`visibilityState` und `document.dispatchEvent(new Event('visibilitychange'))` nachgestellt, Fokusverlust durch `window.dispatchEvent(new Event('blur'))`. Phaser reagiert auf beide Ereignisse.
- „Nochmal“ mit festgelegten Werten: `seedSave` mit Jonas Budget 55 (Spielgeld 25 €), Lauf mit Startwert aus `findSeed` und Bot nur ≤ 2 € bis zur vollen Liste mit ≥ 5 € Rest in ≤ 60 s (von `findSeed` mit Budget 55 und Gelassenheit 50 simuliert zugesichert) → Budget +5 → 60 → „Nochmal“ zeigt „26 €“.

**10. Texte in `locales/de.json` (Vorschläge, Ton laut `CLAUDE.md`)**

| Schlüssel | Text |
| --- | --- |
| `reaction.intro` | Jonas’ Liste: {{goal}} vegane Sachen. Tipp sie an, dann landen sie im Wagen. Alles andere bleibt im Regal. Dein Geld: {{money}} €. |
| `reaction.start` | Los geht’s! |
| `reaction.time` | Zeit {{time}} |
| `reaction.money` | Geld {{money}} € |
| `reaction.price` | {{price}} € |
| `reaction.pause` | Pause |
| `reaction.pausedTitle` | Kurze Pause |
| `reaction.pausedText` | Der Einkaufswagen wartet geduldig auf dich. |
| `reaction.resume` | Weiter |
| `reaction.cart` | Im Wagen: {{count}} von {{goal}} |
| `reaction.notVegan` | Huch, {{product}}: nicht vegan. Ab zurück ins Regal! |
| `reaction.noMoney` | Dafür reicht das Geld nicht mehr. |
| `reaction.endGoal` | Liste komplett! |
| `reaction.endTime` | Zeit um! |
| `reaction.endMoney` | Das Geld ist alle! |
| `overlay.playTitle` | Bereit? |
| `overlay.play` | Spiel starten |
| `products.<id>` | Namen laut Tabelle in Entscheidung 2 |

Die Zeit wird als `m:ss` aus Zahlen gebildet (`{{time}}`), keine Wörter im Code. Ein Unit-Test löst jeden neuen Schlüssel mit `createI18n({ onMissingKey: throw })` auf.

**11. Faktencheck der Produktliste**

Es gibt keine neue Wissenskarte. Die Zuordnung vegan/nicht vegan ist trotzdem eine Sachaussage: Der Inhalts-Agent prüft jede Zeile der Tabelle (Entscheidung 2) ausdrücklich, auch auf Überzugsmittel, Zusatzstoffe tierischen Ursprungs oder übliche tierische Zutaten (Zwiebeln, Karotten, Kartoffeln, Reis, Linsen, Haferflocken, Kichererbsen, Tofu, Haferdrink, Erbsen-Protein), streicht unklare Produkte und trägt eine Zeile „Produktliste Wocheneinkauf (`jonas-01`)“ in `docs/faktencheck.md` ein (Whey als Milchbestandteil über die vorhandene Quelle von `whey-is-milk`; die übrigen Zuordnungen sind Grundnahrungsmittel bzw. tragen „vegan“ im Namen). Durchgerutschte Produkte lösen keine Karte aus; `vegan-label` bleibt Level 2 vorbehalten.

## Risks / Trade-offs

- [Bewegte Ziele in E2E-Tests treffen daneben] → Lage wird zum Tippzeitpunkt aus Hook-Zeitstempel und Tempo hochgerechnet; Kärtchen sind 230 × 170, eine Verzögerung von 50 ms verschiebt nur ≈ 9 Spielpixel. Der Bot tippt nur Produkte, die ganz sichtbar sind.
- [Lange E2E-Läufe unter Last] → Großzügige Zeitlimits (180 s je Lauf-Test), nur wenige vollständige Läufe (fehlerfrei, Whey), nur im Touch-Projekt; alles andere bricht früh ab oder prüft Zwischenstände.
- [Hook-Meldungen kosten Leistung am Handy] → gedrosselt auf 100 ms, nur Kopien kleiner Objekte.
- [Zu leicht oder zu schwer] → Werte stehen in den Leveldaten bzw. als benannte Konstanten; Balancing nach dem Playtest ist ausdrücklich offen (GDD).
- [Fokusverlust am Desktop pausiert oft, etwa beim Klick in die Adresszeile] → gewollt sicherer Fall; Weiter ist ein Tipp.
- [Abweichung Vorschau/normal an Station 1] → In der Vorschau ein Tipp mehr („Spiel starten“). Der PO testet das normale Verhalten über den normalen Link (Abnahme-Schritte).
- [Safari am iPhone ruckelt mit vielen Graphics-Objekten] → höchstens ≈ 5 Kärtchen gleichzeitig; Kärtchen werden einmal gezeichnet und nur verschoben, nicht neu gezeichnet. Abnahme am echten iPhone.
- [Text auf Kärtchen passt unter Linux-CI anders als auf dem iPhone] → Layouttest läuft in CI mit Rückfallschrift; Namen haben Luft (Umbruch 206 bei 230 Breite).

## Migration Plan

Keine Datenmigration: Spielstandformat unverändert. Bestehende Spielstände mit Sternen an Station 1 bleiben gültig. Rollback ist ein Revert des PRs; Station 1 zeigt dann wieder „Kommt bald!“.
