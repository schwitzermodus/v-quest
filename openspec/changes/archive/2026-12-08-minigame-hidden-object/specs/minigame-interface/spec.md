# Spec Delta

## MODIFIED Requirements

### Requirement: Registry der Minispiele
Das Spiel SHALL jeder Mechanik höchstens ein Minispiel zuordnen. Das Antippen einer offenen Station, deren Mechanik ein Minispiel hat, MUST dieses Minispiel direkt starten (Ausnahme: Vorschau-Modus, siehe `preview-mode`). Hat die Mechanik keines, MUST das „Kommt bald!“-Overlay erscheinen. Registriert sind die Minispiele für Reaktion & Geschick und für Such- & Wimmelbild; Puzzle & Kombinieren, Dialog-Duell und Quiz haben noch keines.

#### Scenario: Station mit Minispiel
- **WHEN** für die Mechanik Reaktion & Geschick ein Minispiel registriert ist und jemand ohne Vorschau-Modus auf die offene Station 1 tippt
- **THEN** startet das Minispiel für `jonas-01` ohne Overlay

#### Scenario: Station 2 mit Minispiel
- **WHEN** Jonas an Station 1 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 2 tippt
- **THEN** startet das Such-Minispiel für `jonas-02` ohne Overlay

#### Scenario: Registrierte Mechaniken
- **WHEN** das Spiel die Registry für alle Mechaniken abfragt
- **THEN** liefert sie für Reaktion & Geschick das Wocheneinkauf-Minispiel, für Such- & Wimmelbild das Minispiel „Das Kleingedruckte“ und für alle anderen Mechaniken keines

#### Scenario: Station ohne Minispiel
- **WHEN** für die Mechanik kein Minispiel registriert ist und jemand auf die offene Station tippt
- **THEN** erscheint das „Kommt bald!“-Overlay

#### Scenario: Quiz-Station
- **WHEN** jemand auf die offene Quiz-Station tippt, solange keine Quiz-Station gebaut ist
- **THEN** erscheint das „Kommt bald!“-Overlay mit dem Quiz-Text
