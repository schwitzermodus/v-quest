# Spec Delta

## ADDED Requirements

### Requirement: Robuste Veröffentlichung
Schlägt das Anlegen eines Pages-Deployments mit einem Serverfehler fehl, SHALL der Workflow es automatisch ein zweites Mal versuchen, bevor er als fehlgeschlagen gilt.

#### Scenario: Vorübergehender Serverfehler
- **WHEN** der erste Deploy-Versuch mit einem Serverfehler endet und der zweite gelingt
- **THEN** ist der neue Stand live und der Lauf gilt als erfolgreich

### Requirement: Live-Prüfung nach dem Deploy
Nach jedem Deploy SHALL ein Browser-Smoke-Test gegen die öffentliche URL laufen und dieselben Prüfungen wie vor dem Deploy ausführen. Schlägt er fehl, MUST der Lauf rot werden.

#### Scenario: Live-Seite fehlerhaft
- **WHEN** die veröffentlichte Seite Konsolenfehler oder 404-Anfragen erzeugt
- **THEN** schlägt der Lauf auf `main` fehl und der Orchestrator wird beim nächsten Schritt darauf aufmerksam

### Requirement: Merge nur mit Pflicht-Checks
`main` SHALL so geschützt sein, dass ein Pull Request nur mit grünen Pflicht-Checks „Prüfen und bauen“ und „Agenten-Review“ gemergt werden kann. Direkte Pushes auf `main` MUST abgelehnt werden.

#### Scenario: Merge ohne Review
- **WHEN** ein PR gemergt werden soll, dessen Agenten-Review fehlt oder blockiert
- **THEN** lehnt GitHub den Merge ab
