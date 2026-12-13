# visual-style Specification

## Purpose

Der verbindliche Stilleitfaden `docs/stil.md` mit Tokens, ausgelieferten Schriften, Kontur, Schatten und Rasterhintergrund hält alles Sichtbare im Pop-Comic-Stil einheitlich, auch bei reduzierter Bewegung.

## Requirements

### Requirement: Verbindlicher Stilleitfaden
Das Projekt SHALL einen Leitfaden `docs/stil.md` enthalten, der Charakter, Formen, Farben, Schrift, Rückmeldung und Bewegung sowie die Design-Tokens des Pop-Comic-Stils beschreibt. Der Code MUST die Token-Werte aus `src/config.ts` beziehen; ein Test MUST prüfen, dass die Farben und Maße im Leitfaden mit den Tokens übereinstimmen.

#### Scenario: Leitfaden vorhanden
- **WHEN** die Tests laufen
- **THEN** existiert `docs/stil.md` und nennt Kontur `#111111`, die Grundfarben `#FFE97A`, `#CFEAF4`, `#FFFFFF`, `#F4EFDF`, die fünf Figurenfarben sowie Lilita One und Nunito

#### Scenario: Tokens stimmen mit dem Leitfaden überein
- **WHEN** der Token-Test die Werte aus `docs/stil.md` mit `src/config.ts` vergleicht
- **THEN** stimmen Konturfarbe, Konturstärke, Schattenversatz, Eckenradius, Rasterabstand und alle Farben überein

### Requirement: Schriften werden selbst ausgeliefert
Das Spiel SHALL Lilita One für Überschriften und Knöpfe sowie Nunito (700 und 900) für Fließtext und Werte als woff2 unter `public/assets/fonts/` ausliefern, nicht von einem fremden Server laden. Jede Schrift MUST ihren Lizenztext `OFL-<Name>.txt` im selben Ordner haben und mit Quelle, Urheber und Lizenz `OFL-1.1` in `assets/CREDITS.md` stehen; die Lizenz des Pakets liegt unter `assets/licenses/`. Alle Schriftdateien zusammen MUST höchstens 150 KB groß sein.

#### Scenario: Inhaltsprüfung
- **WHEN** `npm run content:check` läuft
- **THEN** besteht sie mit den Schriftdateien, ihren Lizenztexten und Credits-Einträgen

#### Scenario: Größenbudget
- **WHEN** die Größe aller Dateien unter `public/assets/fonts/` mit `.woff2` summiert wird
- **THEN** liegt sie bei höchstens 150 KB

#### Scenario: Kein Fremdserver
- **WHEN** das Spiel lädt
- **THEN** gehen keine Anfragen an Google Fonts oder andere Schriftserver

### Requirement: Schrift vor dem ersten Zeichnen geladen
Das Spiel SHALL die Schriften laden, bevor die erste Szene gezeichnet wird, damit kein Schriftwechsel sichtbar ist. Gelingt das Laden nicht innerhalb von 3 Sekunden, MUST das Spiel mit der Systemschrift als Rückfall starten und eine Warnung in die Konsole schreiben.

#### Scenario: Schrift geladen
- **WHEN** die Startszene erscheint
- **THEN** enthält `document.fonts` je ein `FontFace` mit Status `loaded` für Lilita One 400, Nunito 700 und Nunito 900 (`document.fonts.check` allein genügt nicht, es meldet auch für unbekannte Familien wahr)
- **AND** der Test-Hook meldet `style.fonts` mit Familie, Gewicht und Status je Schnitt und `style.fontsReady` als wahr
- **AND** ein Text in Lilita One ist messbar breiter oder schmaler als derselbe Text in der Rückfallschrift

#### Scenario: Kein Wechsel nach dem ersten Bild
- **WHEN** nach dem ersten Zeichnen 1 Sekunde vergangen ist
- **THEN** haben die Texte der Startszene dieselben Maße wie unmittelbar nach dem Erscheinen

#### Scenario: Laden schlägt fehl
- **WHEN** die Schriftdateien nicht erreichbar sind
- **THEN** erscheint die Startszene trotzdem innerhalb von 5 Sekunden mit Systemschrift
- **AND** `style.fontsReady` ist falsch

### Requirement: Kontur und harter Versatzschatten
Karten, Knöpfe, Plaketten, Overlays und Sprechblasen SHALL eine schwarze Kontur (`#111111`, 6 Spielpixel) und einen harten Versatzschatten ohne Weichzeichnung nach rechts unten haben: 8 Spielpixel Standard, 12 Spielpixel für hervorgehobene Elemente (nächste Station, Sticker, Ergebnis-Sterne). Ecken MUST 24 bis 30 Spielpixel Radius haben. Die vorhandenen Figurengrafiken bleiben unverändert, sie stehen auf einer Sticker-Plakette mit Kontur und Schatten.

#### Scenario: Standardfläche
- **WHEN** eine Figurenkarte auf der Startszene gezeichnet ist
- **THEN** meldet der Test-Hook in `style.panels` für ihre Fläche Kontur 6, Schatten (8, 8) und Eckenradius 24 bis 30

#### Scenario: Hervorgehobene Station
- **WHEN** der Pfad die nächste Station hervorhebt
- **THEN** hat diese Station Schatten (12, 12), die übrigen (8, 8)

### Requirement: Rasterpunkt-Hintergrund
Jede Szene SHALL einen einfarbigen Hintergrund mit Rasterpunkten (Halbton, 22 Spielpixel Abstand) in einem dunkleren Ton derselben Farbe haben: Gelb `#FFE97A` für Start, Pfad und Ergebnis, Hellblau `#CFEAF4` für Spiel und Lexikon. Das Raster MUST ein einziges Bild sein (vorberechnete Textur), nicht tausende Einzelobjekte, und darf keine Tippfläche abfangen.

#### Scenario: Startszene
- **WHEN** die Startszene erscheint
- **THEN** meldet der Test-Hook den Hintergrund `#FFE97A` mit Raster und Punktabstand 22

#### Scenario: Minispiel erbt
- **WHEN** ein Minispiel läuft
- **THEN** meldet der Test-Hook den Hintergrund `#CFEAF4` mit Raster, ohne dass das Minispiel dafür Code kennt

#### Scenario: Raster fängt keine Tipps
- **WHEN** jemand auf eine Karte über dem Raster tippt
- **THEN** reagiert die Karte wie bisher

### Requirement: Bewegung reduzieren
Das Spiel SHALL `prefers-reduced-motion: reduce` beachten. Dann MUST Bildschirmwackeln, Idle-Hüpfen und Wackeln entfallen, und Pop- und Stempel-Animationen werden zu einer kurzen Einblendung ohne Skalierung (höchstens 150 ms). Alle Informationen und Töne bleiben erhalten.

#### Scenario: Reduzierte Bewegung
- **WHEN** der Browser `prefers-reduced-motion: reduce` meldet und die Startszene erscheint
- **THEN** meldet der Test-Hook `style.reducedMotion` als wahr
- **AND** keine Figur hüpft im Leerlauf

#### Scenario: Normale Bewegung
- **WHEN** der Browser keine Einschränkung meldet
- **THEN** hüpfen die Figuren im Leerlauf und `style.reducedMotion` ist falsch

### Requirement: Lesbarkeit bleibt
Der Stil SHALL die Mindestwerte der Bedienung einhalten: Schrift mindestens 32 Spielpixel, Tippflächen mindestens 100 × 100 Spielpixel, Text nie schräg in Fließtext, ausreichender Kontrast (Text `#111111` auf hellem Grund).

#### Scenario: Layoutprüfungen
- **WHEN** die bestehenden Layoutprüfungen auf Start, Pfad, Ergebnis und Overlay in 375 × 635 laufen
- **THEN** bestehen sie unverändert
