## ADDED Requirements

### Requirement: Ton-Schalter in der Oberfläche
Die Oberfläche SHALL auf jeder Szene einen Ton-Schalter an derselben Stelle zeigen, ohne andere Tippflächen zu überdecken oder zu verkleinern.

#### Scenario: Alle Szenen
- **WHEN** Start, Level-Pfad, jedes Minispiel, die Quiz-Station, der Ergebnis-Screen und das Lexikon angezeigt werden
- **THEN** ist der Schalter sichtbar, mindestens 100 × 100 Spielpixel (mindestens 44 Bildschirmpixel) groß und überlappt keine andere Tippfläche

#### Scenario: Kleines Fenster
- **WHEN** das Spiel im Fenster 375 × 635 Pixel läuft
- **THEN** hat der Schalter neben dem Zurück-Knopf Platz, ohne ihn oder den Titel zu überdecken

#### Scenario: Beschriftung
- **WHEN** der Schalter angezeigt wird
- **THEN** kommt seine Beschriftung für Screenreader und Test-Hook aus `locales/de.json`
