# Spec Delta

## ADDED Requirements

### Requirement: Aufbau von Puzzle-Leveln
Ein Level mit der Mechanik Puzzle & Kombinieren MUST einen Puzzle-Block haben, jedes andere Level MUST NOT einen haben. Der Block MUST ein Grundgeld von 1 bis 20 Euro und 1 bis 4 Schritte enthalten; jeder Schritt MUST eine ID, einen Namens- und einen Fragenschlüssel und genau 4 Zutaten haben, jede Zutat ID, Namensschlüssel, passt ja/nein, Preis (ganze Euro 0 bis 9) und optional eine Karte. Schritt- und Zutaten-IDs MUST im Level eindeutig sein. Alle Schlüssel MUST in `locales/de.json` existieren.

#### Scenario: Puzzle-Level ohne Block
- **WHEN** ein Level mit Mechanik Puzzle & Kombinieren keinen Puzzle-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Block im falschen Level
- **WHEN** ein Level mit der Mechanik Such- & Wimmelbild einen Puzzle-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Doppelte Zutaten-ID
- **WHEN** zwei Zutaten eines Levels dieselbe ID haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Fehlender Name
- **WHEN** der Namensschlüssel einer Zutat in `locales/de.json` fehlt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

### Requirement: Stimmige Puzzle-Zutaten
Jeder Schritt eines Puzzle-Levels MUST mindestens 2 passende und mindestens 1 nicht passende Zutat haben. Eine Karte MUST NOT an einer passenden Zutat hängen und MUST in den Karten existieren. Die Summe der billigsten passenden Zutaten aller Schritte MUST höchstens das Grundgeld betragen, damit die Runde ohne Budget lösbar ist.

#### Scenario: Schritt ohne nicht passende Zutat
- **WHEN** alle vier Zutaten eines Schritts passen
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schritt

#### Scenario: Karte an passender Zutat
- **WHEN** die passende Zutat „Apfelmus“ auf eine Karte verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Unbekannte Karte
- **WHEN** eine Zutat auf die Karte `gibt-es-nicht` verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Karten-ID

#### Scenario: Zu knappes Grundgeld
- **WHEN** die billigsten passenden Zutaten zusammen 5 € kosten und das Grundgeld 4 € beträgt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei
