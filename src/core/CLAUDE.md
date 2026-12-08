# Regeln für die Spiellogik

API und Rechenregeln: `README.md` in diesem Ordner.

- `src/core` bleibt frei von Phaser und DOM, damit Vitest es ohne Browser testet.
- Spielstand nur über `SaveRepository`; nie direkt `localStorage` in Spiellogik oder Szenen. Formatänderungen brauchen eine neue Version mit Migration und Test.
- Lebenswerte bleiben 0–100, es gibt kein Game Over.
