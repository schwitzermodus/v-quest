# Spec Delta

## MODIFIED Requirements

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
- **WHEN** Jonas an Station 1 und Station 2 je 1 Stern hat und jemand ohne `vorschau` in der Adresse Station 3 antippt
- **THEN** zeigt das „Kommt bald!“-Overlay keine Schaltfläche „Rahmen ausprobieren“
- **AND** erscheint beim Antippen von Station 1 oder Station 2 ohne `vorschau` weder ein Overlay noch diese Schaltfläche, sondern das Spiel startet

#### Scenario: Gespeicherter Spielstand bleibt unberührt
- **WHEN** in der Vorschau das Platzhalter-Spiel mit Karten gespielt wird
- **THEN** ist der gespeicherte Spielstand samt gesehener Karten unverändert und der lokale Speicher enthält dieselben Einträge wie vorher

### Requirement: Echtes Spiel in der Vorschau starten
Im Vorschau-Modus SHALL das Antippen einer offenen Station mit registriertem Minispiel ein Overlay öffnen, das statt „Kommt bald!“ den Titel „Bereit?“, den Stationstitel, die Spielart, die betroffenen Lebenswerte und die Schaltfläche „Spiel starten“ zeigt, dazu „Alles klar“, die Knöpfe 0 bis 3 Sterne und „Rahmen ausprobieren“. „Spiel starten“ MUST das echte Minispiel starten und dabei den Overlay-Eintrag im Verlauf ersetzen.

#### Scenario: Wocheneinkauf in der Vorschau
- **WHEN** jemand mit `?vorschau` bei neuem Spielstand auf Station 1 tippt
- **THEN** erscheint das Overlay mit „Bereit?“, „Der große Wocheneinkauf“, „Spiel starten“, den Knöpfen 0 bis 3 Sterne und „Rahmen ausprobieren“, ohne den Text „Kommt bald!“

#### Scenario: Kleingedrucktes in der Vorschau
- **WHEN** jemand mit `?vorschau` bei neuem Spielstand an Station 1 den Knopf für 1 Stern wählt und danach auf Station 2 tippt
- **THEN** erscheint das Overlay mit „Bereit?“, „Das Kleingedruckte“, „Such- & Wimmelbild“, „Gelassenheit“, „Spiel starten“, den Knöpfen 0 bis 3 Sterne und „Rahmen ausprobieren“, ohne den Text „Kommt bald!“
- **AND** startet „Spiel starten“ die Einführung des Kleingedruckten mit Abzeichen „Vorschau“, und ein Tipp auf die Mitte eines Zutatenfeldes wirkt auf genau dieses Feld

#### Scenario: Spiel starten und zurück
- **WHEN** jemand im Overlay der Vorschau „Spiel starten“ wählt und danach im Browser Zurück wählt
- **THEN** erscheint zuerst die Einführung des Wocheneinkaufs mit Abzeichen „Vorschau“ und nach dem Zurück der Pfad, nicht das Overlay

#### Scenario: Vorschau-Ergebnis aus dem echten Spiel
- **WHEN** in der Vorschau bei neuem Spielstand eine Runde des Wocheneinkaufs mit 5 Produkten im Wagen, 0 Fehlgriffen und ohne gescheiterten Kauf durch Zeitablauf endet
- **THEN** werden 1 Stern, Budget 50 und Gelassenheit 45 nach den Regeln des Wocheneinkaufs verbucht (nicht nach der Vorschau-Formel), Station 2 ist in der Vorschau offen
- **AND** sind der gespeicherte Spielstand und der lokale Speicher unverändert

#### Scenario: Layout des Overlays
- **WHEN** das Overlay von Station 1 oder Station 2 in der Vorschau in einem Fenster von 375 × 635 Pixeln erscheint
- **THEN** ist die Overlay-Karte höchstens 1100 Spielpixel hoch, lässt oben mindestens 80 Spielpixel freien Hintergrund, und die Layout-Prüfungen bestehen
