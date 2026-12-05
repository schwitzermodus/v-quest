# delivery Specification

## Purpose

Jeder Stand des Spiels wird automatisch geprüft. Nur geprüfte Stände vom Hauptzweig gehen öffentlich auf GitHub Pages live, damit der Product Owner jederzeit den aktuellen Stand anspielen kann.

## Requirements

### Requirement: Automatische Prüfung jedes Stands
Jeder Push und jeder Pull Request SHALL automatisch Lint, Typecheck, Unit-Tests, den Produktions-Build und einen Browser-Smoke-Test durchlaufen. Das Ergebnis SHALL am Pull Request sichtbar sein.

#### Scenario: Pull Request mit grünen Checks
- **WHEN** ein Pull Request geöffnet oder aktualisiert wird und alle Prüfungen bestehen
- **THEN** zeigt der Pull Request einen erfolgreichen Status

#### Scenario: Pull Request mit Fehler
- **WHEN** eine der Prüfungen fehlschlägt, etwa ein Typfehler oder ein fest einprogrammierter Text
- **THEN** zeigt der Pull Request einen fehlgeschlagenen Status mit Verweis auf den fehlgeschlagenen Schritt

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
