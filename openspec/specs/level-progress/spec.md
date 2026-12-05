# level-progress Specification

## Purpose

Sterne messen, wie gut eine Station gelöst wurde, und schalten entlang des Level-Pfads einer Figur die nächste Station frei. Ergebnisse werden dabei immer vollständig oder gar nicht verbucht.

## Requirements

### Requirement: Sterne je Versuch
Ein Versuch an einer Station SHALL 0, 1, 2 oder 3 Sterne ergeben, wobei 0 Sterne „nicht bestanden“ bedeutet. Ein Ergebnis mit einer anderen Sternzahl MUST als Ganzes abgelehnt werden, ohne dass sich Sterne oder Lebenswerte ändern.

#### Scenario: Gültige Sterne
- **WHEN** für Jonas an Station 1 ein Ergebnis mit 2 Sternen verbucht wird
- **THEN** hat Jonas an Station 1 2 Sterne

#### Scenario: Ungültige Sternzahl
- **WHEN** ein Ergebnis mit 4, −1 oder 1,5 Sternen verbucht werden soll
- **THEN** wird das Ergebnis abgelehnt und Sterne und Lebenswerte bleiben unverändert

### Requirement: Bestes Ergebnis zählt
Je Figur und Station SHALL die höchste bisher erreichte Sternzahl gespeichert bleiben. Ein schlechterer Versuch MUST NOT die Sterne verringern. Eine noch nie gespielte Station SHALL als „nicht gespielt“ erkennbar sein, unterscheidbar von 0 Sternen.

#### Scenario: Verbesserung
- **WHEN** Jonas an Station 1 1 Stern hat und ein Versuch mit 3 Sternen verbucht wird
- **THEN** hat Jonas an Station 1 3 Sterne

#### Scenario: Schlechterer Versuch
- **WHEN** Jonas an Station 1 2 Sterne hat und ein Versuch mit 1 Stern verbucht wird
- **THEN** hat Jonas an Station 1 weiterhin 2 Sterne

#### Scenario: Nicht gespielt
- **WHEN** Station 2 von Jonas noch nie verbucht wurde
- **THEN** gilt sie als nicht gespielt
- **AND** nach einem Versuch mit 0 Sternen gilt sie als gespielt mit 0 Sternen

### Requirement: Freischaltung entlang des Level-Pfads
Für einen Level-Pfad als geordnete Liste von Stationen SHALL die erste Station immer offen sein. Jede weitere Station SHALL genau dann offen sein, wenn die direkt vorherige Station mindestens 1 Stern hat. Offene Stationen MUST beliebig oft wiederholbar sein.

#### Scenario: Neuer Pfad
- **WHEN** Jonas noch kein Ergebnis hat
- **THEN** ist Station 1 offen und alle weiteren Stationen sind gesperrt

#### Scenario: Freischaltung ab 1 Stern
- **WHEN** Jonas an Station 1 1 Stern erreicht
- **THEN** ist Station 2 offen und Station 3 bleibt gesperrt

#### Scenario: Nicht bestanden
- **WHEN** Jonas an Station 1 nur 0 Sterne erreicht
- **THEN** bleibt Station 2 gesperrt

#### Scenario: Wiederholen
- **WHEN** Jonas Station 1 und 2 mit Sternen abgeschlossen hat und Station 1 erneut spielt
- **THEN** wird das Ergebnis für Station 1 verbucht und Station 2 bleibt offen

### Requirement: Gesperrte Stationen nicht verbuchbar
Ein Ergebnis für eine gesperrte Station oder für eine Station, die nicht im übergebenen Level-Pfad vorkommt, SHALL als Ganzes abgelehnt werden, ohne dass sich Sterne oder Lebenswerte ändern.

#### Scenario: Gesperrte Station
- **WHEN** für Jonas ein Ergebnis an Station 3 verbucht werden soll, während Station 3 gesperrt ist
- **THEN** wird das Ergebnis abgelehnt und Sterne und Lebenswerte bleiben unverändert

#### Scenario: Unbekannte Station
- **WHEN** ein Ergebnis für eine Station verbucht werden soll, die nicht im Level-Pfad steht
- **THEN** wird das Ergebnis abgelehnt und Sterne und Lebenswerte bleiben unverändert

### Requirement: Ergebnis als Ganzes verbuchen
Ein gültiges Ergebnis SHALL Sterne und Lebenswert-Änderungen gemeinsam verbuchen. Die Lebenswert-Änderungen MUST bei jedem verbuchten Versuch wirken, auch bei 0 Sternen und bei Wiederholungen.

#### Scenario: Erfolgreicher Versuch
- **WHEN** für Jonas an Station 1 ein Ergebnis mit 3 Sternen, Budget −5 und Gelassenheit +10 verbucht wird
- **THEN** hat Jonas an Station 1 3 Sterne, Budget 45 und Gelassenheit 60

#### Scenario: Nicht bestandener Versuch
- **WHEN** für Jonas an Station 1 ein Ergebnis mit 0 Sternen und Gelassenheit −10 verbucht wird
- **THEN** hat Jonas Gelassenheit 40 und Station 2 bleibt gesperrt

#### Scenario: Abgelehntes Ergebnis
- **WHEN** ein Ergebnis aus einem beliebigen Grund abgelehnt wird
- **THEN** nennt die Ablehnung den Grund für die Entwicklung und es wird nichts verbucht und nichts gespeichert

#### Scenario: Ergebnis ohne Figur
- **WHEN** ein Ergebnis ohne Figur oder mit leerer Figurenangabe verbucht werden soll
- **THEN** wird es mit dem Grund „ungültige Figur“ abgelehnt, es wird nichts verbucht und nichts gespeichert

#### Scenario: Mehrere Fehler zugleich
- **WHEN** ein Ergebnis mehrere Fehler enthält, etwa 4 Sterne für eine gesperrte Station
- **THEN** nennt die Ablehnung genau einen Grund, und zwar den ersten in der festen Reihenfolge Figur, Sterne, Lebenswert-Änderungen, Station im Pfad, Station offen (hier: ungültige Sterne)

### Requirement: Sternesumme je Figur
Die Sternesumme einer Figur SHALL die Summe der besten Sternzahlen aller ihrer gespielten Stationen sein.

#### Scenario: Summe
- **WHEN** Jonas an Station 1 3 Sterne, an Station 2 1 Stern und an Station 3 0 Sterne hat
- **THEN** beträgt seine Sternesumme 4

#### Scenario: Neue Figur
- **WHEN** für Mia noch kein Ergebnis verbucht wurde
- **THEN** beträgt ihre Sternesumme 0
