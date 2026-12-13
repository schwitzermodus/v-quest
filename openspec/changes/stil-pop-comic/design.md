## Context

Grundlage ist der PO-Kommentar in Issue #45 (Stilrichtung B „Pop-Comic“, Entwurf 390 × 844). Das Spielfeld hat 720 × 1280 Spielpixel; der Entwurf wird mit Faktor etwa 1,85 umgerechnet und auf gerade Werte gerundet (siehe Proposal, Annahmen). Heute stehen Farben und Schrift in `src/config.ts` (`COLORS`, `FONT_FAMILY` mit Trebuchet MS); Flächen werden in jedem Baustein einzeln mit `Graphics` gezeichnet (`lifeValuesBar.ts`, `resultScreen.ts`, `StartScene.ts` und weitere). `SceneUi` meldet Texte, Flächen und Tippflächen an den Test-Hook; `makeTappable` liefert Hüpfen beim Aufsetzen und Auslösen beim Loslassen.

## Goals / Non-Goals

**Goals:**
- Ein gemeinsamer Satz Zeichenbausteine, den jede Szene nutzt, statt Einzellösungen je Datei.
- Der Stil ist als Tokens in einer Quelle (`config.ts`) und im Leitfaden (`docs/stil.md`) festgehalten und per Test abgeglichen.
- Läuft auf iPhone Safari (Schrift, Canvas-Texturen, Wackeln) und respektiert reduzierte Bewegung.

**Non-Goals:**
- Keine neue Grafik, keine neuen Töne, keine Änderung an Minispiel-Regeln oder Ziel-IDs.
- Kein Einsatz der Sticker in Minispielen (Change #46).

## Decisions

1. **Tokens in `src/config.ts`, Leitfaden spiegelt sie.** `STYLE` (Kontur `#111111` und 6, Schatten 8/12/2, Radius 24/30, Raster 22, Schrägstellung 1–5°) und `PALETTE` (Gelb, Hellblau, Weiß, Gesperrt, Figurenfarben, Erfolg, Hinweis, Text). `COLORS` bleibt als Alias für nicht umgestellte Minispiel-Teile erhalten und verweist auf die neuen Werte, damit Minispiele nicht brechen. Alternative: nur CSS-Variablen; verworfen, weil Phaser-Canvas sie nicht liest. Der Token-Test liest die Werte aus `docs/stil.md` (Tabelle mit Schlüssel und Wert) und vergleicht sie.
2. **Ein Baustein `stickerPanel` (`src/ui/stickerPanel.ts`).** `drawStickerPanel(scene, { width, height, fill, radius, shadow, outline })` liefert ein `Graphics`-Objekt: erst Schatten (gleiche Form, versetzt, `#111111`), dann Fläche, dann Kontur. Die Geometrie (Rechtecke, Versatz) steht in einer Phaser-freien Funktion `stickerGeometry` für Unit-Tests. Die Meldung an den Test-Hook (`style.panels` mit Fläche, Kontur, Schatten, Radius) läuft über `SceneUi.trackPanel`. Alternative: Nine-Slice-Bilder; verworfen (Assets nötig, Schatten und Farben nicht frei wählbar).
3. **Gedrückter Knopf in `makeTappable`.** Ein optionaler `pressable`-Parameter nimmt das Schatten-Graphics des Panels und versetzt den Inhalt beim Aufsetzen um 2 nach unten, der Schatten schrumpft auf 2; Loslassen und Abbrechen setzen zurück. Hüpfen bleibt für Karten, Knöpfe nutzen Pressen statt Hüpfen (`bounce: false` plus Pressen), damit die Regel „Rückmeldung auf jedes Antippen“ erfüllt bleibt: die Rückmeldung ist dann der Versatz, der Test-Hook zählt ihn in `feedback` mit.
4. **Rasterhintergrund als Textur.** `ensureDotTexture(scene, color, dotColor)` erzeugt einmal je Farbe eine 22 × 22-Kachel mit `Graphics.generateTexture` und nutzt ein `TileSprite` über die ganze Fläche (Tiefe ganz hinten, nicht interaktiv). Ein einziges Objekt, kein Einzelpunkt-Zeichnen; wirkt auch im Minispiel (`PlayScene` ruft denselben Baustein, die Minispiele selbst nicht). Punktfarbe ist der Grundton 12 % dunkler. Alternative: CSS-Hintergrund hinter transparentem Canvas; verworfen, weil das Canvas-Skalieren (FIT) das Raster verziehen würde.
5. **Schriften laden vor Phaser.** In `main.ts` wird vor `new Phaser.Game` auf `Promise.race([Promise.all(fonts.map(load)), timeout 3 s])` gewartet. Je Schnitt `new FontFace(...)` mit URL aus `import.meta.env.BASE_URL` (GitHub Pages hat einen Pfad), `document.fonts.add`, `load()`. Zusätzlich `<link rel="preload" as="font" type="font/woff2" crossorigin>` in `index.html` für den ersten Abruf. Hintergrundfarbe der Seite wird `#FFE97A`, damit kein weißer Blitz entsteht. iOS Safari lädt `FontFace` aus woff2 zuverlässig; Phaser-Text zeichnet auf Canvas, daher ist „geladen vor dem ersten Zeichnen“ zwingend (ein später geladener Schnitt würde bestehende Texte nicht neu zeichnen). Alternative: `@font-face` in CSS allein; verworfen, weil Canvas-Text die Schrift sonst beim ersten Zeichnen noch nicht hat. Bei Zeitüberschreitung: Rückfall `FONT_FAMILY` mit Systemschrift und Warnung.
6. **Schriftrollen.** `FONT_DISPLAY = '"Lilita One", …'` für Überschriften, Knöpfe, Sticker (Großbuchstaben per `toLocaleUpperCase('de')` in der Anzeige, Schlüssel bleiben normal geschrieben), `FONT_BODY = 'Nunito, …'` mit `fontStyle: 'bold'` (700) und `'900'`. `SceneUi.addText` wählt über `role: 'display' | 'body'` (Standard `body`). Nunito 700/900 und Lilita One als Subset mit Basis-Latein, Latin-1, „ “ ‚ ’ – — … × − → € (Pyftsubset, `--unicodes`); ★ wird als Form gezeichnet. ß, Umlaute, „ “ und × sind damit sicher enthalten.
7. **Stempel-Stern.** `stampStars(scene, stars, { reduced, onStamp })` ist eine kleine Zustandsfunktion: Zeitplan (300 ms Abstand, 120 ms Einschlag) wird als reine Funktion `stampSchedule(count, reduced)` berechnet und getestet; Phaser-Teil nutzt Tweens und `cameras.main.shake(80, 0.006)`. Der Ton `star` wird wie heute je Stern gespielt, nun synchron zum Einschlag statt per eigenem Timer. Bei Szenenende werden Timer und Tweens beendet (Szene räumt auf), sodass „Weiter“ während des Stempelns nichts hinterlässt.
8. **Sticker-Bausteine.** `StickerLayer` (`src/ui/stickers.ts`) hält je Szene höchstens 3 Zack-Sticker und genau einen Combo-Sticker. `zack(x, y, value)` und `combo(x, y, n)`; Skalierung, Dauer und Obergrenze (1,5) stehen als reine Funktionen `comboScale(n)` und `stickerTimeline(reduced)` für Unit-Tests. Die Zacken-Form ist ein Stern-Polygon mit 12 Spitzen (wie `starPoints`, andere Radien). Texte `sticker.zack` („ZACK! {{value}}“) und `sticker.combo` („COMBO ×{{n}}“) stehen in `locales/de.json`. Keine Hook-Meldung; Tests mit Fake-Szene.
9. **Bewegung reduzieren.** `motion.ts` exportiert `prefersReducedMotion()` (liest `matchMedia`, reagiert auf `change`) und `motionScale()`; alle Animationen (Idle, Jubeln, Stempel, Pop, Shake, Overlay-Pop) fragen ihn ab. Tests setzen `page.emulateMedia({ reducedMotion: 'reduce' })`.
10. **Figuren hüpfen.** `drawCharacter` bekommt `idle: true`: Tween auf einem inneren Container (Versatz −8, 600 ms hin, 600 ms zurück, `Sine.easeInOut`, Startversatz je Figur), die Tippfläche hängt am äußeren Container und bleibt ruhig. `cheer(character)` ist Sprung (−30), Drehung ±8° und Strecken (1,1/0,92), 500 ms. `style.cheers` zählt Jubler.
11. **Schräge Karten.** Winkel je Karte deterministisch aus der Position (abwechselnd ±1,5° bis ±3°, nie 0) statt Zufall, damit Tests stabil sind. Die Karte dreht ihren Container, Texte liegen in einem Gegen-Container (Rotation 0 relativ zum Bildschirm, d. h. Text steht gerade), die Tippfläche ist das umschließende achsenparallele Rechteck. Das Hüpfen skaliert ohne Drehung zu verlieren.
12. **Test-Hook `style`.** Neu: `style = { fontsReady, fonts: [{ family, weight, status }] (aus `document.fonts`, Status `loaded`), reducedMotion, background: { color, grid, spacing }, panels: [{ id, outline, shadow, radius, pressed, offsetY }] (aus dem echten Zeichenzustand), pulse, lockedShakes, stamped, shakes, cheers, wobbles }`. Serialisierbar, tief eingefroren wie der Rest (Kopier-Regel).

## Spielgefühl

Leitbild: ein Sticker-Album, in dem alles beim Anfassen leicht nachgibt. Alle Zeiten in ms; bei reduzierter Bewegung entfallen Skalierung, Wackeln und Hüpfen, Töne und Informationen bleiben.

| Aktion | Rückmeldung |
| --- | --- |
| Figurenkarte antippen (Start) | Karte hüpft (Skalierung 1,04), Ton `tap`, danach Wechsel nach 120. Nicht verfügbare Figur: Hüpfen plus Sprechblase „kommt bald“ mit Schwanz, freundlich. |
| Station antippen (Pfad) | Hüpfen, Ton `tap`; die nächste Station pulsiert sanft (Skalierung 1,0 ↔ 1,05, 900) mit dickerem Schatten (12); `style.pulse` nennt sie. Gesperrte Station wackelt kurz seitlich (±6, 200; `style.lockedShakes`), kein Fehlerton, Hinweis in Sprechblase. |
| Knopf drücken | 2 nach unten, Schatten schrumpft (gedrückter Sticker), Ton `tap`, Auslösen beim Loslassen. |
| Overlay öffnen/schließen | Fläche poppt von 0,9 auf 1,0 (180), Hintergrund dimmt; Schließen ohne Animation-Pflicht. |
| Figur im Leerlauf | Hüpft sanft (−8 über 1,2 s), je Figur versetzt, damit die Gruppe lebt, nicht im Gleichschritt. |
| Ergebnis ≥ 1 Stern | Sterne stempeln einzeln (Abstand 300, Einschlag 120 von Skalierung 2,0 auf 1,0), je Einschlag Ton `star` und Bildschirmwackeln (80, Stärke 0,006); danach jubelt die Figur. Titel „poppt“ zuletzt ein. |
| Ergebnis 0 Sterne | Keine Stempel, kein Wackeln; die Figur wippt freundlich einmal (`style.wobbles`), der ermunternde Titel erscheint warm, nie als Strafe. |
| Lebenswerte-Leiste ändert sich | Füllstand gleitet (350), wie bisher. |
| Hinweis | Sprechblase poppt ein (180), steht 2,5 s, blendet aus. |
| Sticker (für #46 bereit) | „ZACK! +1“ poppt 0,6 → 1,1 → 1 (250), steht 600, blendet aus (200). „COMBO ×n“ wächst je Stufe um 0,1. |

**Belohnung:** Erfolg ist sichtbar und hörbar: Stempel, Wackeln, Jubeln, Ton. Bei kleinem Erfolg bleibt der Ton warm statt strafend.

**Noch eine Runde:** „Nochmal“ ist der größte, bunteste Knopf und sitzt neben „Weiter“; leere Sternplätze bleiben als Umriss stehen, daneben jubelt oder wippt die Figur, so wirkt der nächste Stern greifbar. Der Pfad hebt die nächste Station pulsierend hervor. Kein Zeitdruck, kein Bestrafen.

**Bezug zu `docs/stil.md`:** Formen (6 px Kontur, harte Schatten), Farben (Gelb Start, Hellblau Spiel, Figurenakzente), Schrift (Lilita One, Nunito) und die Rückmeldungsregeln der Tabelle stammen 1:1 aus dem Leitfaden; abweichende Werte würden dort zuerst geändert.

**Prüfbar gemacht:** `style.stamped`/`shakes`/`cheers`/`wobbles`/`pulse`/`lockedShakes`, `panels[].pressed/offsetY/shadow`, `fonts[].status` (Sticker per Unit-Test mit Fake-Szene), Knopfversatz und Pop-Skalierung im Test-Hook; Szenarien oben in den Specs (Stempel nacheinander, Selbstaufräumen der Sticker, gedrückter Knopf, Hüpfen im Leerlauf, Wegfall bei reduzierter Bewegung).

## Risks / Trade-offs

- [Schriften laden auf iPhone langsamer oder gar nicht] → Preload-Link, 3-s-Zeitgrenze mit Systemrückfall, kleine woff2; Tests mit blockierten Dateien (Rückfall) und echtem Laden.
- [Schräge Karten verschieben Tippflächen oder Layoutprüfungen] → achsenparallele Tippfläche, Layoutprüfungen laufen unverändert, Winkel höchstens 5°.
- [Schatten und Konturen vergrößern Elemente über die Fläche hinaus] → Maße der Flächen enthalten den Schatten; `expectLayoutOk` prüft weiter die Lage im Spielfeld.
- [Raster macht Text schwer lesbar] → Punkte nur 12 % dunkler als der Grund, Text liegt auf weißen Sticker-Flächen oder `#111111` auf Gelb/Hellblau mit hohem Kontrast.
- [Idle-Tweens und Textur kosten Leistung auf älteren iPhones] → ein TileSprite, höchstens fünf Idle-Tweens, Shake nur kurz; Prüfung der Bildrate nicht im Scope, Beobachtung im PO-Test.
- [Änderungsumfang groß, viele Dateien] → Reihenfolge der Tasks: erst Tokens und Schrift, dann Bausteine, dann Szenen; jede Gruppe mit eigener Prüfung grün.

## Migration Plan

Keine Datenmigration (Spielstand unberührt). Rollback über Revert des PR. `COLORS` und `FONT_FAMILY` bleiben als Alias, bis alle Aufrufer umgestellt sind (Minispiele erst in #46).

## Open Questions

Keine, die das Bauen ändert. Beobachten im PO-Test: Gefällt die Stärke des Bildschirmwackelns (0,006) auf dem iPhone? Wert steht als Token.
