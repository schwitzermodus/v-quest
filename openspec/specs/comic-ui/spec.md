# comic-ui Specification

## Purpose

Die gemeinsamen Bausteine im Pop-Comic-Stil (Knöpfe, Karten, Leiste, Hinweis, Overlay, Figuren) geben jeder Berührung sichtbare Rückmeldung und Bewegung, damit sich das Spiel lebendig und einheitlich anfühlt.

## Requirements

### Requirement: Gedrückte Knöpfe
Jeder Knopf SHALL beim Aufsetzen des Fingers (oder Mausdrucks) 2 Spielpixel nach unten rücken, sein Schatten MUST dabei auf 2 Spielpixel schrumpfen (gedrückter Sticker), und beim Loslassen oder Abbrechen kehrt er in die Ausgangslage zurück. Die bisherige Auslöse-Regel (Aktion beim Loslassen) und das Hüpfen der Karten bleiben.

#### Scenario: Aufsetzen und Loslassen
- **WHEN** jemand auf „Nochmal“ drückt und hält
- **THEN** meldet der Test-Hook in `style.panels` für den Knopf `pressed` wahr, `offsetY` 2 und `shadow` 2, gelesen aus dem echten Zeichenzustand
- **AND** nach dem Loslassen sind `pressed` falsch, `offsetY` 0 und `shadow` 8 wiederhergestellt

#### Scenario: Wegziehen
- **WHEN** der Finger auf einem Knopf aufsetzt und außerhalb des Knopfs losgelassen wird
- **THEN** springt der Knopf in die Ausgangslage zurück und löst nichts aus

#### Scenario: Schrift der Knöpfe
- **WHEN** ein Knopf mit Beschriftung gezeichnet ist
- **THEN** nutzt er Lilita One in Großbuchstaben (zum Beispiel „LOS!“) und hat mindestens 100 × 100 Spielpixel Tippfläche

### Requirement: Figurenkarten und Pfad im Sticker-Stil
Figurenkarten (Start) und Stationen (Pfad) SHALL weiße Sticker-Flächen mit Kontur und Schatten sein, gesperrte Flächen in `#F4EFDF`. Karten und Stationen MUST leicht schräg stehen (±1 bis ±5°), Texte darin nicht. Der Akzent jeder Figurenkarte ist die Farbe der Figur; die nächste Station ist hervorgehoben und größer (Schatten 12).

#### Scenario: Startszene
- **WHEN** die Startszene erscheint
- **THEN** zeigt sie fünf Karten in Weiß, Tom, Mia, Jonas, Aylin und Helga mit ihren Figurenfarben als Akzent
- **AND** die Karten stehen mit Winkeln zwischen 1° und 5° (Betrag) schräg und ihre Texte nicht

#### Scenario: Gesperrte Station
- **WHEN** der Pfad eine gesperrte Station zeigt
- **THEN** ist ihre Fläche `#F4EFDF` mit Schloss und ohne Sterne

#### Scenario: Nächste Station pulsiert
- **WHEN** der Pfad die nächste Station hervorhebt
- **THEN** meldet der Test-Hook `style.pulse` mit der ID dieser Station und deren Skalierung schwankt zwischen 1,0 und 1,05
- **AND** bei reduzierter Bewegung ist `style.pulse` null und die Skalierung bleibt 1,0

#### Scenario: Gesperrte Station wackelt
- **WHEN** jemand auf eine gesperrte Station tippt
- **THEN** wackelt die Station seitlich (±6 Spielpixel, 200 ms), `style.lockedShakes` steigt um 1 und es erscheint die freundliche Sprechblase ohne Fehlerton
- **AND** bei reduzierter Bewegung wackelt sie nicht, `lockedShakes` bleibt, die Sprechblase erscheint trotzdem

#### Scenario: Antippen bleibt
- **WHEN** jemand auf eine schräge Karte tippt
- **THEN** hüpft sie und löst ihre bisherige Aktion aus, die Tippfläche liegt vollständig im Spielfeld

### Requirement: Hüpfende Figuren
Figuren SHALL im Leerlauf sanft hüpfen (Versatz 8 Spielpixel nach oben, Dauer etwa 1,2 s, je Figur versetzt) und bei Erfolg jubeln (Sprung mit Drehung ±8° und kurzem Strecken). Das Hüpfen darf Tippflächen nicht verschieben und MUST bei reduzierter Bewegung entfallen.

#### Scenario: Idle-Hüpfen
- **WHEN** die Startszene 2 Sekunden steht
- **THEN** hat sich die Höhe mindestens einer Figur zwischen zwei Messungen verändert, ihre Tippfläche nicht

#### Scenario: Jubeln bei Erfolg
- **WHEN** der Ergebnis-Screen für einen Versuch mit mindestens 1 Stern erscheint
- **THEN** jubelt die Figur der Station einmal beim Erscheinen und der Test-Hook zählt `style.cheers` um 1 mehr

#### Scenario: Kein Jubeln ohne Stern
- **WHEN** der Ergebnis-Screen mit 0 Sternen erscheint
- **THEN** wippt die Figur freundlich einmal, `style.wobbles` steigt um 1, `style.cheers` bleibt
- **AND** bei reduzierter Bewegung wippt sie nicht (`wobbles` bleibt)

### Requirement: Gemeinsame Bausteine im Stil
Lebenswerte-Leiste, Hinweis-Sprechblase, Overlays („Kommt bald!“, „Bereit?“), Wissenskarte und Lexikon SHALL dieselben Sticker-Flächen mit Kontur und Schatten nutzen. Die Hinweis-Sprechblase MUST einen Zacken oder Schwanz haben, freundlich formuliert bleiben und weiterhin keine Tipps abfangen. Die Lebenswerte-Leiste zeigt die Füllstände mit Kontur auf `#FFFFFF`; Bezeichnung, Zahl und Füllstand ändern sich nicht.

#### Scenario: Lebenswerte-Leiste
- **WHEN** der Pfad von Jonas erscheint
- **THEN** zeigt die Leiste weiterhin 50, 50, 50 mit Füllständen von 50 % und meldet Kontur und Schatten

#### Scenario: Hinweis
- **WHEN** jemand auf eine nicht verfügbare Figurenkarte tippt
- **THEN** erscheint die Sprechblase mit Kontur, Schatten und Schwanz, verschwindet nach 2,5 s und fängt in der Zwischenzeit keine Tipps ab

#### Scenario: Wissenskarte
- **WHEN** eine Wissenskarte geöffnet wird
- **THEN** zeigt sie Thema, Text und Quelle auf einer Sticker-Fläche, Texte bleiben mindestens 32 Spielpixel groß

#### Scenario: Overlay
- **WHEN** ein Overlay geöffnet wird
- **THEN** poppt seine Fläche von 0,9 auf 1,0 ein (kurz, höchstens 200 ms) und schließt weiterhin per Hintergrund-Tipp

### Requirement: Minispiele erben nur den Rahmen
Minispiele SHALL von diesem Change nur Hintergrund, Schrift und gemeinsame Bausteine (Knöpfe, Hinweis, Pause, Ergebnis) erben; Mechanik, Regeln, Werte und Ziel-IDs MUST unverändert bleiben.

#### Scenario: Bestehende Minispiel-Tests
- **WHEN** die bestehenden Minispiel-Tests (Reaktion, Wimmelbild, Puzzle, Dialog, Quiz) laufen
- **THEN** bestehen sie ohne Änderung an Erwartungen zu Regeln und Ergebnissen
