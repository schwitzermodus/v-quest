# Regeln für Minispiele

Schnittstelle, Host und Beispiele: `README.md` in diesem Ordner.

- Ein Minispiel bekommt Leveldaten, Lebenswerte und `seed` (`MinigameInput`) und meldet genau ein Ergebnis über `host.finish` (Sterne, Lebenswert-Änderungen, Karten-IDs).
- **Minispiele verbuchen und navigieren nie selbst:** kein Zugriff auf Session, Spielstand, `localStorage`, `history`, `navigation`/`playFlow` und kein `scene.start/stop/switch/launch/run`. Der Guardrail-Test `tests/unit/minigames-guardrails.test.ts` prüft das.
- **Zufall nur aus `input.seed`** über die gemeinsamen Helfer in `shared/random.ts` (`nextRandom`, `mulberry32`, `shuffle`); `Math.random` ist hier verboten. Mit `?seed=<zahl>` ist ein Lauf reproduzierbar, der Startwert erscheint nie als Text.
- Regeln ohne Phaser in `rules.ts` mit Unit-Tests; Darstellung und Eingabe in `index.ts` bzw. Views. Was mehrere Minispiele brauchen, liegt in `shared/` (Zufall, Uhr, Textumbruch, Runden-Bausteine wie Schaltfläche, Pause-Tafel, Abschluss-Banner; Übersicht im README) und wird nicht kopiert.
- Mindestgrößen aus `src/config.ts`: Tippfläche `MIN_TAP_SIZE` (100), Schrift `MIN_FONT_SIZE` (32) Spielpixel. Spielfeld 720 × 1280.
- `host.publish(state)` legt einen eingefrorenen Schnappschuss für Tests in `window.__VQUEST__`; nie für Spiellogik nutzen.
- Neues Modul: in `registry.ts` eintragen, Hook-Typ in `host.ts`, ein Durchlauf-Test mit `{ tag: '@smoke' }` (siehe `tests/e2e/CLAUDE.md`).
