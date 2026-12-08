# delivery Specification

## Purpose

Jeder Stand des Spiels wird automatisch geprüft. Nur geprüfte Stände vom Hauptzweig gehen öffentlich auf GitHub Pages live, damit der Product Owner jederzeit den aktuellen Stand anspielen kann.

## Requirements

### Requirement: Automatische Prüfung jedes Stands
Jeder Push und jeder Pull Request SHALL automatisch Lint, Typecheck, die Inhaltsprüfung (Schemas, Querverweise, Textschlüssel, Quellenpflicht), Unit-Tests, den Produktions-Build und einen Browser-Smoke-Test durchlaufen. Das Ergebnis SHALL am Pull Request sichtbar sein.

#### Scenario: Pull Request mit grünen Checks
- **WHEN** ein Pull Request geöffnet oder aktualisiert wird und alle Prüfungen bestehen
- **THEN** zeigt der Pull Request einen erfolgreichen Status

#### Scenario: Pull Request mit Fehler
- **WHEN** eine der Prüfungen fehlschlägt, etwa ein Typfehler oder ein fest einprogrammierter Text
- **THEN** zeigt der Pull Request einen fehlgeschlagenen Status mit Verweis auf den fehlgeschlagenen Schritt

#### Scenario: Wissenskarte ohne Quelle
- **WHEN** ein Pull Request eine Wissenskarte ohne Quelle enthält
- **THEN** schlägt der Schritt „Inhalte prüfen“ fehl und der Pull Request zeigt einen fehlgeschlagenen Status

### Requirement: Veröffentlichung nur nach bestandenen Prüfungen
Ein Stand auf `main` SHALL nur dann auf GitHub Pages veröffentlicht werden, wenn alle Prüfungen für genau diesen Stand bestanden sind. Pull Requests MUST NOT veröffentlicht werden.

#### Scenario: Merge mit grünen Checks
- **WHEN** ein Stand auf `main` landet und alle Prüfungen bestehen
- **THEN** ist er wenige Minuten später unter `https://schwitzermodus.github.io/v-quest/` spielbar

#### Scenario: Roter Stand auf main
- **WHEN** ein Stand auf `main` eine Prüfung nicht besteht
- **THEN** bleibt der zuletzt veröffentlichte Stand online

#### Scenario: Pull Request
- **WHEN** ein Pull Request alle Prüfungen besteht
- **THEN** ändert sich der veröffentlichte Stand nicht

### Requirement: Lauffähig unter dem Pages-Unterpfad
Der veröffentlichte Build SHALL unter dem Unterpfad `/v-quest/` vollständig funktionieren, ohne fehlende Dateien.

#### Scenario: Aufruf der Pages-URL
- **WHEN** jemand `https://schwitzermodus.github.io/v-quest/` öffnet
- **THEN** lädt das Spiel die Startszene, ohne dass Netzwerkanfragen mit Status 404 auftreten

### Requirement: Robuste Veröffentlichung
Schlägt das Anlegen eines Pages-Deployments mit einem Serverfehler fehl, SHALL der Workflow es automatisch ein zweites Mal versuchen, bevor er als fehlgeschlagen gilt.

#### Scenario: Vorübergehender Serverfehler
- **WHEN** der erste Deploy-Versuch mit einem Serverfehler endet und der zweite gelingt
- **THEN** ist der neue Stand live und der Lauf gilt als erfolgreich

### Requirement: Live-Prüfung nach dem Deploy
Nach jedem Deploy SHALL ein Browser-Smoke-Test gegen die öffentliche URL laufen. Er MUST alle mit `@smoke` markierten Tests ausführen: mindestens Startszene, Stufenwahl, Pfad mit Overlay, Lexikon, Spielstand und einen Durchlauf je Minispiel. Schlägt er fehl, MUST der Lauf rot werden.

#### Scenario: Live-Seite fehlerhaft
- **WHEN** die veröffentlichte Seite Konsolenfehler oder 404-Anfragen erzeugt
- **THEN** schlägt der Lauf auf `main` fehl und der Orchestrator wird beim nächsten Schritt darauf aufmerksam

#### Scenario: Smoke-Teilmenge
- **WHEN** der Live-Smoke-Test läuft
- **THEN** führt er genau die mit `@smoke` markierten Tests in beiden Browser-Projekten aus

### Requirement: Merge nur mit Pflicht-Checks
`main` SHALL so geschützt sein, dass ein Pull Request nur mit grünen Pflicht-Checks „Prüfen und bauen“ und „Agenten-Review“ gemergt werden kann. Direkte Pushes auf `main` MUST abgelehnt werden.

#### Scenario: Merge ohne Review
- **WHEN** ein PR gemergt werden soll, dessen Agenten-Review fehlt oder blockiert
- **THEN** lehnt GitHub den Merge ab

### Requirement: Parallele Browser-Tests
Die Browser-Suite SHALL in der CI in mehreren parallelen Teilen laufen, in einer Browser-Umgebung, deren Version mit der installierten Testbibliothek übereinstimmt und die keine Pakete aus dem Netz nachinstallieren muss. Der Pflicht-Check „Prüfen und bauen“ MUST nur dann grün sein, wenn die statischen Prüfungen und jeder Teil der Browser-Suite erfolgreich waren; ein übersprungener oder abgebrochener Teil MUST als Fehler zählen.

#### Scenario: Ein Teil schlägt fehl
- **WHEN** ein Teil der Browser-Suite fehlschlägt und alle anderen Prüfungen grün sind
- **THEN** ist „Prüfen und bauen“ rot und der PR wird nicht gemergt

#### Scenario: Alles grün
- **WHEN** die statischen Prüfungen und alle Teile der Browser-Suite grün sind
- **THEN** ist „Prüfen und bauen“ grün

#### Scenario: Neue Version der Testbibliothek
- **WHEN** `@playwright/test` im Lockfile auf eine neue Version gehoben wird
- **THEN** laufen die Browser-Tests ohne weitere Änderung in der Browser-Umgebung derselben Version
