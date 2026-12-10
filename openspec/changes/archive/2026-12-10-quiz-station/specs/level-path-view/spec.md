## MODIFIED Requirements

### Requirement: Offene Station antippen
Das Antippen einer offenen Station SHALL ein Overlay „Kommt bald!“ öffnen, solange es für die Station kein spielbares Minispiel gibt. Das Overlay MUST Titel und Spielart der Station, ihre betroffenen Lebenswerte (falls vorhanden) und einen freundlichen Hinweis zeigen, dass das Spiel bald kommt. Dabei MUST nichts verbucht und nichts gespeichert werden.

#### Scenario: Quiz-Station antippen
- **WHEN** Jonas an Station 1 bis Station 4 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 5 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Quiz „Die erste Woche“ startet

#### Scenario: Station 4 antippen
- **WHEN** Jonas an Station 1 bis Station 3 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 4 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Spiel „Sonntagsessen bei Mias Eltern“ startet

#### Scenario: Station 1 antippen
- **WHEN** jemand ohne Vorschau-Modus auf die offene Station 1 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Spiel „Der große Wocheneinkauf“ startet

#### Scenario: Station 2 antippen
- **WHEN** Jonas an Station 1 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 2 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Spiel „Das Kleingedruckte“ startet

#### Scenario: Station 3 antippen
- **WHEN** Jonas an Station 1 und Station 2 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 3 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Spiel „Kuchen ohne Ei“ startet

#### Scenario: Station ohne Minispiel antippen
- **WHEN** eine offene Station eine Mechanik ohne registriertes Minispiel hat (Testdaten mit leerer Registry) und jemand darauf tippt
- **THEN** erscheint das Overlay mit Titel und Spielart und einem freundlichen Hinweis, dass das Spiel bald kommt
- **AND** spricht der Hinweis bei einer Quiz-Station vom Quiz und nicht von einem Minispiel

#### Scenario: Nichts wird verbucht
- **WHEN** jemand das Overlay einer offenen Station öffnet und wieder schließt
- **THEN** sind Sterne, Lebenswerte und gespeicherter Spielstand unverändert

### Requirement: Browser-Verlauf führt zur beschriebenen Ansicht
Zurück und Vorwärts SHALL immer die Ansicht zeigen, zu der der Verlaufsschritt gehört: Stufenwahl, Pfad, Overlay, Minispiel (mit Karten und Ergebnis), Lexikon oder Karte. Zurück MUST von Karte zu Lexikon, sonst zum Pfad und von dort zur Stufenwahl führen. Kein Schritt MUST wirkungslos sein oder eine Schleife auslösen; Einträge zu nicht spielbaren Ansichten MUST zu Pfad bzw. Lexikon führen. Nach einem Neuladen SHALL Zurück wie bei einem frischen Aufruf wirken.

#### Scenario: Vorwärts zum Pfad
- **WHEN** jemand vom Pfad mit der Zurück-Schaltfläche zur Stufenwahl wechselt und im Browser Vorwärts wählt
- **THEN** erscheint der Pfad von Jonas

#### Scenario: Vorwärts zum Overlay
- **WHEN** Jonas an Station 1 bis Station 4 je 1 Stern hat und jemand im Vorschau-Modus das Overlay von Station 5 („Bereit?“) mit „Alles klar“ schließt und im Browser Vorwärts wählt
- **THEN** erscheint das Overlay von Station 5 wieder über dem Pfad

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

#### Scenario: Veralteter Overlay-Eintrag einer Station mit Minispiel
- **WHEN** ohne Vorschau-Modus ein Verlaufseintrag zum Overlay von Station 1 oder Station 2 erreicht wird (etwa aus einem älteren Stand des Spiels)
- **THEN** zeigt das Spiel den Pfad ohne Overlay und startet kein Spiel

#### Scenario: Vorwärts zum Wocheneinkauf
- **WHEN** jemand den Wocheneinkauf mit Zurück abbricht und im Browser Vorwärts wählt
- **THEN** startet das Spiel frisch mit der Einführung, und vom abgebrochenen Versuch ist nichts verbucht
