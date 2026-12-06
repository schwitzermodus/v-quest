# Design

## Context

Motivation: siehe proposal.md, Abschnitt Why. Anforderungen: Specs `stage-select`, `level-path-view`, `life-values-bar`, `preview-mode` und die Änderung an `app-shell`.

Stand nach `content-pipeline`:
- Phaser 4 skaliert ein Spielfeld von 720 × 1280 Spielpixeln per `FIT` (`src/config.ts`). In einem Fenster von 375 × 812 ist der Faktor ≈ 0,52, in der sichtbaren Fläche von Safari mit Leisten (≈ 375 × 635) nur ≈ 0,50.
- Es gibt nur `StartScene`. Sie zeigt Titel, Untertitel und „Bald geht’s los!“ und lässt den Titel bei jedem Tipp über `createTapBounce` (`src/ui/tapBounce.ts`) hüpfen.
- `src/session.ts` erzeugt beim Import eine `GameSession` mit `StorageSaveRepository` bzw. `InMemorySaveRepository`.
- `src/content` liefert Figuren (`getCharacters`, nach Stufe), Level (`getLevel`) und Stationen (`getPathStationIds`).
- `src/core` liefert `isUnlocked`, `getStationStars`, `totalStars`, `MAX_STARS` und `LIFE_VALUE_KEYS`.
- Der Test-Hook `window.__VQUEST__` meldet bisher nur `scene`, `texts` und den beim Start geladenen Spielstand.
- Playwright läuft in den Projekten `mobil-hochkant` (375 × 812, Touch) und `desktop` (1440 × 900). Die Live-Prüfung nach dem Deploy führt dieselben Tests gegen die öffentliche URL aus.
- Die Lint-Regel `no-literal-ui-text` verbietet Texte mit Buchstaben in `add.text`/`setText` unter `src/scenes`, `src/ui` und `src/minigames`.

## Goals / Non-Goals

**Goals:**
- Am iPhone fühlt sich jede Fläche wie ein Knopf an: groß, sofortige Rückmeldung, keine doppelten Auslösungen, kein Tipp ins Leere.
- Logik, die sich ohne Browser testen lässt (Stationszustände, nächste Station, Vorschau-Regeln, Mindestgrößen), liegt Phaser-frei in `src/ui` bzw. `src/preview.ts` und hat Unit-Tests.
- E2E-Tests tippen echt aufs Spielfeld und prüfen Zustände über den Test-Hook; sie laufen unverändert auch gegen die Live-Seite.
- Bausteine wie Tipp-Ziel, Hinweis und Lebenswerte-Leiste sind so geschnitten, dass `minigame-framework` sie wiederverwenden kann.

**Non-Goals:**
- Keine Änderung an `src/core`, am Spielstandformat oder an den Inhaltsdaten.
- Keine Bild-Assets, kein Sound; Formen und Farben werden mit Phaser-Grafik gezeichnet.
- Keine schreibende Testfunktion im veröffentlichten Spiel.
- Kein Szenen-Router für künftige Szenen; Navigation kennt nur Stufenwahl, Pfad und Overlay.

## Decisions

**1. Szenen und Module**

```
src/scenes/StartScene.ts      Stufenwahl (umgebaut), Szenen-Key 'start'
src/scenes/PathScene.ts       Level-Pfad mit Kopfzeile, Leiste, Stationen, Overlay; Key 'path', Daten { characterId }
src/ui/tapTarget.ts           macht ein Phaser-Objekt antippbar (Entscheidung 3)
src/ui/tapGuard.ts            Phaser-frei: Mindest-Tippfläche, Auslösen beim Loslassen, Einmal-Sperre
src/ui/hint.ts                kurzer Hinweis als dunkle Pille in Bildmitte (Breite ≤ 640, Umbruch), fängt keine
                              Tipps ab, ersetzt einen sichtbaren Hinweis, blendet nach 2,5 s aus, verschwindet beim nächsten Tipp
src/ui/lifeValuesBar.ts       Lebenswerte-Leiste als Phaser-Container mit update(values)
src/ui/comingSoonOverlay.ts   „Kommt bald!“-Overlay samt optionaler Vorschau-Knöpfe
src/ui/pathView.ts            Phaser-frei: Ansichtsmodell des Pfads (Entscheidung 2)
src/ui/navigation.ts          Verlauf und Zurück (Entscheidung 6)
src/preview.ts                Phaser-frei: Vorschau erkennen, Vorschau-Ergebnis bauen (Entscheidung 7)
```
Das Overlay ist ein Container in `PathScene`, keine eigene Phaser-Szene. So bleibt die Eingabe-Reihenfolge einfach (Overlay oben, Pfad darunter deaktiviert), und der Pfad muss beim Schließen nicht neu aufgebaut werden.
*Alternative:* Overlay als parallel laufende Szene. Sauberere Trennung, aber zwei Szenen müssten Eingaben und Zustand abstimmen; für ein Overlay mit drei Knöpfen unnötig.

**2. Ansichtsmodell des Pfads (Phaser-frei)**

`buildPathView(stars: StationStars, stationIds: readonly string[], getLevel)` liefert:
```ts
{
  stations: Array<{
    id: string; number: number; titleKey: string; mechanic: Mechanic;
    kind: 'minigame' | 'quiz';
    state: 'open' | 'locked';
    stars: Stars | null;        // null bei gesperrt; bei offen bestes Ergebnis, nicht gespielt = 0
    next: boolean;              // erste offene Station mit < 1 Stern
    affectedLifeValues: readonly LifeValueKey[];
  }>;
  totalStars: number;           // totalStars(stars) nur über Stationen des Pfads
  maxStars: number;             // stationIds.length × MAX_STARS
  nextStationId: string | null; // Ziel des Hinweises bei gesperrten Stationen
}
```
Offen/gesperrt kommt ausschließlich aus `isUnlocked` des Spielkerns, damit Pfad-Anzeige und Verbuchung nie auseinanderlaufen. `PathScene` baut die Anzeige nach jeder Verbuchung aus einem neuen Ansichtsmodell neu auf (fünf Stationen, kein Diffing nötig).

**3. Tipp-Ziele: Rückmeldung beim Aufsetzen, Aktion beim Loslassen**

`makeTappable(scene, object, { id, onTap, minSize = MIN_TAP_SIZE, bounce = true })`:
- setzt eine rechteckige Tippfläche von mindestens `MIN_TAP_SIZE` × `MIN_TAP_SIZE` Spielpixeln (100), zentriert auf das Objekt (Stationskreise haben eine größere Fläche als ihr gezeichneter Kreis);
- startet bei `pointerdown` die bestehende Hüpf-Rückmeldung `createTapBounce` am Element;
- löst `onTap` bei `pointerup` aus, wenn derselbe Zeiger auf demselben Ziel aufgesetzt hat;
- meldet Tippfläche und Rückmeldungszähler an den Test-Hook.

Die einzige Ausnahme vom Hüpfen ist der vollflächige Overlay-Hintergrund (`bounce: false`). Seine Rückmeldung ist das Schließen des Overlays selbst. Er meldet keinen `feedback`-Eintrag.

**Verbindlich: Verlaufseintrag synchron, sichtbarer Wechsel verzögert.** Eine Aktion, die Pfad oder Overlay öffnet, ruft im `pointerup`-Handler sofort und synchron `navigation.push…` auf, also `history.pushState`. So liegt der Verlaufseintrag innerhalb der Nutzergeste. WebKit und Chrome überspringen Einträge ohne Nutzergeste bei Zurück-Taste und Wischgeste; dann würde die Wischgeste das Spiel verlassen. Nur der sichtbare Wechsel (Szenenstart, Overlay einblenden) läuft 120 ms später, damit das Hüpfen sichtbar bleibt. Kein `pushState` in Timern, Tweens oder `popstate`-Handlern.

**Einmal-Sperre:** Eine Wechsel-Aktion sperrt sofort alle Wechsel-Aktionen der Szene (`tapGuard`), bis der Wechsel vollzogen ist. Schließ-Aktionen („Alles klar“, Hintergrund, Zurück-Schaltfläche) sperren bis zum zugehörigen `popstate` oder bis zum direkten Schließen. Gesperrte Ziele hüpfen bei einem Tipp weiter, lösen aber nichts aus. So fühlt sich kein Tipp tot an, und schnelles Doppeltippen löst genau einen Wechsel aus.

Die Phaser-freien Teile (Mindestfläche berechnen, Aufsetzen/Loslassen zuordnen, Einmal-Sperre, „Rückmeldung ja, Auslösen nein“ bei Sperre) liegen in `tapGuard.ts` und haben Unit-Tests.
*Alternative:* Aktion schon bei `pointerdown`. Reagiert minimal schneller, aber der Tipp, der das Overlay öffnet, würde mit seinem `pointerup` sofort auf dem Hintergrund des Overlays landen und es schließen.

**4. Layout (Spielpixel, Hochformat 720 × 1280)**

**Mindestmaße mit Reserve.** Am iPhone in Safari ist die sichtbare Fläche durch die Leisten kleiner als der Bildschirm, im ungünstigen Fall etwa 375 × 635 CSS-Pixel. Das Spielfeld skaliert dann mit Faktor ≈ 0,496. Deshalb gilt:
- `MIN_TAP_SIZE = 100` Spielpixel, das ergibt ≥ 49 CSS-Pixel und damit Reserve über den 44 Punkten aus den iOS-Richtlinien;
- `MIN_FONT_SIZE = 32` Spielpixel, das ergibt ≥ 15,8 CSS-Pixel.

Alle Schriftgrößen unten sind ≥ 32.

Stufenwahl (Elemente von oben nach unten, `top` = 0 bzw. 48 im Vorschau-Modus):
- Titel „V Quest“ bei `top` + 70 (80 px fett). Untertitel ab `top` + 116 (32 px, Umbruch auf höchstens 2 Zeilen, Breite 640). Aufforderung bei `top` + 228 (32 px).
- Fünf Karten 640 breit, Abstand 8, gleichmäßig zwischen `top` + 262 und y = 1270 verteilt. Kartenhöhe ≈ 195, im Vorschau-Modus ≈ 186.
- Aufbau jeder Karte (Innenabstand oben und unten 8; Inhalt 48 + 38 + 2 × 38 = 162 plus Abstände ≈ 178, passt auch im Vorschau-Modus):
  - Links ein Farbkreis Ø 88, senkrecht zentriert, mit dem ersten Buchstaben des Namens aus `de.json`. Textspalte ab x = Kartenrand + 130, Breite 496.
  - Zeile 1: links der Name (40 px fett), rechts bündig eine Plakette (32 px, Pille, Höhe 48). Nicht verfügbare Figuren: grau mit „Bald verfügbar“. Jonas: in Figurenfarbe mit „Los geht’s ›“. Name und Plakette teilen sich Zeile 1 und dürfen sich nicht überlappen; die längste Kombination „Helga“ + „Bald verfügbar“ braucht ≈ 120 + 16 + 260 px.
  - Zeile 2: „Stufe N · Bezeichnung“ (32 px).
  - Zeile 3–4: Kurzbeschreibung (32 px, Umbruch auf höchstens 2 Zeilen in der vollen Spaltenbreite 496).
- Es gibt keinen Pfeil außerhalb der Plakette, damit Zeile 2–4 bei allen Karten gleich breit sind.
- Passt eine Kurzbeschreibung nicht in 2 Zeilen, wird sie nicht verkleinert; dann wird der Text in `de.json` gekürzt (Inhaltsänderung, prüft der Inhalts-Agent).
- Verfügbare Karte: weiß, Rand in Figurenfarbe. Nicht verfügbare Karten: Alpha 0,55, grauer Rand.

Pfad (`top` wie oben):
- Kopfzeile `top` + 0–120: Zurück-Schaltfläche links (Tippfläche 180 × 100, „‹ Zurück“, 32 px), Mitte „Jonas“ (40 px fett) und „Im Umstieg“ (32 px), rechts „★ 2 / 15“ (36 px).
- Lebenswerte-Leiste `top` + 130–300: drei Zeilen à 56 mit Bezeichnung (32 px, links, Breite 210), Balken 300 × 28 mit abgerundeten Enden und Zahl (32 px fett, rechts).
- Pfadbereich ab `top` + 320 bis 1250. Die Stationsmitten liegen gleichmäßig verteilt zwischen `oben = Pfadbereich-Anfang + 70` und `unten = 1160`, Station 1 unten. Der Abstand ist ≈ 192 Spielpixel, im Vorschau-Modus ≈ 180.
- Die Stationen stehen abwechselnd bei x = 200 und x = 520, verbunden durch einen gestrichelten Weg. Der Titel steht auf der freien Seite (bei x = 200 rechts daneben, bei x = 520 links daneben), höchstens 380 px breit und 2 Zeilen hoch (32 px). Die drei Sternplätze sitzen unter der Station (Sternform gezeichnet, keine Schriftzeichen).
- Minispiel-Stationen sind Kreise (Ø 128), die Quiz-Station ein abgerundetes Quadrat in Akzentfarbe. Tippfläche je 160 × 160, also auch etwas neben dem gezeichneten Kreis.
- Gesperrt: grau mit gezeichnetem Schloss. Nächste Station: pulsierender Ring in Jonas’ Farbe.

Maße stehen als Konstanten in `src/config.ts` (`MIN_TAP_SIZE`, `MIN_FONT_SIZE`, `PREVIEW_STRIP_HEIGHT = 48`), Farben der Lebenswerte in `COLORS.lifeValues`.

**5. „Kommt bald!“-Overlay**

- Halbtransparenter Hintergrund über die ganze Fläche (antippbar, schließt, hüpft nicht) und eine Karte 640 breit in der Mitte. Die Höhe ergibt sich aus dem Inhalt, höchstens 1100, mit mindestens 80 Spielpixeln freiem Hintergrund oberhalb der Karte zum Danebentippen.
- Die Karte zeigt untereinander (32 px, Breite 580, Umbruch):
  - „Kommt bald!“ (44 px fett);
  - den Stationstitel (36 px fett);
  - „Spielart: …“;
  - „Hier geht’s um: …“ (entfällt ohne betroffene Lebenswerte);
  - den freundlichen Text: bei Minispiel-Stationen `comingSoon.textMinigame`, bei der Quiz-Station `comingSoon.textQuiz`;
  - die Schaltfläche „Alles klar“ (320 × 100).
- Die Karte selbst fängt Tipps ab, damit ein Tipp auf ihren Text nicht schließt.
- Die Lebenswerte werden mit `Intl.ListFormat` in der Sprache von i18next verbunden („Budget und Gelassenheit“), damit kein „und“ im Code steht.
- Im Vorschau-Modus kommt unter „Alles klar“ ein abgesetzter, orange umrandeter Bereich mit „Vorschau: Ergebnis ausprobieren“, vier Knöpfen 0 ★ bis 3 ★ (je 120 × 100, Abstand 16) und „Wird nicht gespeichert.“.
- Solange das Overlay offen ist, sind alle Ziele des Pfads deaktiviert.

**6. Zurück-Navigation über den Browser-Verlauf**

Die Entscheidungslogik liegt Phaser-frei in `src/ui/navigation.ts` und hat Unit-Tests. Die Szenen geben ihr nur Rückrufe (`showStart`, `showPath(characterId)`, `openOverlay(stationId)`, `closeOverlay`) und lesen die aktuelle Ansicht.

*Einträge.* Eigene Verlaufseinträge tragen ihr Ziel vollständig im State; die Adresse bleibt gleich:
```ts
{ vq: 1, view: 'path',    characterId: 'jonas', depth: 1 }
{ vq: 1, view: 'overlay', characterId: 'jonas', stationId: 'jonas-01', depth: 2 }
```
Jeder andere State (`null`, fremd) bedeutet Stufenwahl.

*Öffnen.* `pushPath(characterId)` und `pushOverlay(characterId, stationId)` werden synchron im `pointerup`-Handler aufgerufen (Entscheidung 3). Sie rufen `history.pushState` in `try/catch` auf. Wirft der Browser, etwa am WebKit-Limit von 100 Aufrufen in 30 s, öffnet sich die Ansicht trotzdem, nur ohne eigenen Eintrag.

*Schließen.* Zurück-Schaltfläche, „Alles klar“ und Overlay-Hintergrund rufen `requestBack(view)` auf:
- Ist `history.state` der eigene Eintrag genau dieser Ansicht, setzt `requestBack` die Schließ-Sperre und ruft einmal `history.back()` auf. Das eigentliche Schließen erledigt der `popstate`-Handler.
- Sonst, etwa nach gescheitertem `pushState`, schließt es direkt, ohne den Verlauf anzufassen.
- Weitere Schließ- oder Öffnen-Tipps während der Sperre hüpfen nur.
- Kommt binnen 1 s kein `popstate`, schließt `requestBack` direkt und hebt die Sperre auf.

*`popstate`.* Ein einziger Listener (registriert in `main.ts`) leitet das Ziel ausschließlich aus `event.state` ab: `routeFromState(state)`. `resolveNavigation(aktuelleAnsicht, ziel, { isStationOpen })` liefert die nötigen Schritte:
- Stufenwahl zeigen, Pfad zeigen, Overlay öffnen oder Overlay schließen.
- Zeigt das Ziel ein Overlay einer inzwischen gesperrten oder unbekannten Station, wird nur der Pfad gezeigt.
- Ist die Figur unbekannt oder nicht verfügbar, wird die Stufenwahl gezeigt.

Der Handler ruft nie `pushState`, `back` oder `go` auf. Damit gibt es keine Schleifen, und Zurück wie Vorwärts landen immer in der Ansicht, die ihr Eintrag beschreibt:
- Vorwärts nach dem Schließen öffnet das Overlay wieder.
- Vorwärts nach dem Zurück zur Stufenwahl öffnet den Pfad wieder.

*Neuladen.* Beim Start prüft `navigation.ts` vor dem Aufbau der Szenen `history.state`. Ist es ein eigener Eintrag mit `depth` d, ruft es einmal `history.go(-d)` auf und setzt `ready = false`. Bis das zugehörige `popstate` eintrifft (höchstens 500 ms), sind die Wechsel-Aktionen der Stufenwahl gesperrt: Sie hüpfen, lösen aber nichts aus. Danach steht der Verlauf auf dem Eintrag vor dem Spiel, so wie bei einem frischen Aufruf. Das erste Zurück verlässt die Seite, ohne wirkungslose Zwischenschritte. Die verwaisten Einträge bleiben als Vorwärts-Einträge erhalten und führen über `routeFromState` wieder zu Pfad bzw. Overlay.

*Test-Hook.* Er meldet `nav: { ready, pending, view }`.

Unit-Tests (`tests/unit/navigation.test.ts`) prüfen `routeFromState` für eigene, fremde und `null`-States, `resolveNavigation` für alle Übergänge zwischen Stufenwahl, Pfad und Overlay inklusive gesperrter Station und unbekannter Figur, außerdem `requestBack`:
- Mit eigenem Eintrag wird genau ein `back` aufgerufen, ein zweiter Aufruf während der Sperre ruft nichts auf.
- Bei fremdem State wird direkt geschlossen, ohne `back`.
- Nach 1 s ohne `popstate` wird direkt geschlossen.

Dazu kommt die Start-Bereinigung: `depth` 2 ergibt `go(-2)`, kein eigener State ergibt keinen Aufruf. Die Tests nutzen eine eingespritzte History-Attrappe.

*Alternative:* Zurück nur über die Schaltfläche im Spiel. Einfacher, aber die Wischgeste in Safari würde das Spiel verlassen, genau das, was der PO am iPhone als Erstes ausprobiert.
*Alternative:* Handler entscheidet nach der aktuellen Szene („Overlay offen → schließen, sonst Pfad → Stufenwahl“). Kürzer, aber Vorwärts-Navigation, doppelte Schließ-Tipps und verwaiste Einträge nach Neuladen führen dann in falsche Ansichten.

**7. Vorschau-Modus**

- `isPreviewMode(search: string)` prüft `new URLSearchParams(search).has('vorschau')`.
- `src/session.ts` erzeugt im Vorschau-Modus `new GameSession(new InMemorySaveRepository())`. `window.localStorage` wird dann gar nicht angefasst, also nicht gelesen, nicht geschrieben und ohne Warnung.
- `previewResult(characterId, stationIds, level, stars)` baut ein `ResultInput` mit `lifeValueChanges` = (Sterne − 1) × 5 für jeden Wert aus `level.affectedLifeValues`. Verbucht wird über `session.bookResult`, also mit den echten Regeln des Spielkerns.
- Jede Szene zeigt im Vorschau-Modus ganz oben einen orangefarbenen Streifen von 48 Spielpixeln Höhe mit „Vorschau“ (32 px, nicht antippbar).
- Alle übrigen Elemente rücken um 48 Spielpixel nach unten. Auf der Stufenwahl endet die letzte Karte dann bei y ≈ 1264. Auf dem Pfad beginnt der Pfadbereich bei 368, und der Stationsabstand schrumpft auf ≈ 180. Das reicht für Kreis, Sterne und Titel.

*Alternative:* Vorschau-Stand im lokalen Speicher unter eigenem Schlüssel. Bliebe über Neuladen erhalten, wäre aber ein zweiter Spielstand, den niemand aufräumt.

**8. Test-Hook (nur lesend)**

`VQuestTestState` wird erweitert; jede Szene veröffentlicht nach Aufbau und nach jeder Zustandsänderung:
```ts
{
  scene: 'start' | 'path';
  preview: boolean;
  texts: string[];                       // alle sichtbaren Texte der Szene inkl. Overlay und Hinweis
  textInfo: Array<{ text: string; fontSize: number; bounds: Rect; container: string }>;
  containers: Record<string, Rect>;      // Karten und Flächen, zu denen Texte gehören, in Spielpixeln
  targets: Array<{ id: string } & Rect>; // nur aktuell bedienbare Tippflächen, in Spielpixeln
  nav: { ready: boolean; pending: boolean; view: 'start' | 'path' | 'overlay' };
  feedback: Record<string, { count: number; scale: number; baseScale: number }>;
  characters?: Array<{ id: string; available: boolean; badge: string }>;   // Stufenwahl
  stations?: PathView['stations'];       // Pfad
  totalStars?: { count: number; max: number };
  lifeValues?: Array<{ key: LifeValueKey; value: number; fill: number }>; // fill 0..1
  overlay?: { stationId: string; previewButtons: number[] } | null;
  hint?: string | null;
  save: GameState;                       // aktueller Spielstand der Sitzung, nach jeder Verbuchung neu
}
```
- Ziel-IDs: `character:<id>`, `station:<id>`, `back`, `overlay:close`, `overlay:backdrop`, `preview:<0-3>`.
- `container` nennt die Karte oder Fläche eines Textes, und `containers` liefert deren Rechteck. Jeder sichtbare Text gehört zu genau einer Fläche:
  - `character:<id>` für Texte einer Karte samt Plakette;
  - `header` und `lifeValues` auf dem Pfad, `station:<id>` für Stationstitel;
  - `overlay` für die Overlay-Karte und `overlay:preview` für deren Vorschau-Bereich;
  - `hint` und `previewStrip`;
  - `screen` für Titel, Untertitel und Aufforderung (ganzes Spielfeld).

  Damit prüfen die Tests allgemein „jeder Text liegt in seiner Fläche“ und „Texte derselben Fläche überlappen sich nicht“, in allen Szenen, im Overlay und im Vorschau-Modus.
- `scale` in `feedback` ist die aktuelle Größe des Elements, damit Tests das Zurückkehren zur Ausgangsgröße als Zustand prüfen. Der Overlay-Hintergrund hat keinen `feedback`-Eintrag.
- `save` bleibt rückwärtskompatibel zu `save.spec.ts`.
- **Nur Kopien:** `publishTestState` veröffentlicht ausschließlich serialisierbare Daten. Jeder Wert wird mit `structuredClone` kopiert und danach tief eingefroren, nie `session.state` oder ein Ansichtsmodell selbst. Funktionen, Phaser-Objekte und Klasseninstanzen sind nicht erlaubt; ein Typ `HookData` (nur `string`, `number`, `boolean`, `null`, Arrays und einfache Objekte) erzwingt das beim Kompilieren. Eine Änderung an `window.__VQUEST__` von außen wirkt daher nie auf Spielstand oder Szenen.

Playwright-Hilfen in `tests/e2e/helpers.ts`:
- `waitForScene(page, scene)`.
- `tapTarget(page, id, offset?)` liest die Tippfläche aus dem Hook, rechnet Spielpixel über die `boundingBox` des Canvas in Seitenpixel um (Faktor `box.width / 720`) und tippt in die Mitte (oder um `offset` Spielpixel versetzt): `page.touchscreen.tap` im Projekt mit Touch, sonst `page.mouse.click`.
- `expectLayoutOk(page, { minTapCss?, minFontCss? })` prüft für den aktuellen Hook-Stand: jede Tippfläche ≥ `MIN_TAP_SIZE`, jeder Text ≥ `MIN_FONT_SIZE`, jeder Text innerhalb seines `container`, keine Überlappung von Texten derselben Fläche und optional die Mindestgrößen in CSS-Pixeln über den Canvas-Faktor.
- **Realistischer Safari-Viewport:** `tests/e2e/sizes.spec.ts` läuft nur im Projekt `mobil-hochkant` mit `test.use({ viewport: { width: 375, height: 635 } })`, also der sichtbaren Fläche von Safari mit Leisten. Es geht Stufenwahl, Pfad, Overlay sowie dieselben Ansichten mit `?vorschau` durch und ruft jeweils `expectLayoutOk` mit `minTapCss: 44` und `minFontCss: 15` auf.
- `seedSave(page, state)` schreibt wie `save.spec.ts` in den lokalen Speicher und lädt neu.
- `collectErrors(page)` sammelt Konsolenfehler und Warnungen zu fehlenden Sprachschlüsseln.
*Alternative:* eine Hook-Funktion, die Sterne verbucht. Kürzer in Tests, aber eine schreibende Funktion im veröffentlichten Spiel und ein Weg, der die echte Eingabe umgeht.

**9. Texte in `locales/de.json`**

Entfällt: `start.comingSoon`. Neu (Vorschläge, Ton laut `CLAUDE.md`):

| Schlüssel | Text |
| --- | --- |
| `stageSelect.prompt` | Wo stehst du gerade? Wähl deine Stufe. |
| `stageSelect.stage` | Stufe {{stage}} · {{stageName}} |
| `stageSelect.play` | Los geht’s › |
| `stageSelect.comingSoon` | Bald verfügbar |
| `stageSelect.comingSoonHint` | {{name}} ist noch beim Einkaufen. Bald kannst du hier mitspielen! |
| `path.back` | ‹ Zurück |
| `path.stars` | ★ {{count}} / {{max}} |
| `path.lockedHint` | Noch zu! Hol dir erst bei „{{title}}“ mindestens einen Stern. |
| `comingSoon.title` | Kommt bald! |
| `comingSoon.mechanic` | Spielart: {{mechanic}} |
| `comingSoon.affects` | Hier geht’s um: {{values}} |
| `comingSoon.textMinigame` | Dieses Minispiel ist noch im Ofen. Bald kannst du hier loslegen! |
| `comingSoon.textQuiz` | Die Quizfragen werden gerade noch gemischt. Bald kannst du hier mitraten! |
| `comingSoon.close` | Alles klar |
| `mechanics.reaction` / `hidden-object` / `puzzle` / `dialogue` / `quiz` | Reaktion & Geschick / Such- & Wimmelbild / Puzzle & Kombinieren / Dialog-Duell / Quiz |
| `areas.shopping-cooking` / `social` / `on-the-go` / `society` | Einkaufen & Kochen / Soziales Umfeld / Unterwegs / Gesellschaft & Konsum |
| `lifeValues.relationships` / `budget` / `serenity` | Beziehungen / Budget / Gelassenheit |
| `preview.badge` | Vorschau |
| `preview.heading` | Vorschau: Ergebnis ausprobieren |
| `preview.stars` | {{count}} ★ |
| `preview.note` | Wird nicht gespeichert. |

Die Schlüssel für Spielarten, Bereiche und Lebenswerte entstehen dynamisch aus `MECHANICS`, `AREAS` und `LIFE_VALUE_KEYS`. Ein Unit-Test stellt sicher, dass zu jedem Wert ein Text existiert. `areas.*` werden in diesem Change noch nicht angezeigt, aber mit angelegt, damit die drei Aufzählungen vollständig übersetzt sind.

## Risks / Trade-offs

- [Tippen im Canvas ist für Tests unsichtbar] → Der Hook meldet Tippflächen in Spielpixeln, und `tapTarget` rechnet sie über die Canvas-Box um. Damit tippen die Tests echt und prüfen nebenbei die Skalierung. Läuft die Umrechnung falsch, scheitern die Tests sichtbar statt still.
- [Tipp öffnet Overlay und schließt es gleich wieder] → Aktion erst beim Loslassen (Entscheidung 3), Overlay-Hintergrund reagiert nur auf Zeiger, die auf ihm aufgesetzt haben. E2E-Szenario „Daneben tippen“ und das Öffnen per Tipp decken das ab.
- [Wischgeste in Safari überspringt Einträge ohne Nutzergeste] → `pushState` läuft synchron im Tipp-Handler (Entscheidung 3), nie in Timern. Die echte Geste auf Pfad und Overlay prüft der PO bei der Abnahme; das Abnahme-Issue nennt beide Fälle ausdrücklich.
- [Wischgeste in Safari verhält sich anders als `page.goBack()`] → Beide lösen `popstate` aus; die Logik hängt nur an `event.state`.
- [`pushState` wirft am WebKit-Limit] → Abgefangen; die Ansicht öffnet sich ohne Eintrag, und Schließen erfolgt direkt (Entscheidung 6). Nur die Wischgeste verlässt dann im Ausnahmefall das Spiel.
- [Start-Bereinigung per `history.go(-d)` ist asynchron] → Wechsel-Aktionen bleiben bis zum zugehörigen `popstate` (höchstens 500 ms) gesperrt. Das Spiel lädt ohnehin länger, sodass Spielende davon nichts merken.
- [Playwright nutzt Chromium, der PO Safari] → Der Test `sizes.spec.ts` bildet die kleinere sichtbare Fläche von Safari nach. WebKit-Eigenheiten bei Verlauf und Touch prüft der PO live. Ein WebKit-Projekt in der CI wäre ein eigener Change (`delivery`).
- [Vorschau-Link gelangt an Spielende] → Kein Schaden: Die Vorschau ist gekennzeichnet und lässt den echten Spielstand unberührt.
- [Systemschrift auf dem iPhone breiter als auf Windows] → Textbreiten werden über Phaser gemessen. `expectLayoutOk` prüft in allen Szenen und Projekten, dass jeder Text in seiner Fläche liegt und nichts überlappt, auch auf Jonas’ Karte mit Plakette. Der Spielraum in Zeile 1 (≈ 100 px) und in der Kurzbeschreibung fängt breitere Schriften ab. Feinschliff der Schrift kommt mit `assets-and-sound`.
- [Pulsierender Ring und Hüpfen sind per Test nicht als Bild prüfbar] → Getestet werden Zustände (`next`, `feedback.count`, `scale`). Das Gefühl nimmt der PO live ab.

## Migration Plan

Keine Datenmigration: Spielstandformat und Inhalte bleiben gleich. Die E2E-Tests `smoke.spec.ts` und `save.spec.ts` erwarten danach die neuen Texte der Startszene; sie werden im selben Change angepasst, weil die Live-Prüfung sie nach dem Deploy gegen die öffentliche URL ausführt. Rollback ist ein Revert des PRs.
