# character-art Specification

## Purpose

Die Figuren erscheinen als Grafik aus einem freien Charakter-Pack, eingefärbt mit ihrer Farbe aus den Leveldaten, mit farbigen Formen als Rückfall.

## Requirements

### Requirement: Figurengrafik mit eigener Farbe
Das Spiel SHALL jede Figur mit Grafik aus einem freien Charakter-Pack (CC0) darstellen und mit dem Feld `color` der Figur aus den Leveldaten einfärben, sodass alle fünf Figuren an Farbe unterscheidbar sind.

#### Scenario: Startbildschirm
- **WHEN** die Startszene erscheint
- **THEN** zeigt jede der fünf Figurenkarten ihre Grafik in der Figurenfarbe; die vier nicht verfügbaren bleiben als „bald verfügbar“ erkennbar

#### Scenario: Pfad und Dialog
- **WHEN** der Level-Pfad von Jonas oder das Dialog-Minispiel mit Tom und Mia angezeigt wird
- **THEN** erscheinen die jeweiligen Figuren mit ihrer eigenen Farbe

#### Scenario: Farbe kommt aus den Daten
- **WHEN** das Feld `color` einer Figur im JSON geändert wird
- **THEN** ändert sich ihre Darstellung ohne Codeänderung

### Requirement: Rückfall auf Formen
Das Spiel SHALL bei fehlender oder fehlerhaft geladener Grafik die bisherigen Formen in der Figurenfarbe zeigen.

#### Scenario: Atlas nicht ladbar
- **WHEN** die Figurengrafik nicht geladen werden kann
- **THEN** erscheinen farbige Formen statt der Grafik, alle Texte und Tippflächen bleiben unverändert

### Requirement: Größenbudget
Neue Assets SHALL zusammen höchstens 1,5 MB groß sein.

#### Scenario: Prüfung
- **WHEN** die Inhaltsprüfung läuft
- **THEN** schlägt sie fehl, wenn die Summe der Dateien unter `public/assets/` 1,5 MB übersteigt
