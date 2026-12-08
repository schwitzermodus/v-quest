# Proposal

## Why

Im ersten Lauf mit aufgeteilten Browser-Tests (PR #27) brauchte ein Teil 17 Minuten, die anderen 2,5 bis 4,5. Davon gingen 11,5 Minuten an die Browser-Installation über einen langsamen Paketspiegel (51 kB/s); die Tests selbst dauerten 5,5 Minuten, weil die langen Spielläufe nur im Projekt `mobil-hochkant` laufen und gebündelt in einem Teil landen. Issue #29.

## What Changes

- **Playwright-Container:** Die Browser-Tests und der Live-Smoke-Test laufen im offiziellen Image `mcr.microsoft.com/playwright:v<Version>-noble`. Chromium und Systempakete sind darin enthalten, der apt-Schritt entfällt. Die Version liest ein kurzer Job aus `package-lock.json`, damit Image und `@playwright/test` immer zusammenpassen.
- **Aufteilung nach Projekt:** Das Touch-Projekt `mobil-hochkant` läuft in vier Teilen, das Desktop-Projekt in zwei. Der Pflicht-Check „Prüfen und bauen“ bleibt unverändert und wartet auf alle sechs.

**Nicht im Scope:** mehr Worker pro Teil (Zeitschwellen der Tests könnten unter Last kippen), Zeitmessung je Test für eine gewichtete Verteilung.

## Annahmen

1. Das Container-Image lädt in unter einer Minute; damit ist jeder Teil nach etwa 1 bis 1,5 Minuten Einrichtung bei den Tests.
2. Vier Touch-Teile verteilen die langen Spielläufe aus `reaction`, `hidden-object` und `sizes` auf mehrere Teile.

## Capabilities

### New Capabilities
- keine

### Modified Capabilities
- `delivery`: Browser-Tests laufen in einer festen, zur Testbibliothek passenden Browser-Umgebung

## Impact

`.github/workflows/ci.yml`, `tests/e2e/CLAUDE.md`, `docs/workflow.md`.
