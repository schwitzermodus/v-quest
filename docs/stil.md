# Stilleitfaden: Pop-Comic

Verbindlich für alles, was man in V Quest sieht. Grundlage ist die Entscheidung des Product Owners vom 13.12.2026 für Stilrichtung B „Pop-Comic“ (Issue #45, Entwurf 390 × 844). Abweichende Werte werden zuerst hier geändert, dann im Code (`src/config.ts`, `PALETTE` und `STYLE`). Der Test `tests/unit/styleTokens.test.ts` vergleicht die Tabelle „Tokens“ mit dem Code.

## Charakter

Kräftig, frech, sticker- und comicartig, gut gelaunt. Wie ein Sticker-Album, in dem alles beim Anfassen leicht nachgibt. Nie hektisch, nie grell im Sinne von Werbung, nie strafend.

## Maßstab

Der Entwurf ist 390 Pixel breit, das Spielfeld 720 Spielpixel. Werte aus dem Entwurf werden mit Faktor etwa 1,85 umgerechnet und auf gerade Zahlen gerundet: 3 px Kontur werden 6, 3–4 px Schatten werden 8, 6 px werden 12, Ecken 12–16 px werden 24–30, Raster 12 px wird 22.

## Formen

- **Kontur:** schwarz `#111111`, 6 Spielpixel, um Karten, Knöpfe, Plaketten, Overlays, Sprechblasen und Sterne.
- **Schatten:** hart, ohne Weichzeichnung, gleiche Form wie die Fläche, nach rechts unten versetzt: 8 Spielpixel, hervorgehoben (nächste Station, Sticker, Ergebnis-Sterne) 12.
- **Status-Etiketten** (etwa „Bald verfügbar“ auf der Startkarte) sind keine Knöpfe und bleiben flach: Creme `#F4EFDF`, dünne Kontur 3, kein Schatten, Nunito. Alles, was zum Tippen auffordert („Los geht’s ›“, „TON AN“, „ZURÜCK“), ist ein Knopf-Sticker mit Kontur 6 und Schatten 8.
- **Ecken:** 24 bis 30 Spielpixel Radius.
- **Schrägstellung:** Karten stehen leicht schräg (Betrag 1° bis 5°, abwechselnd links und rechts, aus der Position berechnet, nie zufällig). Text steht immer gerade.
- **Hintergrund:** einfarbig mit Rasterpunkten (Halbton) im Abstand von 22 Spielpixeln, Punkte 12 % dunkler als der Grund. Das Raster ist ein vorberechnetes Kachelbild (einmal je Farbe) als Seitenhintergrund: Es füllt den ganzen sichtbaren Bereich (auch Ränder neben dem Spielfeld und die Safe Area am iPhone), passt sich je Szene in der Farbe an, liegt im Maßstab und Takt des Spielfelds hinter dem durchsichtigen Canvas und fängt keine Tipps ab.
- **Figuren:** die vorhandenen Grafiken bleiben, sie stehen auf einer Sticker-Plakette mit Kontur und Schatten.

## Farben

| Rolle | Farbe |
| --- | --- |
| Grund Start, Pfad, Ergebnis | Gelb `#FFE97A` |
| Grund Spiel (auch Minispiele), Lexikon | Hellblau `#CFEAF4` |
| Karten, Knöpfe, Plaketten | Weiß `#FFFFFF` |
| Gesperrt | `#F4EFDF` |
| Text, Kontur, Schatten | `#111111` |
| Erfolg | Grün `#3BB273` |
| Hinweis, Combo, Treffer-Sticker | Rot-Orange `#E4572E` |
| Sterne | Goldgelb `#FFC531` |

Akzente kommen aus den Figurenfarben: Tom `#E4572E`, Mia `#F2A541`, Jonas `#2E86AB`, Aylin `#A23B72`, Helga `#3BB273`. Text ist `#111111` auf hellem Grund; weißer Text nur auf kräftigen Flächen (Knöpfe, Sticker).

## Schrift

- **Lilita One** (400) für Überschriften, Knöpfe und Sticker. Knöpfe und Sticker in Großbuchstaben („NOCHMAL“, „ZACK! +1“); die Texte in `locales/de.json` bleiben normal geschrieben, die Anzeige schreibt groß.
- **Nunito** (700 und 900) für Fließtext, Werte und Plaketten.
- Beide stehen unter der SIL Open Font License und werden selbst ausgeliefert (`public/assets/fonts/`), nie von einem fremden Server. Lilita One ist die unveränderte Originaldatei (reservierter Name „Lilita“), Nunito ist auf die Gewichte 700 und 900 und den Zeichensatz beschränkt.
- **Zeichensatz:** Basis-Latein (U+0020–007E), Latin-1 (U+00A0–00FF) und „ “ ‚ ’ – — … × − € ‹ ›. Die Zeichen → ★ ✓ ✗ haben beide Schriften nicht; sie kommen aus der Systemschrift der Schriftliste. Sterne als Grafik werden als Form gezeichnet.
- Die Schriften sind geladen, bevor das erste Bild gezeichnet wird. Laden sie nicht innerhalb von 3 Sekunden, startet das Spiel mit der Systemschrift.
- Mindestens 32 Spielpixel Schrift, mindestens 100 × 100 Spielpixel Tippfläche. Der Stil ordnet sich diesen Werten unter.

## Rückmeldung und Bewegung

Jedes sichtbare Element bekommt Rückmeldung und Bewegung. Bei `prefers-reduced-motion: reduce` entfallen Wackeln, Hüpfen und Skalierungen; Pop und Stempel werden zu einer kurzen Einblendung (höchstens 150 ms). Informationen und Töne bleiben.

| Aktion | Rückmeldung |
| --- | --- |
| Karte antippen | hüpft (Skalierung 1,04), Ton `tap` |
| Knopf drücken | 2 nach unten, Schatten schrumpft auf 2 (gedrückter Sticker), Ton `tap`, Auslösen beim Loslassen |
| Station antippen | hüpft, Ton `tap`; die nächste Station pulsiert sanft (1,0 ↔ 1,05, 900 ms) mit Schatten 12 |
| Gesperrte Station | wackelt seitlich (±6, 200 ms), kein Fehlerton, freundliche Sprechblase |
| Overlay, Sprechblase | poppt von 0,9 auf 1,0 (180 ms) |
| Figur im Leerlauf | hüpft sanft 8 nach oben (600 ms hin, 600 ms zurück), je Figur versetzt |
| Ergebnis mit Sternen | Sterne stempeln einzeln (Abstand 300 ms, Einschlag 120 ms von 2,0 auf 1,0), je Einschlag Ton `star` und Bildschirmwackeln (80 ms, Stärke 0,006); danach jubelt die Figur |
| Ergebnis ohne Stern | keine Stempel, kein Wackeln; die Figur wippt freundlich einmal |
| Treffer (ab Change #46) | Sticker „ZACK! +1“ in Zacken-Sprechblase poppt 0,6 → 1,1 → 1 (250 ms), steht 600 ms, blendet aus (200 ms) |
| Serie (ab Change #46) | Sticker „COMBO ×n“, wächst je Stufe um 0,1 (höchstens 1,5) |

## Tokens

Spielpixel bzw. Millisekunden; Farben als Hex. Schlüssel wie in `src/config.ts`.

| Schlüssel | Wert |
| --- | --- |
| `PALETTE.ink` | `#111111` |
| `PALETTE.yellow` | `#FFE97A` |
| `PALETTE.sky` | `#CFEAF4` |
| `PALETTE.white` | `#FFFFFF` |
| `PALETTE.locked` | `#F4EFDF` |
| `PALETTE.success` | `#3BB273` |
| `PALETTE.hint` | `#E4572E` |
| `PALETTE.star` | `#FFC531` |
| `PALETTE.text` | `#111111` |
| `PALETTE.characters.tom` | `#E4572E` |
| `PALETTE.characters.mia` | `#F2A541` |
| `PALETTE.characters.jonas` | `#2E86AB` |
| `PALETTE.characters.aylin` | `#A23B72` |
| `PALETTE.characters.helga` | `#3BB273` |
| `STYLE.outline` | `6` |
| `STYLE.shadow` | `8` |
| `STYLE.shadowHighlight` | `12` |
| `STYLE.shadowPressed` | `2` |
| `STYLE.pressOffset` | `2` |
| `STYLE.labelOutline` | `3` |
| `STYLE.radius` | `24` |
| `STYLE.radiusLarge` | `30` |
| `STYLE.grid` | `22` |
| `STYLE.gridDarken` | `0.12` |
| `STYLE.tiltMin` | `1` |
| `STYLE.tiltMax` | `5` |
| `STYLE.shakeMs` | `80` |
| `STYLE.shakeIntensity` | `0.006` |
| `STYLE.stampIntervalMs` | `300` |
| `STYLE.stampImpactMs` | `120` |
| `STYLE.stampFromScale` | `2` |
| `STYLE.popFromScale` | `0.9` |
| `STYLE.popMs` | `180` |
| `STYLE.reducedFadeMs` | `150` |
| `STYLE.idleOffset` | `8` |
| `STYLE.idleMs` | `600` |

## Bausteine

Welche Datei was zeichnet (Sticker-Fläche, Raster, gedrückter Knopf, hüpfende Figur, Sticker), steht in `src/ui/README.md`.
