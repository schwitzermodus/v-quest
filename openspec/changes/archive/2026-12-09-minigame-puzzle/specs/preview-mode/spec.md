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
- **WHEN** Jonas an Station 1, Station 2 und Station 3 je 1 Stern hat und jemand ohne `vorschau` in der Adresse Station 4 antippt
- **THEN** zeigt das „Kommt bald!“-Overlay keine Schaltfläche „Rahmen ausprobieren“
- **AND** erscheint beim Antippen von Station 1 oder Station 2 ohne `vorschau` weder ein Overlay noch diese Schaltfläche, sondern das Spiel startet

#### Scenario: Gespeicherter Spielstand bleibt unberührt
- **WHEN** in der Vorschau das Platzhalter-Spiel mit Karten gespielt wird
- **THEN** ist der gespeicherte Spielstand samt gesehener Karten unverändert und der lokale Speicher enthält dieselben Einträge wie vorher
