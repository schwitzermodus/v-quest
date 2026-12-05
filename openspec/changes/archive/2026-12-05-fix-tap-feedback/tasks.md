# Tasks

## 1. Hüpf-Rückmeldung

- [x] 1.1 Phaser-freie Hilfsfunktion in `src/ui/tapBounce.ts`: bricht eine laufende Rückmeldung ab, setzt die Größe auf den Ausgangswert und startet die neue Rückmeldung immer von dort; prüfen: Unit-Test in `tests/unit/tapBounce.test.ts` simuliert zehn schnelle Taps und zeigt, dass jede Rückmeldung von 100 % startet und am Ende genau 100 % erreicht wird
- [x] 1.2 `StartScene` nutzt die Hilfsfunktion statt eines eigenen Tweens; prüfen: im Browser zehnmal schnell klicken, der Titel hüpft jedes Mal und hat danach wieder dieselbe Breite wie vor dem ersten Klick
- [x] 1.3 Lint, Typecheck, Unit- und Smoke-Tests laufen lokal und auf dem PR grün

## 2. Abnahme

- [x] 2.1 Nach dem Merge auf dem iPhone schnell mehrfach tippen: Der Titel hüpft jedes Mal und bleibt nicht vergrößert (PO)
  - PO-Abnahme 2026-12-05 auf iPhone 17 Pro Max (Safari): Titel hüpft bei jedem Tippen, bleibt nicht vergrößert.

## Workflow follow-up

- Change nach Merge und PO-Abnahme archivieren.
