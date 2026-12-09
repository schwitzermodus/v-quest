## Context

Drei Minispiele laufen (`reaction`, `hidden-object`, `puzzle`) mit Bausteinen in `src/minigames/shared/` (`roundUi.ts`: Rundknöpfe, Pause-Panel, End-Banner, Auto-Pause; `random.ts`: Startwert, `shuffle`). Es gibt `dialogue.schema.json` (Runden mit Sprecher, Spruch, drei Antworten mit `moodChange`, optional `reactionKey`, `cardId`) und die Mechanik `dialogue` im Level-Schema, aber keinen Dialog-Datenordner, keine Verknüpfung vom Level zum Dialog und keinen Loader. Das GDD beschreibt: aus drei Antworten wählen, Stimmungsbalken, 3–5 min.

## Goals / Non-Goals

**Goals:** spielbares Dialog-Duell mit warmem Ton, reproduzierbar per Startwert, nur Daten und Texte aus Level, Dialog und `de.json`.
**Non-Goals:** Verzweigungen, Figurenbilder, Ton, weitere Dialog-Level.

## Decisions

1. **Level verweist auf den Dialog.** `level.dialogueId` (ID-Muster), Pflicht bei Mechanik `dialogue`, verboten sonst (viertes `if/then` im `allOf`). Der Dialog liegt unter `src/content/data/dialogues/<id>.json` (Dateiname = ID), geprüft gegen das vorhandene `dialogue.schema.json`. Loader in `src/content/index.ts` per `import.meta.glob` wie bei Karten, Zugriff `getDialogue(id)`. Typen `DialogueData`, `DialogueRound`, `DialogueAnswer`.
2. **Regeln in `dialogue/rules.ts` ohne Phaser.** Zustandsautomat: `intro` → `asking` (Runde offen, Uhr läuft) → `reacting` (Antwort gewählt oder Zeit abgelaufen, Reaktion steht, wartet auf „Weiter“) → … → `done`. Uhr in simulierten Millisekunden wie in `reaction/rules.ts`, `MAX_STEP_MS` gegen Ruckler. Nur `import type` aus `src/content`/`src/core`.
3. **Zahlen als Konstanten.** Startstimmung 40 + ⌊Beziehungen/10⌋; Bedenkzeit 20 s + ⌊Gelassenheit/10⌋ s; Stille −10; Sterne ab 90/65/40; Lebenswert-Schritt 5; Patzer-Grenze 2. Antwortwerte (+20/0/−15) stehen in den Daten.
4. **Layout 720 × 1280.** Kopfleiste (Runde x von 5, Zeit), Stimmungsbalken, Sprecher-Schild, Spruch-Karte, drei Antwortfelder 640 × 150 untereinander (Lücken 20), Reaktionszeile und „Weiter“. Alle Felder gleich gezeichnet; Reihenfolge der Antworten je Runde per `shuffle` aus dem Startwert, damit die beste nicht immer oben steht.
5. **Länge der Texte.** Spruch ≤ 90, Antwort ≤ 60, Reaktion ≤ 80 Zeichen, von der Inhaltsprüfung gegen `de.json` geprüft, damit Schrift ≥ 32 px in Spruch-Karte und Feldern passt.
6. **Karten.** Nur an Antworten mit negativer Stimmung; Ergebnis enthält sie in der Reihenfolge des Auftretens, je Karte einmal. Stille löst keine Karte aus.
7. **Hook.** `DialogueHookState` mit `kind: 'dialogue'` in `host.ts`; Antwort-Felder nur in `asking`/`reacting`.
8. **Umzug „Kommt bald!“.** Tests mit Station 4 als Beispiel ziehen auf Station 5 (`seedSave` mit `jonas-01` bis `jonas-04` je 1 Stern). Lexikon-Größentests mit 11 Karten.

## Risks / Trade-offs

- [Zu belehrend oder zu platt] → Inhalts-Agent prüft Ton jeder Antwort; die belehrende Antwort ist die „schlechte“, nie die Gegenseite.
- [Beste Antwort zu leicht erkennbar (immer die längste, freundlichste)] → Prüfung auf gleich lange Antworten ±30 % und Mischen per Startwert; Feintuning per Daten.
- [Zeitdruck beim Lesen auf dem Handy] → Bedenkzeit ≥ 20 s, Pause jederzeit, Stille ohne Game Over.
- [Dialog-Loader erweitert `src/content`] → klein halten, Muster von Karten übernehmen.
