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
Ein gültiges Ergebnis SHALL Sterne, Lebenswert-Änderungen und gesehene Karten gemeinsam verbuchen. Die Lebenswert-Änderungen MUST bei jedem verbuchten Versuch wirken, auch bei 0 Sternen und bei Wiederholungen.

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
- **THEN** nennt die Ablehnung genau einen Grund, und zwar den ersten in der festen Reihenfolge Figur, Sterne, Lebenswert-Änderungen, Karten, Station im Pfad, Station offen (hier: ungültige Sterne)

### Requirement: Sternesumme je Figur
Die Sternesumme einer Figur SHALL die Summe der besten Sternzahlen aller ihrer gespielten Stationen sein.

#### Scenario: Summe
- **WHEN** Jonas an Station 1 3 Sterne, an Station 2 1 Stern und an Station 3 0 Sterne hat
- **THEN** beträgt seine Sternesumme 4

#### Scenario: Neue Figur
- **WHEN** für Mia noch kein Ergebnis verbucht wurde
- **THEN** beträgt ihre Sternesumme 0

### Requirement: Gesehene Wissenskarten mit dem Ergebnis verbuchen
Ein Ergebnis SHALL optional eine Liste von Karten-IDs tragen. Ein gültiges Ergebnis MUST diese IDs zusammen mit Sternen und Lebenswert-Änderungen als gesehene Karten verbuchen, neue IDs hinten angehängt, bereits gesehene nicht erneut. Gesehene Karten gelten für den ganzen Spielstand, nicht je Figur.

#### Scenario: Neue Karte
- **WHEN** für Jonas an Station 1 ein Ergebnis mit der Karte `whey-is-milk` verbucht wird
- **THEN** ist `whey-is-milk` als gesehen verbucht

#### Scenario: Wiederholte Karte
- **WHEN** `whey-is-milk` bereits gesehen wurde und ein Ergebnis mit `whey-is-milk` und `vegan-label` verbucht wird
- **THEN** sind `whey-is-milk` und `vegan-label` je genau einmal gesehen, in dieser Reihenfolge

#### Scenario: Doppelte Karte im selben Ergebnis
- **WHEN** ein Ergebnis mit den Karten `whey-is-milk` und `whey-is-milk` verbucht wird
- **THEN** ist `whey-is-milk` genau einmal als gesehen verbucht

#### Scenario: Ohne Karten
- **WHEN** ein Ergebnis ohne Kartenliste verbucht wird
- **THEN** bleiben die gesehenen Karten unverändert

#### Scenario: Abgelehntes Ergebnis nimmt keine Karten auf
- **WHEN** ein Ergebnis für eine gesperrte Station mit der Karte `whey-is-milk` verbucht werden soll
- **THEN** wird es abgelehnt und `whey-is-milk` gilt nicht als gesehen

### Requirement: Ungültige Karten ablehnen
Besteht die Kartenliste eines Ergebnisses nicht aus nicht leeren Zeichenketten, SHALL das Ergebnis als Ganzes mit dem Grund „ungültige Karten“ abgelehnt werden. In der festen Prüfreihenfolge MUST dieser Grund nach den Lebenswert-Änderungen und vor „Station im Pfad“ stehen.

#### Scenario: Ungültige Karten
- **WHEN** ein Ergebnis mit einer leeren Zeichenkette als Karten-ID oder einer Zahl in der Liste verbucht werden soll
- **THEN** wird das Ergebnis als Ganzes abgelehnt und Sterne, Lebenswerte und gesehene Karten bleiben unverändert

#### Scenario: Reihenfolge der Gründe
- **WHEN** ein Ergebnis ungültige Karten und eine unbekannte Station enthält
- **THEN** nennt die Ablehnung den Grund „ungültige Karten“
