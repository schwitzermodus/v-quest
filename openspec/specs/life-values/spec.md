# life-values Specification

## Purpose

Jede Figur hat drei Lebenswerte (Beziehungen, Budget, Gelassenheit), die Entscheidungen levelübergreifend Gewicht geben, ohne je zum Game Over zu führen.

## Requirements

### Requirement: Drei Lebenswerte je Figur
Jede Figur SHALL genau drei Lebenswerte haben: Beziehungen, Budget und Gelassenheit. Jeder Wert MUST eine ganze Zahl von 0 bis 100 sein. Eine Figur ohne bisherige Ergebnisse SHALL mit 50 in allen drei Werten beginnen. Die Werte einer Figur MUST unabhängig von den Werten anderer Figuren sein.

#### Scenario: Neue Figur
- **WHEN** die Lebenswerte von Jonas abgefragt werden, bevor ein Ergebnis für Jonas verbucht wurde
- **THEN** sind Beziehungen, Budget und Gelassenheit jeweils 50

#### Scenario: Figuren sind getrennt
- **WHEN** für Jonas ein Ergebnis mit Budget −20 verbucht wird
- **THEN** hat Jonas Budget 30
- **AND** hat Mia weiterhin Budget 50

### Requirement: Lebenswert-Änderungen verbuchen
Eine Lebenswert-Änderung SHALL zum aktuellen Wert addiert, zur nächsten ganzen Zahl gerundet und auf den Bereich 0 bis 100 begrenzt werden. Liegt die Summe genau auf einem halben Wert, MUST aufgerundet werden, also in Richtung größerer Zahl (47,5 → 48, auch bei negativen Änderungen). Lebenswerte ohne Änderung im Ergebnis MUST unverändert bleiben.

#### Scenario: Normale Änderung
- **WHEN** Jonas Gelassenheit 50 hat und ein Ergebnis mit Gelassenheit +10 verbucht wird
- **THEN** hat Jonas Gelassenheit 60
- **AND** bleiben Beziehungen und Budget unverändert

#### Scenario: Obergrenze
- **WHEN** Jonas Budget 95 hat und ein Ergebnis mit Budget +20 verbucht wird
- **THEN** hat Jonas Budget 100

#### Scenario: Untergrenze
- **WHEN** Jonas Beziehungen 5 hat und ein Ergebnis mit Beziehungen −20 verbucht wird
- **THEN** hat Jonas Beziehungen 0

#### Scenario: Gebrochene Änderung
- **WHEN** Jonas Budget 50 hat und ein Ergebnis mit Budget +2,4 verbucht wird
- **THEN** hat Jonas Budget 52

#### Scenario: Halber Wert bei negativer Änderung
- **WHEN** Jonas Budget 50 hat und ein Ergebnis mit Budget −2,5 verbucht wird
- **THEN** hat Jonas Budget 48

#### Scenario: Halber Wert bei positiver Änderung
- **WHEN** Jonas Budget 50 hat und ein Ergebnis mit Budget +2,5 verbucht wird
- **THEN** hat Jonas Budget 53

### Requirement: Kein Game Over
Ein Lebenswert von 0 MUST NOT das Spiel beenden oder das Verbuchen weiterer Ergebnisse verhindern.

#### Scenario: Weiterspielen bei 0
- **WHEN** Jonas Gelassenheit 0 hat und ein weiteres Ergebnis mit Gelassenheit −10 und 2 Sternen verbucht wird
- **THEN** wird das Ergebnis verbucht, Gelassenheit bleibt 0 und die Sterne zählen

#### Scenario: Erholung von 0
- **WHEN** Jonas Gelassenheit 0 hat und ein Ergebnis mit Gelassenheit +15 verbucht wird
- **THEN** hat Jonas Gelassenheit 15

### Requirement: Ungültige Lebenswert-Änderungen
Ein Ergebnis mit einer Änderung für einen unbekannten Lebenswert oder mit einer Änderung, die keine endliche Zahl ist, SHALL als Ganzes abgelehnt werden. Dabei MUST sich weder ein Lebenswert noch ein Stern ändern.

#### Scenario: Unbekannter Lebenswert
- **WHEN** ein Ergebnis eine Änderung für einen Lebenswert „Glück“ enthält
- **THEN** wird das Ergebnis abgelehnt und alle Lebenswerte und Sterne bleiben unverändert

#### Scenario: Keine Zahl
- **WHEN** ein Ergebnis für Budget den Wert „unendlich“ oder „keine Zahl“ enthält
- **THEN** wird das Ergebnis abgelehnt und alle Lebenswerte und Sterne bleiben unverändert
