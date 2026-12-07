# Spec Delta

## ADDED Requirements

### Requirement: Echtes Spiel in der Vorschau starten
Im Vorschau-Modus SHALL das Antippen einer offenen Station mit registriertem Minispiel ein Overlay öffnen, das statt „Kommt bald!“ den Titel „Bereit?“, den Stationstitel, die Spielart, die betroffenen Lebenswerte und die Schaltfläche „Spiel starten“ zeigt, dazu „Alles klar“, die Knöpfe 0 bis 3 Sterne und „Rahmen ausprobieren“. „Spiel starten“ MUST das echte Minispiel starten und dabei den Overlay-Eintrag im Verlauf ersetzen.

#### Scenario: Wocheneinkauf in der Vorschau
- **WHEN** jemand mit `?vorschau` bei neuem Spielstand auf Station 1 tippt
- **THEN** erscheint das Overlay mit „Bereit?“, „Der große Wocheneinkauf“, „Spiel starten“, den Knöpfen 0 bis 3 Sterne und „Rahmen ausprobieren“, ohne den Text „Kommt bald!“

#### Scenario: Spiel starten und zurück
- **WHEN** jemand im Overlay der Vorschau „Spiel starten“ wählt und danach im Browser Zurück wählt
- **THEN** erscheint zuerst die Einführung des Wocheneinkaufs mit Abzeichen „Vorschau“ und nach dem Zurück der Pfad, nicht das Overlay

#### Scenario: Vorschau-Ergebnis aus dem echten Spiel
- **WHEN** in der Vorschau bei neuem Spielstand eine Runde des Wocheneinkaufs mit 5 Produkten im Wagen, 0 Fehlgriffen und ohne gescheiterten Kauf durch Zeitablauf endet
- **THEN** werden 1 Stern, Budget 50 und Gelassenheit 45 nach den Regeln des Wocheneinkaufs verbucht (nicht nach der Vorschau-Formel), Station 2 ist in der Vorschau offen
- **AND** sind der gespeicherte Spielstand und der lokale Speicher unverändert

#### Scenario: Layout des Overlays
- **WHEN** das Overlay von Station 1 in der Vorschau in einem Fenster von 375 × 635 Pixeln erscheint
- **THEN** ist die Overlay-Karte höchstens 1100 Spielpixel hoch, lässt oben mindestens 80 Spielpixel freien Hintergrund, und die Layout-Prüfungen bestehen

## MODIFIED Requirements

### Requirement: Ergebnis ausprobieren
Im Vorschau-Modus SHALL das Overlay jeder offenen Station („Kommt bald!“ bzw. „Bereit?“ bei Stationen mit Minispiel) als Vorschau gekennzeichnete Knöpfe für 0, 1, 2 und 3 Sterne zeigen. Ein Knopf MUST ein Ergebnis mit dieser Sternzahl für die Station nach den Regeln des Spielkerns verbuchen, das Overlay schließen und Pfad, Sternesumme und Lebenswerte-Leiste aktualisieren, ohne ein Spiel zu starten.

#### Scenario: Freischalten mit 1 Stern
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 der Knopf für 1 Stern angetippt wird
- **THEN** schließt sich das Overlay, Station 1 zeigt 1 gefüllten Stern, Station 2 ist offen und hervorgehoben, Station 3 bleibt gesperrt
- **AND** zeigt die Sternesumme „1 / 15“, und kein Spiel ist gestartet

#### Scenario: Nicht bestanden
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 der Knopf für 0 Sterne angetippt wird
- **THEN** bleibt Station 2 gesperrt und Station 1 bleibt hervorgehoben

#### Scenario: Bestes Ergebnis bleibt
- **WHEN** in der Vorschau an Station 1 erst 3 Sterne und danach 1 Stern verbucht werden
- **THEN** zeigt Station 1 3 gefüllte Sterne

### Requirement: Lebenswerte in der Vorschau
Ein Ergebnis über die Vorschau-Knöpfe 0 bis 3 Sterne oder über das Platzhalter-Minispiel SHALL jeden von der Station betroffenen Lebenswert um (Sterne − 1) × 5 ändern und die übrigen Lebenswerte unverändert lassen. Eine Station ohne betroffene Lebenswerte MUST keinen Lebenswert ändern. Ein echtes Minispiel MUST auch in der Vorschau nach seinen eigenen Regeln verbuchen, nicht nach dieser Formel.

#### Scenario: 3 Sterne im Wocheneinkauf
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 („Der große Wocheneinkauf“, betrifft Budget und Gelassenheit) über den Knopf 3 Sterne verbucht werden
- **THEN** zeigt die Leiste Beziehungen 50, Budget 60 und Gelassenheit 60

#### Scenario: 0 Sterne im Wocheneinkauf
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 über den Knopf 0 Sterne verbucht werden
- **THEN** zeigt die Leiste Beziehungen 50, Budget 45 und Gelassenheit 45

#### Scenario: Quiz-Station
- **WHEN** in der Vorschau an der offenen Station 5 3 Sterne verbucht werden
- **THEN** bleiben alle drei Lebenswerte unverändert

#### Scenario: Echtes Spiel in der Vorschau
- **WHEN** in der Vorschau eine echte Runde des Wocheneinkaufs mit 3 Sternen, voller Liste ohne Fehlgriff und 2 € Rest endet
- **THEN** zeigt die Leiste Budget 50 und Gelassenheit 55, nicht Budget 60 und Gelassenheit 60

### Requirement: Rahmen ausprobieren
Im Vorschau-Modus SHALL das Overlay jeder offenen Station („Kommt bald!“ bzw. „Bereit?“) zusätzlich eine Schaltfläche „Rahmen ausprobieren“ zeigen, die das Platzhalter-Minispiel für diese Station startet. Ohne Vorschau-Modus MUST sie fehlen. Die Knöpfe für 0 bis 3 Sterne MUST unverändert bleiben und weiter direkt verbuchen, ohne Ergebnis-Screen. Das Platzhalter-Spiel MUST wie jedes Minispiel verbuchen; der Vorschau-Spielstand im Arbeitsspeicher bleibt unberührt vom gespeicherten.

#### Scenario: Rahmen durchspielen
- **WHEN** in der Vorschau bei neuem Spielstand an Station 1 „Rahmen ausprobieren“ und dort „2 Sterne, ein Fehler“ gewählt wird
- **THEN** erscheint die Karte `whey-is-milk` mit „Neu im Lexikon“, danach der Ergebnis-Screen mit 2 Sternen, „Budget +5 → 55“ und „Gelassenheit +5 → 55“ und „Neu offen: Das Kleingedruckte“
- **AND** zeigt „Weiter“ den Pfad mit Sternesumme „2 / 15“, und das Lexikon enthält `whey-is-milk`

#### Scenario: Zurück aus dem Rahmen
- **WHEN** in der Vorschau das Overlay von Station 1 über „Rahmen ausprobieren“ in das Platzhalter-Spiel führt und jemand im Browser Zurück wählt
- **THEN** zeigt das Spiel den Pfad

#### Scenario: Ohne Vorschau
- **WHEN** Jonas an Station 1 1 Stern hat und jemand ohne `vorschau` in der Adresse Station 2 antippt
- **THEN** zeigt das „Kommt bald!“-Overlay keine Schaltfläche „Rahmen ausprobieren“
- **AND** erscheint beim Antippen von Station 1 ohne `vorschau` weder ein Overlay noch diese Schaltfläche, sondern das Spiel startet

#### Scenario: Gespeicherter Spielstand bleibt unberührt
- **WHEN** in der Vorschau das Platzhalter-Spiel mit Karten gespielt wird
- **THEN** ist der gespeicherte Spielstand samt gesehener Karten unverändert und der lokale Speicher enthält dieselben Einträge wie vorher
