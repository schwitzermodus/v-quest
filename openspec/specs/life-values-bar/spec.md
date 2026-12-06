# life-values-bar Specification

## Purpose

Die Lebenswerte-Leiste zeigt jederzeit, wie es der gespielten Figur bei Beziehungen, Budget und Gelassenheit geht, damit Entscheidungen in den Leveln sichtbar Gewicht bekommen.

## Requirements

### Requirement: Drei Lebenswerte sichtbar
Auf dem Level-Pfad SHALL eine Leiste die drei Lebenswerte der Figur in der Reihenfolge Beziehungen, Budget, Gelassenheit zeigen. Jeder Wert MUST mit Bezeichnung aus `locales/de.json`, seiner Zahl von 0 bis 100 und einem Füllstand im Verhältnis Wert zu 100 erscheinen.

#### Scenario: Neue Figur
- **WHEN** Jonas noch kein Ergebnis hat und sein Pfad erscheint
- **THEN** zeigt die Leiste „Beziehungen“ 50, „Budget“ 50 und „Gelassenheit“ 50, jeweils halb gefüllt

#### Scenario: Gespeicherte Werte
- **WHEN** Jonas laut Spielstand Beziehungen 70, Budget 45 und Gelassenheit 0 hat und sein Pfad erscheint
- **THEN** zeigt die Leiste 70, 45 und 0 mit Füllständen von 70 %, 45 % und 0 %

#### Scenario: Wert 0 ist kein Game Over
- **WHEN** ein Lebenswert von Jonas 0 ist
- **THEN** zeigt die Leiste 0 mit leerem Füllstand und alle offenen Stationen bleiben antippbar

### Requirement: Aktuelle Werte nach einem Ergebnis
Wird ein Ergebnis verbucht, während die Leiste sichtbar ist, SHALL die Leiste die neuen Werte ohne Neuladen zeigen.

#### Scenario: Ergebnis auf dem Pfad
- **WHEN** der Pfad von Jonas mit Budget 50 sichtbar ist und ein Ergebnis mit Budget +10 verbucht wird
- **THEN** zeigt die Leiste Budget 60, ohne dass die Seite neu geladen wurde
