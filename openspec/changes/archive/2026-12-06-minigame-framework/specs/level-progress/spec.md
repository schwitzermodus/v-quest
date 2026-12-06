# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
