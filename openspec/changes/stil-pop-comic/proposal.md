## Why

Start, Pfad und Minispiele wirken rudimentär (Issue #45). Der PO hat am 13.12.2026 die Stilrichtung B „Pop-Comic“ gewählt: kräftig, frech, stickerartig. Dieser Change macht daraus einen verbindlichen Leitfaden (`docs/stil.md`) und bringt Start, Pfad, Ergebnis und die gemeinsamen UI-Bausteine in diesen Stil. Die Schriften Lilita One und Nunito sind seit PR #50 (OFL) erlaubt.

## What Changes

- `docs/stil.md`: verbindlicher Stilleitfaden (Formen, Farben, Schrift, Rückmeldung und Bewegung, Tokens), abgeleitet aus dem PO-Kommentar in #45.
- Schriften Lilita One (Überschriften, Knöpfe) und Nunito (700 und 900, Fließtext, Werte) werden als woff2 selbst ausgeliefert, mit `OFL-<Name>.txt`, Eintrag in `assets/CREDITS.md` und Lizenz unter `assets/licenses/`. Sie sind geladen, bevor Phaser das erste Bild zeichnet.
- Design-Tokens in `src/config.ts` (Farben, Kontur, Schatten, Ecken, Raster, Schriften) ersetzen die bisherigen `COLORS` und `FONT_FAMILY`-Werte.
- Neue gemeinsame Zeichenbausteine: Sticker-Fläche mit Kontur und hartem Versatzschatten, Rasterpunkt-Hintergrund, gedrückter Knopf, hüpfende Figur.
- Start, Level-Pfad, Ergebnis-Screen, Overlays, Lebenswerte-Leiste, Hinweis-Sprechblase, Wissenskarte und Lexikon (soweit sie dieselben Bausteine nutzen) im Pop-Comic-Stil.
- Sterne im Ergebnis werden einzeln eingestempelt, mit kleinem Bildschirmwackeln.
- Neue wiederverwendbare Sticker „ZACK! +1“ und „COMBO ×n“ (Baustein plus Test). Der Einsatz in den Minispielen ist ausdrücklich Change #46.
- `prefers-reduced-motion` wird beachtet: Wackeln, Hüpfen und Pop-Skalierung entfallen oder werden zu kurzen Einblendungen.
- Mechanik und Regeln der Minispiele bleiben unverändert; sie erben nur Hintergrund und gemeinsame Bausteine.

## Capabilities

### New Capabilities
- `visual-style`: Stilleitfaden, Tokens, Schriften (ausgeliefert, vor dem ersten Zeichnen geladen), Konturen, Schatten, Raster, Bewegungsreduktion.
- `comic-ui`: Comic-Optik der gemeinsamen Bausteine und Szenen: Knöpfe, Karten, Overlays, Lebenswerte-Leiste, Hinweis, Wissenskarte, hüpfende Figuren.
- `sticker-feedback`: wiederverwendbare Sticker „ZACK! +1“ und „COMBO ×n“.

### Modified Capabilities
- `result-screen`: Sterne werden einzeln eingestempelt, mit Bildschirmwackeln und Ton.

## Annahmen

- **Spielpixel**: 3 px Kontur im Entwurf (390 px breit) entsprechen im Spielfeld (720 px breit) 6 Spielpixel; Schatten 3–4 px werden 6–8, hervorgehoben 6 px werden 12. Ecken 12–16 px werden 24–30. Raster 12 px Abstand wird 22 Spielpixel. Die Werte stehen als Tokens in `docs/stil.md`.
- Die Mindestschrift von 32 Spielpixeln und die 100-Pixel-Tippflächen bleiben; der Stil ordnet sich ihnen unter.
- Nunito wird nur in 700 und 900 ausgeliefert (Latin, woff2), Lilita One in 400; zusammen unter etwa 120 KB (Budget in der Inhaltsprüfung).
- Hellblau `#CFEAF4` gilt für Spielflächen (auch Minispiele erben es), Gelb `#FFE97A` für Start. Pfad und Ergebnis nutzen Gelb, Lexikon Hellblau.
- Wegen iOS-Safari wird per `FontFace` und `document.fonts.load` vor `new Phaser.Game` geladen; schlägt es nach 3 s fehl, startet das Spiel mit Systemschrift als Rückfall.
- Bildschirmwackeln: Kamera-Shake 80 ms, Stärke 0,006; bei reduzierter Bewegung entfällt es.
- Der Test-Hook meldet den Zustand von Schrift, Flächen (`pressed`, `offsetY`, `shadow`), Puls, Stempeln und Jubeln (`style`), damit Tests das echte Ergebnis prüfen können. Sticker haben keine Hook-Meldung und werden per Unit-Test mit Fake-Szene geprüft.
- Zeichensatz der Schriften: Basis-Latein (U+0020–007E), Latin-1 (U+00A0–00FF), „ “ ‚ ’ – — … × − → €; Unit-Test prüft, dass jedes Zeichen aus `locales/de.json` und `×` abgedeckt ist.
- Die CI-Browser sind Chromium-basiert; iPhone Safari prüft der PO live. Die Schrift-Ladelogik (`FontFace`) hängt an Standard-API und ist per Unit-Test mit Fake abgedeckt.
- Schnittlinie: Pflicht sind Task-Gruppen 1 bis 3.5 und 3.7. Task 3.6 (Wissenskarte, Lexikon) steht als letzte, trennbare Task; wird der PR zu groß, wird sie ein eigenes Issue. Die Sticker (2.4) bleiben im Change, weil #46 sie braucht und sie ein kleiner, in sich geschlossener Baustein sind; #46 ist von diesem Change abhängig.
- Zahl-Pop der Lebenswerte-Leiste entfällt (nur Füllstand gleitet wie bisher).

## Nicht im Scope

- Einsatz der Sticker, Combo-Logik, Produktflug und Fehler-Wackeln in den Minispielen (Change #46).
- Neue Figurengrafiken oder Animationsframes; Figuren hüpfen per Skalierung und Versatz der vorhandenen Grafik.
- Neue Töne; vorhandene Effekte (`tap`, `star`) werden wiederverwendet.
- Neue Inhalte, Texte außer den Sticker-Beschriftungen, Änderungen an Spielregeln.
- Eigene Gestaltung der Minispiel-Innenansichten (Change #46).

## Impact

- `docs/stil.md` (neu), `src/config.ts`, `src/main.ts`, `index.html`, `src/ui/*` (neue und angepasste Bausteine), `src/scenes/*`, `locales/de.json` (Sticker-Schlüssel), `public/assets/fonts/`, `assets/CREDITS.md`, `assets/licenses/`, `src/ui/README.md`, `CLAUDE.md` (Verweis auf `docs/stil.md` ist bereits vorgesehen).
- Tests: Unit (Tokens, Sticker, Stempel-Logik, Bewegungsreduktion), E2E (Schrift geladen, Kontur/Schatten-Objekte, Stempel), `screens.sh`-Bilder.
