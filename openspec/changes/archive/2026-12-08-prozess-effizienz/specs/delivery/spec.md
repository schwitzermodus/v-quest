## ADDED Requirements

### Requirement: Parallele Browser-Tests
Die Browser-Suite SHALL in der CI in mehreren parallelen Teilen laufen. Der Pflicht-Check „Prüfen und bauen“ MUST nur dann grün sein, wenn die statischen Prüfungen und jeder Teil der Browser-Suite erfolgreich waren; ein übersprungener oder abgebrochener Teil MUST als Fehler zählen.

#### Scenario: Ein Teil schlägt fehl
- **WHEN** ein Teil der Browser-Suite fehlschlägt und alle anderen Prüfungen grün sind
- **THEN** ist „Prüfen und bauen“ rot und der PR wird nicht gemergt

#### Scenario: Alles grün
- **WHEN** die statischen Prüfungen und alle Teile der Browser-Suite grün sind
- **THEN** ist „Prüfen und bauen“ grün

## MODIFIED Requirements

### Requirement: Live-Prüfung nach dem Deploy
Nach jedem Deploy SHALL ein Browser-Smoke-Test gegen die öffentliche URL laufen. Er MUST alle mit `@smoke` markierten Tests ausführen: mindestens Startszene, Stufenwahl, Pfad mit Overlay, Lexikon, Spielstand und einen Durchlauf je Minispiel. Schlägt er fehl, MUST der Lauf rot werden.

#### Scenario: Live-Seite fehlerhaft
- **WHEN** die veröffentlichte Seite Konsolenfehler oder 404-Anfragen erzeugt
- **THEN** schlägt der Lauf auf `main` fehl und der Orchestrator wird beim nächsten Schritt darauf aufmerksam

#### Scenario: Smoke-Teilmenge
- **WHEN** der Live-Smoke-Test läuft
- **THEN** führt er genau die mit `@smoke` markierten Tests in beiden Browser-Projekten aus
