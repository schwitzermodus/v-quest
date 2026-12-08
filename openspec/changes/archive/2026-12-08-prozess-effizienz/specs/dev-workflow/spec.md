## ADDED Requirements

### Requirement: Modellwahl je Rolle
Jeder Agent SHALL ein in seiner Definition festgelegtes Modell nutzen statt das Modell der Sitzung zu erben. Planung, Kritik, QA, Faktencheck und Umsetzung MUST standardmäßig ein mittleres Modell (Sonnet) nutzen; der Orchestrator SHALL den Entwickler nur bei neuer Spielmechanik oder nach einem gescheiterten Fix-Versuch mit dem größten Modell (Opus) starten.

#### Scenario: Routine-Change
- **WHEN** der Orchestrator einen Change ohne neue Spielmechanik umsetzen lässt
- **THEN** laufen alle Agenten auf Sonnet

#### Scenario: Neue Minispiel-Mechanik
- **WHEN** ein Change ein neues Minispiel-Modul einführt
- **THEN** startet der Orchestrator den Entwickler mit Opus

### Requirement: Testaufwand je Phase
Die volle Browser-Suite SHALL pro Change lokal genau einmal laufen, nach der Umsetzung durch den Orchestrator, und danach in der CI. Entwickler und QA MUST während ihrer Arbeit nur die vom Change betroffenen Browser-Tests ausführen; Lint, Typecheck, Inhaltsprüfung und Unit-Tests laufen bei ihnen immer vollständig.

#### Scenario: QA prüft einen Change
- **WHEN** die QA einen Change prüft, dessen volle Suite der Orchestrator bereits grün gemeldet hat
- **THEN** führt sie die statischen Prüfungen und die betroffenen Browser-Tests aus, nicht die ganze Suite

#### Scenario: Volle Suite rot
- **WHEN** die volle Suite beim Orchestrator fehlschlägt
- **THEN** geht die Ausgabe der fehlgeschlagenen Tests an den Entwickler, und nach der Korrektur läuft die volle Suite erneut

### Requirement: Kontext je Ordner
Regeln, die nur für einen Bereich gelten, SHALL in einer `CLAUDE.md` des jeweiligen Ordners stehen; die `CLAUDE.md` im Root MUST eine kompakte Projektkarte mit den übergreifenden Regeln bleiben. Der Orchestrator-Skill SHALL Details je Phase in Nachschlagedateien halten und wiederkehrende Befehlsfolgen als Skripte bereitstellen.

#### Scenario: Arbeit an einem Minispiel
- **WHEN** ein Agent Dateien unter `src/minigames/` bearbeitet
- **THEN** gelten für ihn die Regeln aus `src/minigames/CLAUDE.md`, ohne dass er Inhalts- oder E2E-Regeln lesen muss

#### Scenario: Prüfkette
- **WHEN** ein Agent die Prüfkette ausführt
- **THEN** nutzt er das Skript des Skills, das je Schritt nur „ok“ oder bei Fehlern die letzten Zeilen der Ausgabe zeigt
