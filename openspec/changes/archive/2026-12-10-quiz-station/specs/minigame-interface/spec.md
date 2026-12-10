## MODIFIED Requirements

### Requirement: Registry der Minispiele
Das Spiel SHALL jeder Mechanik höchstens ein Minispiel zuordnen. Das Antippen einer offenen Station, deren Mechanik ein Minispiel hat, MUST dieses Minispiel direkt starten (Ausnahme: Vorschau-Modus, siehe `preview-mode`). Hat die Mechanik keines, MUST das „Kommt bald!“-Overlay erscheinen. Registriert sind die Minispiele für Reaktion & Geschick, Such- & Wimmelbild, Puzzle & Kombinieren, Dialog-Duell und Quiz.

#### Scenario: Station mit Minispiel
- **WHEN** für die Mechanik Reaktion & Geschick ein Minispiel registriert ist und jemand ohne Vorschau-Modus auf die offene Station 1 tippt
- **THEN** startet das Minispiel für `jonas-01` ohne Overlay

#### Scenario: Station 2 mit Minispiel
- **WHEN** Jonas an Station 1 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 2 tippt
- **THEN** startet das Such-Minispiel für `jonas-02` ohne Overlay

#### Scenario: Station 3 mit Minispiel
- **WHEN** Jonas an Station 1 und Station 2 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 3 tippt
- **THEN** startet das Puzzle-Minispiel für `jonas-03` ohne Overlay

#### Scenario: Station 4 mit Minispiel
- **WHEN** Jonas an Station 1 bis Station 3 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 4 tippt
- **THEN** startet das Dialog-Minispiel für `jonas-04` ohne Overlay

#### Scenario: Quiz-Station
- **WHEN** Jonas an Station 1 bis Station 4 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 5 tippt
- **THEN** startet das Quiz für `jonas-05` ohne Overlay

#### Scenario: Registrierte Mechaniken
- **WHEN** das Spiel die Registry für alle Mechaniken abfragt
- **THEN** liefert sie für Reaktion & Geschick das Wocheneinkauf-Minispiel, für Such- & Wimmelbild das Minispiel „Das Kleingedruckte“, für Puzzle & Kombinieren das Minispiel „Kuchen ohne Ei“, für Dialog-Duell das Minispiel „Sonntagsessen bei Mias Eltern“ und für Quiz die Quiz-Station „Die erste Woche“

#### Scenario: Station ohne Minispiel
- **WHEN** für die Mechanik kein Minispiel registriert ist (etwa in einem Test mit einer leeren Registry) und jemand auf die offene Station tippt
- **THEN** erscheint das „Kommt bald!“-Overlay
