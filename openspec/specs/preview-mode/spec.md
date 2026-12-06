# preview-mode Specification

## Purpose

Der Vorschau-Modus lässt den Product Owner Freischaltung, Sterne und Lebenswerte am Gerät ausprobieren, solange es noch keine Minispiele gibt. Er ist nur über eine eigene Adresse erreichbar, immer als Vorschau gekennzeichnet und lässt den echten Spielstand unberührt.

## Requirements

### Requirement: Vorschau nur über die Adresse
Der Vorschau-Modus SHALL genau dann aktiv sein, wenn die Adresse des Spiels den Parameter `vorschau` enthält. Im Vorschau-Modus MUST jede Szene ein gut sichtbares Abzeichen „Vorschau“ zeigen. Ohne den Parameter MUST NOT ein Vorschau-Abzeichen oder ein Vorschau-Bedienelement erscheinen.

#### Scenario: Normale Adresse
- **WHEN** jemand das Spiel ohne `vorschau` in der Adresse öffnet, Jonas wählt und Station 1 antippt
- **THEN** erscheinen weder ein Abzeichen „Vorschau“ noch Knöpfe zum Ausprobieren von Ergebnissen

#### Scenario: Vorschau-Adresse
- **WHEN** jemand das Spiel mit `?vorschau` in der Adresse öffnet
- **THEN** zeigen die Stufenwahl und der Level-Pfad das Abzeichen „Vorschau“

### Requirement: Eigener Spielstand in der Vorschau
Im Vorschau-Modus SHALL das Spiel mit einem neuen Spielstand beginnen, unabhängig vom gespeicherten. Der Vorschau-Modus MUST NOT den gespeicherten Spielstand lesen, ändern oder überschreiben. Ein Neuladen im Vorschau-Modus MUST wieder mit einem neuen Spielstand beginnen.

#### Scenario: Gespeicherter Spielstand bleibt unberührt
- **WHEN** Jonas laut gespeichertem Spielstand an Station 1 3 Sterne hat und jemand die Vorschau öffnet und dort ein Ergebnis verbucht
- **THEN** zeigt der Pfad in der Vorschau nur das Vorschau-Ergebnis
- **AND** ist der gespeicherte Spielstand unverändert, und der lokale Speicher enthält dieselben Einträge wie vorher
- **AND** zeigt das Spiel ohne `vorschau` nach dem Neuladen wieder 3 Sterne an Station 1

#### Scenario: Neuladen in der Vorschau
- **WHEN** in der Vorschau ein Ergebnis verbucht wurde und die Seite mit `?vorschau` neu geladen wird
- **THEN** ist Jonas’ Station 1 offen mit 0 Sternen und alle weiteren Stationen sind gesperrt

### Requirement: Ergebnis ausprobieren
Im Vorschau-Modus SHALL das „Kommt bald!“-Overlay einer offenen Station als Vorschau gekennzeichnete Knöpfe für 0, 1, 2 und 3 Sterne zeigen. Ein Knopf MUST ein Ergebnis mit dieser Sternzahl für die Station nach den Regeln des Spielkerns verbuchen, das Overlay schließen und Pfad, Sternesumme und Lebenswerte-Leiste aktualisieren.

#### Scenario: Freischalten mit 1 Stern
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 der Knopf für 1 Stern angetippt wird
- **THEN** schließt sich das Overlay, Station 1 zeigt 1 gefüllten Stern, Station 2 ist offen und hervorgehoben, Station 3 bleibt gesperrt
- **AND** zeigt die Sternesumme „1 / 15“

#### Scenario: Nicht bestanden
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 der Knopf für 0 Sterne angetippt wird
- **THEN** bleibt Station 2 gesperrt und Station 1 bleibt hervorgehoben

#### Scenario: Bestes Ergebnis bleibt
- **WHEN** in der Vorschau an Station 1 erst 3 Sterne und danach 1 Stern verbucht werden
- **THEN** zeigt Station 1 3 gefüllte Sterne

### Requirement: Lebenswerte in der Vorschau
Ein Vorschau-Ergebnis SHALL jeden von der Station betroffenen Lebenswert um (Sterne − 1) × 5 ändern und die übrigen Lebenswerte unverändert lassen. Eine Station ohne betroffene Lebenswerte MUST keinen Lebenswert ändern.

#### Scenario: 3 Sterne im Wocheneinkauf
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 („Der große Wocheneinkauf“, betrifft Budget und Gelassenheit) 3 Sterne verbucht werden
- **THEN** zeigt die Leiste Beziehungen 50, Budget 60 und Gelassenheit 60

#### Scenario: 0 Sterne im Wocheneinkauf
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 0 Sterne verbucht werden
- **THEN** zeigt die Leiste Beziehungen 50, Budget 45 und Gelassenheit 45

#### Scenario: Quiz-Station
- **WHEN** in der Vorschau an der offenen Station 5 3 Sterne verbucht werden
- **THEN** bleiben alle drei Lebenswerte unverändert

### Requirement: Rahmen ausprobieren
Im Vorschau-Modus SHALL das „Kommt bald!“-Overlay einer offenen Station zusätzlich eine Schaltfläche „Rahmen ausprobieren“ zeigen, die das Platzhalter-Minispiel für diese Station startet. Ohne Vorschau-Modus MUST sie fehlen. Die bestehenden Knöpfe für 0 bis 3 Sterne MUST unverändert bleiben und weiter direkt verbuchen, ohne Ergebnis-Screen. Das Platzhalter-Spiel MUST wie jedes Minispiel verbuchen; der Vorschau-Spielstand im Arbeitsspeicher bleibt unberührt vom gespeicherten.

#### Scenario: Rahmen durchspielen
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 „Rahmen ausprobieren“ und dort „2 Sterne, ein Fehler“ gewählt wird
- **THEN** erscheint die Karte `whey-is-milk` mit „Neu im Lexikon“, danach der Ergebnis-Screen mit 2 Sternen, „Budget +5 → 55“ und „Gelassenheit +5 → 55“ und „Neu offen: Das Kleingedruckte“
- **AND** zeigt „Weiter“ den Pfad mit Sternesumme „2 / 15“, und das Lexikon enthält `whey-is-milk`

#### Scenario: Zurück aus dem Rahmen
- **WHEN** in der Vorschau das Overlay von Station 1 über „Rahmen ausprobieren“ in das Platzhalter-Spiel führt und jemand im Browser Zurück wählt
- **THEN** zeigt das Spiel den Pfad

#### Scenario: Ohne Vorschau
- **WHEN** jemand ohne `vorschau` in der Adresse Station 1 antippt
- **THEN** zeigt das Overlay keine Schaltfläche „Rahmen ausprobieren“

#### Scenario: Gespeicherter Spielstand bleibt unberührt
- **WHEN** in der Vorschau das Platzhalter-Spiel mit Karten gespielt wird
- **THEN** ist der gespeicherte Spielstand samt gesehener Karten unverändert und der lokale Speicher enthält dieselben Einträge wie vorher
