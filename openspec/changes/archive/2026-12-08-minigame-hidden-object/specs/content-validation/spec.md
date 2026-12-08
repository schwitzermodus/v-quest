# Spec Delta

## ADDED Requirements

### Requirement: Aufbau von Such-Leveln
Ein Level mit der Mechanik Such- & Wimmelbild MUST einen Such-Block haben, jedes andere Level MUST NOT einen haben. Der Block MUST eine Grundzeit von 30 bis 120 Sekunden, 2 bis 60 Zutaten und 1 bis 10 Listen enthalten; Zutaten- und Listen-IDs MUST im Level eindeutig sein, Namen als Textschlüssel vorliegen, und Kartenverweise MUST auf vorhandene Karten zeigen.

#### Scenario: Such-Level ohne Block
- **WHEN** ein Level mit Mechanik Such- & Wimmelbild keinen Such-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Block im falschen Level
- **WHEN** ein Level mit der Mechanik Reaktion & Geschick einen Such-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Doppelte Zutaten-ID
- **WHEN** zwei Zutaten eines Levels dieselbe ID haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Unbekannte Karte an einer Zutat
- **WHEN** eine Zutat auf die Karte `gibt-es-nicht` verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Karten-ID

#### Scenario: Fehlender Zutatenname
- **WHEN** der Namensschlüssel einer Zutat oder einer Liste in `locales/de.json` fehlt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

### Requirement: Stimmige Zutatenlisten
Jede Liste eines Such-Levels MUST 3 bis 8 Zutaten enthalten, nur auf Zutaten des Katalogs verweisen und keine Zutat doppelt nennen. Jede Zutat des Katalogs MUST in mindestens einer Liste vorkommen. Das Level MUST mindestens eine tierische und eine nicht tierische Zutat haben. Ein Kartenverweis MUST NOT an einer nicht tierischen Zutat stehen.

#### Scenario: Unbekannte Zutat in einer Liste
- **WHEN** eine Liste auf die Zutat `gibt-es-nicht` verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei, Liste und Zutaten-ID

#### Scenario: Zutat doppelt in einer Liste
- **WHEN** eine Liste „Gelatine“ zweimal nennt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Liste

#### Scenario: Zu lange Liste
- **WHEN** eine Liste 9 Zutaten nennt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Liste

#### Scenario: Ungenutzte Zutat
- **WHEN** eine Zutat im Katalog steht, aber in keiner Liste vorkommt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Karte an nicht tierischer Zutat
- **WHEN** die nicht tierische Zutat „Kakaobutter“ auf eine Karte verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Stimmige Listen
- **WHEN** jede Liste 3 bis 8 bekannte, verschiedene Zutaten nennt, jede Zutat vorkommt und nur tierische Zutaten Karten haben
- **THEN** besteht diese Prüfung
