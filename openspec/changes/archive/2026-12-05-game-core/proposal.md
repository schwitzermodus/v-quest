# Proposal

## Why

Das Spiel zeigt bisher nur eine Startszene und merkt sich nichts. Level-Pfad, Minispiele und Quiz-Station (Changes 4 bis 10) brauchen einen gemeinsamen Spielkern, der Sterne, Lebenswerte und Fortschritt nach festen Regeln verbucht und so speichert, dass ein Neuladen nichts verliert. Kommt der Kern jetzt und ohne Phaser, prüfen Unit-Tests die Spielregeln, bevor die erste Szene sie benutzt.

## What Changes

- **Lebenswerte:** Jede Figur hat drei Lebenswerte (Beziehungen, Budget, Gelassenheit) als ganze Zahlen von 0 bis 100. Änderungen werden auf diesen Bereich begrenzt. Bei 0 geht es weiter, es gibt nie ein Game Over.
- **Sterne:** Ein Versuch ergibt 0 bis 3 Sterne (0 = nicht bestanden). Pro Station zählt das beste Ergebnis. Die Sternesumme je Figur ist abrufbar.
- **Fortschritt:** Auf einem geordneten Level-Pfad ist die erste Station immer offen, jede weitere öffnet sich ab 1 Stern auf der vorigen. Offene Stationen lassen sich beliebig oft wiederholen.
- **Ergebnis verbuchen:** Ein Ergebnis (Sterne plus Lebenswert-Änderungen) wird als Ganzes verbucht oder als Ganzes abgelehnt, etwa bei ungültigen Sternen oder einer gesperrten Station.
- **Spielstand:** Nach jedem verbuchten Ergebnis wird automatisch lokal im Browser gespeichert, hinter einem austauschbaren `SaveRepository`. Beim Start wird der Spielstand geladen. Ein beschädigter Spielstand oder ein nicht verfügbarer Speicher führt nie zum Absturz.
- **Leitplanke im Code:** Der Spielkern bleibt frei von Phaser und vom Browser. Direkter Zugriff auf `localStorage` außerhalb der Speicher-Anbindung wird per Lint abgelehnt.
- Für Spielende ändert sich sichtbar nichts. Es kommen keine neuen Texte und keine neuen Schlüssel in `locales/de.json` hinzu.

**Nicht im Scope:**
- Anzeige von Sternen und Lebenswerten, Stufenwahl, Level-Pfad-Szene (`level-path`)
- Level-, Pfad- und Figurendaten sowie deren Schemas (`content-pipeline`). Der Kern bekommt den Pfad als geordnete Liste von Stations-IDs übergeben.
- Minispiel-Schnittstelle, Ergebnis-Screen, Wissenskarten und Lexikon samt Speicherung gesehener Karten (`minigame-framework`)
- Wie Lebenswerte das nächste Level konkret beeinflussen (Bedenkzeit, Startgeld usw.): Das legt jedes Minispiel selbst fest. Der Kern liefert nur die aktuellen Werte.
- Freischalten von Abschnitten über die Sternesumme, Aufstieg zur nächsten Stufe, Übertrag von Lebenswerten zwischen Figuren
- „Spielstand zurücksetzen“ in der Oberfläche, Hinweis an Spielende bei beschädigtem Spielstand, Konto und Sync
- Migration zwischen Spielstand-Versionen (erst nötig, wenn sich das Format zum ersten Mal ändert)

## Annahmen

1. **Startwerte 50/50/50.** Das GDD nennt nur die Skala 0–100 (Vorschlag). Die Mitte lässt in beide Richtungen Raum und bewertet keinen Startpunkt.
2. **Ganze Zahlen.** Der neue Wert (alter Wert plus Änderung) wird zur nächsten ganzen Zahl gerundet, halbe Werte immer aufgerundet in Richtung größerer Zahl (47,5 → 48, 52,5 → 53), und danach auf 0–100 begrenzt.
3. **0 Sterne möglich.** Das GDD sagt „1–3 Sterne pro Level“ und „nächstes Level ab 1 Stern“. Daraus folgt, dass ein nicht bestandener Versuch 0 Sterne ergibt und nichts freischaltet.
4. **Lebenswerte wirken bei jedem Versuch,** auch bei 0 Sternen und bei Wiederholungen. Entscheidungen behalten so Gewicht. Die Formeln werden laut GDD nach dem ersten Playtest feinjustiert.
5. **Lebenswerte gelten je Figur** („levelübergreifend für die Figur“, GDD). Jede Figur startet mit eigenen Werten.
6. **Ein Spielstand pro Browser.** Ein beschädigter oder unbekannter Spielstand wird still durch einen neuen ersetzt, sobald das nächste Ergebnis verbucht wird. Eine Meldung an Spielende kommt später, wenn es eine Oberfläche dafür gibt.

## Capabilities

### New Capabilities

- `life-values`: Die drei Lebenswerte je Figur, ihre Startwerte, Grenzen und wie Änderungen verbucht werden.
- `level-progress`: Sterne je Station, bestes Ergebnis, Sternesumme und Freischaltung entlang des Level-Pfads, inklusive dem Verbuchen eines Ergebnisses.
- `save-game`: Speichern und Laden des Spielstands im Browser, Verhalten bei Neuladen, beschädigten Daten und fehlendem Speicher.

### Modified Capabilities

Keine.

## Impact

- Neu: `src/core/**` (Spielregeln, Spielstand, `SaveRepository` mit Browser- und Speicher-Implementierung), Browser-Anbindung `src/session.ts` außerhalb von `core`, `tests/unit/core/**`, `tests/unit/session.test.ts`, `tests/unit/core-guardrails.test.ts` (Lint-Leitplanken über die ESLint-API).
- Geändert: `src/main.ts` (lädt den Spielstand beim Start), `src/testHook.ts` (Spielstand für Browser-Tests auslesbar), `eslint.config.js` (Phaser-Verbot in `core`, `localStorage` nur in der Speicher-Anbindung), `tests/e2e/` (Neuladen-Test), `src/core/README.md`.
- Keine neuen Abhängigkeiten. Keine sichtbare Änderung im Spiel; die Abnahme prüft, dass die Startszene weiter fehlerfrei lädt.
