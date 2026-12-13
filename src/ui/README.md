# src/ui

Wiederverwendbare Bausteine für Szenen und Minispiele. Phaser-freie Teile haben Unit-Tests unter `tests/unit/`.

## Bausteine

| Datei | Inhalt | Phaser |
| --- | --- | --- |
| `tapGuard.ts` | `tapArea`, `createTapGuard`, `createTapLock`: Mindest-Tippfläche, Auslösen beim Loslassen, Einmal-Sperre | nein |
| `tapBounce.ts` | `createTapBounce`: Hüpf-Rückmeldung, kehrt immer zur Ausgangsgröße zurück | nein |
| `tapTarget.ts` | `makeTappable`: macht einen Container antippbar (Fläche, Hüpfen, Auslösen, Meldung an den Test-Hook) | ja |
| `sceneUi.ts` | `SceneUi`: Texte, Flächen, Tippflächen und Rückmeldungen einer Szene für den Test-Hook; `addPreviewStrip`; `setTextsReported(container, reported)` nimmt die Texte einer Fläche vom Melden aus | ja |
| `hint.ts` | `Hint`: kurzer Hinweis als Pille in Bildmitte, fängt keine Tipps ab, weg nach 2,5 s oder beim nächsten Tipp | ja |
| `lifeValuesBar.ts` | `LifeValuesBar`: Lebenswerte-Leiste mit `update(values)` und `report()` | ja |
| `comingSoonOverlay.ts` | `ComingSoonOverlay`: „Kommt bald!“-Overlay einer offenen Station ohne registriertes Minispiel (für Jonas keine mehr; Ansicht in `comingSoonOverlay.test.ts` mit Testlevel), im Vorschau-Modus mit Knöpfen 0 ★ bis 3 ★; mit `onPlay` (Vorschau, Station mit Minispiel) Titel „Bereit?“ und Schaltfläche „Spiel starten“ (`overlay:play`) statt des Kommt-bald-Satzes | ja |
| `pathView.ts` | `buildPathView`: Ansichtsmodell des Level-Pfads (Zustand, Sterne, nächste Station, Sternesumme) | nein |
| `navigation.ts` | `Navigation`, `routeFromState`, `resolveNavigation`, `navigationLock`: Zurück und Vorwärts über den Browser-Verlauf | nein |

## Antippbare Elemente

- Jedes antippbare Element läuft über `makeTappable(ui, container, { id, width, height, onTap, lock?, bounce?, press? })`. Knöpfe mit Sticker-Fläche nutzen `press` (gedrückt statt Hüpfen), siehe „Pop-Comic-Stil“.
- Die Tippfläche ist mindestens `MIN_TAP_SIZE` × `MIN_TAP_SIZE` (100 Spielpixel, `src/config.ts`), zentriert auf den Container. `tapWidth`/`tapHeight` vergrößern sie, etwa auf 160 × 160 für Stationen.
- Jede Schrift ist mindestens `MIN_FONT_SIZE` (32 Spielpixel); `SceneUi.addText` setzt das als Standard.
- Hüpfen beginnt beim Aufsetzen, die Aktion läuft beim Loslassen auf demselben Element. Einzige Ausnahme vom Hüpfen ist der Overlay-Hintergrund (`bounce: false`).
- Wechsel- und Schließ-Aktionen bekommen `lock: navigationLock(navigation)`. Solange die Navigation beschäftigt ist, hüpfen sie nur und lösen nichts aus.

## Verlauf und Zurück

- **`pushState` nur synchron im Tipp:** `navigation.open(route, SWITCH_DELAY_MS)` wird direkt im `onTap` aufgerufen. Der Verlaufseintrag entsteht sofort, nur der sichtbare Wechsel wartet 120 ms. Nie `pushState` in Timern, Tweens oder `popstate`. `history.pushState` steht ausschließlich in `navigation.ts`.
- Schließen (Zurück-Schaltfläche, „Alles klar“, Overlay-Hintergrund) ruft `navigation.requestBack(view)` auf: mit eigenem Eintrag einmal `history.back()`, sonst direkt schließen; nach 1 s ohne `popstate` ebenfalls direkt.
- Der einzige `popstate`-Listener steht in `src/main.ts` und leitet das Ziel nur aus `event.state` ab.
- Beim Start räumt `navigation.init()` Einträge eines Neuladens per `history.go(-depth)` auf.

## Test-Hook `window.__VQUEST__`

Nur lesend, siehe `src/testHook.ts` (`publishTestState`, `resetSceneTestState`).

- Felder: `scene`, `preview`, `texts`, `textInfo` (Text, Schriftgröße, Rechteck, Fläche), `containers`, `targets` (nur bedienbare Tippflächen), `nav` (`ready`, `pending`, `view`), `feedback` (`count`, `scale`, `baseScale`), `characters`, `stations`, `totalStars`, `lifeValues`, `overlay`, `hint`, `save`.
- Ziel-IDs: `character:<id>`, `station:<id>`, `back`, `overlay:close`, `overlay:backdrop`, `preview:<0-3>`.
- Flächen: `character:<id>`, `header`, `lifeValues`, `station:<id>`, `overlay`, `overlay:preview`, `hint`, `previewStrip`, `screen`.
- **Kopier-Regel:** Veröffentlicht werden nur serialisierbare Daten (Typ `HookData`), per `structuredClone` kopiert und tief eingefroren. Nie `session.state`, ein Ansichtsmodell oder ein Phaser-Objekt selbst. Es gibt keine schreibende Testfunktion.
- Positionen sind Spielpixel in Ruhelage; Playwright rechnet sie über die Canvas-Box um (`tests/e2e/helpers.ts`).

## Vorschau-Modus

- Aktiv mit `?vorschau` in der Adresse (`isPreviewMode` in `src/preview.ts`).
- `src/session.ts` nutzt dann einen eigenen Spielstand im Arbeitsspeicher und fasst den lokalen Speicher nicht an.
- Jede Szene zeigt oben den Streifen „Vorschau“ (`addPreviewStrip`, `PREVIEW_STRIP_HEIGHT`), alles andere rückt nach unten.
- Das Overlay zeigt Knöpfe 0 ★ bis 3 ★; sie verbuchen `previewResult(...)` über `session.bookResult`.

## Minispiel-Rahmen, Ergebnis und Lexikon

| Datei | Inhalt | Phaser |
| --- | --- | --- |
| `resultView.ts` | `buildResultView`: Ansichtsmodell des Ergebnisses (Titel, Sterne, Lebenswert-Zeilen, Freischaltung, Karten) | nein |
| `resultScreen.ts` | `buildResultScreen`: zeichnet das Ergebnis mit „Nochmal“ und „Weiter“ | ja |
| `knowledgeCardView.ts` | `buildKnowledgeCard`: Wissenskarte (Thema, Neu/Schon im Lexikon, Text, Quelle) | ja |
| `lexiconView.ts` | `buildLexiconPages`, `clampPage`, `LEXICON_LAYOUT`: Seiten des Lexikons | nein |
| `playFlow.ts` | `finishMinigame`: Prüfen (`validateMinigameResult`), Verbuchen, Anzeigemodell; Fehler nur als `console.warn` | nein |
| `starShape.ts` | `starPoints`: Sternform | nein |
| `pathView.ts` | zusätzlich `resolveStationAction(level, getMinigame, { open, preview })` liefert `play`, `previewPlay` (Vorschau und Minispiel registriert: Overlay mit „Spiel starten“), `comingSoon` oder `locked` | nein |

Wissensfläche und Minispiel-Rahmen: `MinigameModule` und `MinigameHost` stehen in `src/minigames/`; die Regel „Minispiele verbuchen nie selbst“ steht in `src/minigames/README.md`.

## Routen

- `path` → `overlay` | `play` | `lexicon`; `lexicon` → `card`.
- Eltern: `play` → `path`, `lexicon` → `path`, `card` → `lexicon`.
- `navigation.open(route, delay, { replace })`: mit `replace` nutzt es `history.replaceState`, aber nur, wenn gerade ein Overlay gezeigt wird (Overlay → `play` ohne zusätzlichen Eintrag); sonst `pushState`. Beides steht ausschließlich in `navigation.ts`.
- `requestBack('path' | 'overlay' | 'play' | 'lexicon' | 'card')` wie oben beschrieben.
- `NavContext` (`isPreview`, `isCardKnown`, `hasMinigame`) bestimmt Rückfälle von `effectiveRoute`: `play` ohne Platzhalter und ohne registriertes Minispiel → Pfad, `placeholder` ohne Vorschau → Pfad, unbekannte Karte → Lexikon.

## Test-Hook, neu

- Felder: `play`, `card`, `result`, `lexicon`, `pathLexiconCount`; `scene` kennt `play` und `lexicon`.
- Ziel-IDs: `lexicon:open`, `lexicon:prev`, `lexicon:next`, `lexicon:entry:<id>`, `placeholder:try`, `placeholder:option:<0-3>`, Buttons von Karte und Ergebnis.
- Flächen: `lexicon:row`, `ring:<id>`, `circle:<id>`, `card`, `result`, `placeholder`.

## Platzhalter nur in der Vorschau

„Rahmen ausprobieren“ (`placeholder:try`) und der Platzhalter-Minispiel-Zugang gibt es nur mit `?vorschau`. Im veröffentlichten Spiel bleibt das Lexikon leer, bis ein echtes Minispiel Karten auslöst.

## Echte Minispiele (Wocheneinkauf, Kleingedrucktes)

- Ohne Vorschau startet eine offene Station mit registriertem Minispiel direkt das Spiel (`play`), ohne Overlay. In der Vorschau (`previewPlay`) öffnet sie das Overlay „Bereit?“; „Spiel starten“ (`overlay:play`) ruft synchron `navigation.open({ view: 'play', … }, …, { replace: true })` auf, der Overlay-Eintrag wird ersetzt. Ein Zurück aus dem Spiel führt deshalb immer zum Pfad.
- **Veralteter Overlay-Eintrag:** Ein Overlay-Eintrag einer Station mit Minispiel ohne Vorschau (etwa aus einem älteren Stand) führt in `effectiveRoute` zum Pfad, ohne Overlay und ohne Spielstart. In der Vorschau bleibt das Overlay.
- Ziel-IDs Wocheneinkauf: `overlay:play`, `reaction:start`, `reaction:pause`, `reaction:resume`. Flächen: `reaction:intro`, `reaction:bar`, `reaction:hint`, `reaction:cart`, `reaction:pause`, `reaction:banner`, `product:<key>`.
- Ziel-IDs Kleingedrucktes (Station 2): `hidden:start`, `hidden:pause`, `hidden:resume`, `hidden:next` („Nächste Liste ›“ bzw. „Fertig!“), `hidden:chip:<index>` (Feld der aktuellen Liste, ab 0). Flächen: `hidden:intro`, `hidden:bar`, `hidden:label` (Etikett mit Produktname und „Zutaten:“), `hidden:chip:<index>`, `hidden:hint`, `hidden:nav`, `hidden:pause`, `hidden:banner`.
- Ziel-IDs Kuchen ohne Ei (Station 3): `puzzle:start`, `puzzle:tile:<index>` (Feld des aktuellen Schritts, ab 0). Flächen: `puzzle:intro`, `puzzle:bar` (Schritt, Geld), `puzzle:recipe` (Rezeptkarte), `puzzle:prompt` (Frage), `puzzle:tile:<index>`, `puzzle:hint`, `puzzle:banner`.
- Ziel-IDs Sonntagsessen bei Mias Eltern (Station 4): `dialogue:start`, `dialogue:answer:<index>` (Feld der Runde, ab 0, von oben), `dialogue:pause`, `dialogue:resume`, `dialogue:next`. Flächen: `dialogue:intro`, `dialogue:bar` (Runde, Zeit, Pause), `dialogue:mood` (Stimmung), `dialogue:card` (Sprecher, Spruch), `dialogue:answer:<index>`, `dialogue:reaction`, `dialogue:nav` („Weiter“), `dialogue:pause`, `dialogue:banner`.
- Ziel-IDs Quiz-Station „Die erste Woche“ (Station 5): `quiz:start`, `quiz:option:<index>` (Multiple Choice, ab 0, von oben), `quiz:true`, `quiz:false` (Richtig/Falsch), `quiz:left:<index>`, `quiz:right:<index>` (Zuordnen, Zeile ab 0), `quiz:check` („Prüfen“), `quiz:next` („Weiter“), `quiz:pause`, `quiz:resume`. Flächen: `quiz:intro`, `quiz:bar` (Frage n von 5, Pause), `quiz:card` (Fragetext), je Feld seine Ziel-ID, `quiz:feedback`, `quiz:nav:check`, `quiz:nav:next`, `quiz:pause`, `quiz:banner`.
- Test-Hook: `play.minigame` enthält den letzten Schnappschuss von `host.publish`, nur während `play.phase = 'playing'`, eingefroren wie alles im Hook. Er ist eine Vereinigung, unterschieden über `kind`: `'reaction'` (Phase, Startwert, Zeit, Geld, Wagen, Fehlgriffe, Tempo, `publishedAt`, Produkte mit Lage) oder `'hidden-object'` (Phase `intro`/`running`/`reveal`/`paused`/`over`, Startwert, Zeit, Liste, Gefundene, Fehlgriffe, Übersehene, Maßstab, Ende, Hinweis, `publishedAt`, `chips` mit Zutat, `animal`, Lage und Markierung) oder `'dialogue'` (Phase `intro`/`asking`/`paused`/`reacting`/`done`, Startwert, Runde mit Nummer, ID, Anzahl und Sprecher-Schlüssel, Stimmung und Startstimmung, Rest- und volle Bedenkzeit in ms, Patzer, Ende, Reaktion `answer`/`silence`, gewählte Antwort, `publishedAt`, `answers` mit Antwort-ID, `moodChange`, Lage und Zustand `open`/`chosen`/`locked`) oder `'quiz'` (Phase `intro`/`asking`/`feedback`/`over`, `paused`, Startwert, Frage mit Nummer und Anzahl, Format, Schlüssel des Fragetexts, richtige Antworten bisher, Wertung der aktuellen Frage erst nach der Antwort, `canCheck`, `publishedAt`, `fields` mit Ziel-ID, Textschlüssel `key`, Lage, Marker `offen`/`gewählt`/`richtig`/`falsch` und `pairedWith`; keine Lösung vor der Antwort) oder `'puzzle'` (Phase `intro`/`picking`/`done`, Startwert, Schritt mit Nummer, Anzahl und ID, Geld zu Beginn und Rest, Fehlgriffe, Ende, Hinweis `fit`/`notFit`/`tooExpensive`, gewählte Zutaten, `ready`, `publishedAt`, `tiles` mit Zutat, `fit`, Preis, `affordable`, Lage und Zustand `open`/`wrong`). Tests prüfen `kind` zuerst (`reactionOf`, `hiddenOf`, `puzzleOf`, `dialogueOf`, `quizOf` in `tests/e2e/helpers.ts`).
- Kärtchentexte (`product:<key>`) werden nur gemeldet, solange das Kärtchen ganz sichtbar und nicht verdeckt ist (nicht im Flug, nicht in der Pause, nicht nach dem Ende); sonst über `setTextsReported(…, false)` ausgenommen. In der Pause meldet das Spiel nur Tafel und Kopfleiste.
- Kleingedrucktes: Etikett-Texte (`hidden:label`, `hidden:chip:<index>`) werden nur in einer laufenden Liste und beim Aufdecken gemeldet, nicht in Einführung, Pause oder nach dem Ende; `chips` ist dann leer. In der Pause verdeckt die Tafel Etikett, Hinweis und Blättern; gemeldet werden nur Tafel (`hidden:pause`) und Kopfleiste (`hidden:bar`), Felder und `hidden:next` sind keine Ziele.

## Grafik und Ton

- **Ton-Schalter** (`audio:toggle`, `addAudioToggle` in `audioToggle.ts`): auf jeder Szene rechts oben in der Kopfzeile, Maße und Lage in `AUDIO_TOGGLE` (`config.ts`), 140 × 100 Spielpixel. Rechtsbündige Kopfzeilen-Texte enden vor `AUDIO_TOGGLE_LEFT`. Beschriftung `audio.on`/`audio.off`; der Schalter klingt selbst nicht (`silent`). Der Zustand liegt unter `vquest.audio`, nicht im Spielstand.
- **Töne:** `makeTappable` löst `tap` bei jedem Tipp aus, `SceneUi.outcome('hit' | 'miss')` ist die gemeinsame Rückmeldung der Minispiele, der Ergebnis-Screen spielt `star` je vergebenem Stern. Szenen und Bausteine holen den Dienst über `currentAudio()` (`src/audio/current.ts`). Der Test-Hook meldet ihn als `audio` (Stummschaltung, Beschriftung, Loop, Zahl der Effekte).
- **Figuren:** `drawCharacter` (`characterArt.ts`) zeichnet die Grafik aus `public/assets/characters/`, eingefärbt mit `character.color`, und fällt bei fehlender Textur auf einen farbigen Kreis zurück. Neue Dateien unter `public/assets/` brauchen einen Eintrag in `assets/CREDITS.md` (Prüfung: `npm run content:check`).

## Pop-Comic-Stil

Verbindlich ist `docs/stil.md`; Werte nur aus `STYLE` und `PALETTE` (`config.ts`), nie als Zahl im Baustein.

- **Schriften** (`fonts.ts`): `main.ts` lädt Lilita One 400 und Nunito 700/900 per `FontFace` vor `new Phaser.Game` (höchstens 3 s, sonst Systemschrift mit Warnung). `fontFamily(role)` liefert die geladene Familie oder die Systemschrift. Die Zeichen `→ ★ ✓ ✗` (`SYSTEM_SYMBOLS`) fehlen in beiden Schriften und kommen aus der Systemschrift. Neue Zeichen in `de.json` prüft `tests/unit/fonts.test.ts` gegen die woff2-Dateien; Nunito neu erzeugen mit `scripts/assets/build-fonts.mjs` (vorher `npm i --no-save subset-font`).
- **Textrollen** (`SceneUi.addText(…, role)`): `body` (Nunito, Standard), `title` (Lilita One, Schreibweise wie in `de.json`, für Überschriften und Namen), `display` (Lilita One in Großbuchstaben über `displayCase`, für Knopfbeschriftungen). Texte drehen sich nie mit; `textInfo.angle` ist 0.
- **Sticker-Fläche** (`stickerPanel.ts`): `stickerGeometry` (rein, testbar) und `StickerPanel`/`drawStickerPanel` (Schatten, Fläche, Kontur in einem Graphics-Objekt, Form `rounded` oder `circle`, Schrägstellung `angle`). `tiltFor(index)` wechselt −1,5°/2°. Jede Fläche, die Tests sehen sollen, mit `ui.trackPanel(id, panel)` melden.
- **Knöpfe** (`stickerButton.ts`): `addStickerButton` = Sticker-Fläche + Beschriftung + `makeTappable` mit `press`. Gedrückt: Fläche und Inhalt 2 nach unten, Schatten 2; Loslassen, Wegziehen, Verlassen des Spielfelds und Sperren setzen zurück. Die Logik steckt phaserfrei in `pressState.ts`. Ohne `press` hüpft ein Ziel wie bisher (`bounce`).
- **Raster** (`dotBackground.ts`): `addDotBackground(ui, color)` je Szene, `setDotBackground` beim Farbwechsel (Spiel Hellblau, Ergebnis Gelb). Ein vorberechnetes Bild je Farbe liegt als CSS-Hintergrund hinter dem durchsichtigen Canvas (`transparent: true`), auf dessen Größe gestreckt; WebGL zeichnet es nicht in jedem Bild. Minispiele rufen das nicht selbst.
- **Bewegung** (`motion.ts`): `prefersReducedMotion()` folgt `prefers-reduced-motion` live. Bei reduzierter Bewegung kein Hüpfen, Puls, Wackeln, Jubeln; Pops werden zum Einblenden (150 ms). Hüpfen der Figuren: `startIdle`/`cheer`/`wobble` in `characterArt.ts` (nur das innere Bild bewegt sich, die Tippfläche bleibt). Einstempeln der Sterne: Zeitplan `stampSchedule` in `stamp.ts`.
- **Sticker „Zack!“/„Combo ×n“** (`stickers.ts`): `StickerLayer` für Minispiele, noch ohne Einsatz; höchstens drei Zack-Sticker, ein Combo-Sticker, räumen sich nach 1 s selbst auf.
- **Hook-Feld `style`** (neu je Szene): `fontsReady`, `fonts`, `reducedMotion`, `background` (`color`, `grid`, `spacing`), `panels` (`id`, `fill`, `outline`, `shadow`, `radius`, `pressed`, `offsetY`, `angle`), `pulse` (Station und Skalierung), `idle` (Versatz je Figur), `stars` (Ergebnis: gefüllt, Skalierung) und Zähler `lockedShakes`, `stamped`, `shakes`, `cheers`, `wobbles`. Während Puls oder Hüpfen läuft, veröffentlicht `SceneUi` alle 150 ms neu. Zähler erhöht `ui.countStyle(name)`.
