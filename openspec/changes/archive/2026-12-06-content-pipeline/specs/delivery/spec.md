# Spec Delta

## MODIFIED Requirements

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
