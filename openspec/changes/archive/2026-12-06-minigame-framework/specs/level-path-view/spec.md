# Spec Delta

## ADDED Requirements

### Requirement: Station mit Minispiel starten
Das Antippen einer offenen Station, für deren Mechanik ein Minispiel registriert ist, SHALL das Minispiel direkt starten, ohne „Kommt bald!“-Overlay. Der Verlaufseintrag MUST synchron im Tipp entstehen. Für gesperrte Stationen und Stationen ohne Minispiel ändert sich nichts.

#### Scenario: Minispiel starten
- **WHEN** für die Mechanik der offenen Station ein Minispiel registriert ist und jemand darauf tippt
- **THEN** läuft das Minispiel und ein Zurück des Browsers führt zum Pfad

### Requirement: Lexikon-Schaltfläche auf dem Pfad
Der Level-Pfad SHALL zwischen Lebenswerte-Leiste und Stationen eine große Schaltfläche zum Lexikon mit der Zahl der gesehenen Karten zeigen. Die Zahl MUST die bekannten gesehenen Karten zählen, also dieselbe Zahl wie das Lexikon nennen. Die Schaltfläche MUST bei Zahl 0 ebenfalls erscheinen. Die Stationen, ihre Titel und Sterne MUST dabei weiterhin vollständig im Spielfeld liegen, ohne sich zu überlappen, auch im Vorschau-Modus.

#### Scenario: Schaltfläche sichtbar
- **WHEN** der Pfad von Jonas bei neuem Spielstand erscheint
- **THEN** zeigt er die Lexikon-Schaltfläche mit „0 Karten“ und alle fünf Stationen samt Titel liegen vollständig im Spielfeld
- **AND** berührt der pulsierende Ring der nächsten Station weder die Lexikon-Schaltfläche noch eine andere Station

#### Scenario: Alles sichtbar im Vorschau-Modus
- **WHEN** der Pfad mit `?vorschau` in 375 × 635 Pixeln erscheint
- **THEN** überlappen sich Stationen, Titel, Sterne und Lexikon-Schaltfläche nicht
- **AND** berührt der pulsierende Ring der obersten Station weder die Lexikon-Schaltfläche noch die Nachbarstation

## MODIFIED Requirements

### Requirement: Browser-Verlauf führt zur beschriebenen Ansicht
Zurück und Vorwärts SHALL immer die Ansicht zeigen, zu der der Verlaufsschritt gehört: Stufenwahl, Pfad, Overlay, Minispiel (mit Karten und Ergebnis), Lexikon oder Karte. Zurück MUST von Karte zu Lexikon, sonst zum Pfad und von dort zur Stufenwahl führen. Kein Schritt MUST wirkungslos sein oder eine Schleife auslösen; Einträge zu nicht spielbaren Ansichten MUST zu Pfad bzw. Lexikon führen. Nach einem Neuladen SHALL Zurück wie bei einem frischen Aufruf wirken.

#### Scenario: Vorwärts zum Pfad
- **WHEN** jemand vom Pfad mit der Zurück-Schaltfläche zur Stufenwahl wechselt und im Browser Vorwärts wählt
- **THEN** erscheint der Pfad von Jonas

#### Scenario: Vorwärts zum Overlay
- **WHEN** jemand das Overlay von Station 1 mit „Alles klar“ schließt und im Browser Vorwärts wählt
- **THEN** erscheint das Overlay von Station 1 wieder über dem Pfad

#### Scenario: Zurück nach Neuladen auf dem Pfad
- **WHEN** jemand auf dem Pfad die Seite neu lädt und danach im Browser Zurück wählt
- **THEN** zeigt das Spiel nach dem Neuladen die Stufenwahl
- **AND** verlässt das erste Zurück das Spiel zur vorher besuchten Seite, wie bei einem frischen Aufruf

#### Scenario: Zurück nach Neuladen im Overlay
- **WHEN** jemand bei offenem Overlay die Seite neu lädt und danach im Browser Zurück wählt
- **THEN** zeigt das Spiel nach dem Neuladen die Stufenwahl
- **AND** verlässt das erste Zurück das Spiel zur vorher besuchten Seite, ohne wirkungslose Zwischenschritte

#### Scenario: Vorwärts zum Lexikon
- **WHEN** jemand vom Lexikon mit Zurück zum Pfad wechselt und im Browser Vorwärts wählt
- **THEN** erscheint das Lexikon

#### Scenario: Zurück von der Karte
- **WHEN** im Lexikon eine Karte geöffnet ist und jemand im Browser Zurück wählt
- **THEN** erscheint das Lexikon

#### Scenario: Neuladen im Lexikon
- **WHEN** jemand im Lexikon die Seite neu lädt und danach im Browser Zurück wählt
- **THEN** zeigt das Spiel nach dem Neuladen die Stufenwahl
- **AND** verlässt das erste Zurück das Spiel zur vorher besuchten Seite

#### Scenario: Vorwärts zu einem Spiel
- **WHEN** jemand aus dem Ergebnis-Screen mit Zurück zum Pfad wechselt und im Browser Vorwärts wählt
- **THEN** zeigt das Spiel nicht das Ergebnis, sondern startet bei offener Station das registrierte Minispiel bzw. in der Vorschau den Platzhalter neu, sonst zeigt es den Pfad

#### Scenario: Eintrag ohne Minispiel
- **WHEN** ein Verlaufseintrag zu einem Spiel einer Station erreicht wird, für deren Mechanik kein Minispiel registriert ist, und es ist weder Vorschau noch Platzhalter-Eintrag
- **THEN** zeigt das Spiel den Pfad
