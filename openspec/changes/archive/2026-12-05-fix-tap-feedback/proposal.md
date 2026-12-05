# Proposal

## Why

Beim PO-Test auf dem iPhone (Safari) hörte der Titel der Startszene nach ein paar schnellen Taps auf zu hüpfen. Jeder Tap startet eine neue Hüpf-Animation, während die vorige noch läuft. Die neue übernimmt die schon vergrößerte Größe als Ausgangswert und federt auch dorthin zurück. Der Titel bleibt dann bei etwa 108 % stehen, und jede weitere Animation läuft von 108 % auf 108 %, also ohne sichtbare Bewegung. Die Startszene wirkt dadurch eingefroren. Dasselbe Muster würde später in Minispielen echte Fehler verursachen.

Beim selben Test fiel auf, dass das Spielfeld im Querformat klein mit breiten Rändern erscheint. Der PO hat entschieden, dass das so bleibt. Diese Entscheidung wird in der Spec festgehalten, damit sie nicht wieder als Fehler gemeldet wird.

## What Changes

- Antippen der Startszene löst **jedes Mal** eine sichtbare Hüpf-Rückmeldung aus, auch bei schnellen Wiederholungen. Nach jeder Rückmeldung kehrt der Titel auf seine Ausgangsgröße zurück.
- Die Spec `app-shell` legt fest, dass das Spielfeld auch auf Handys im Querformat im Hochformat bleibt (mit Rändern, vollständig sichtbar).
- Ein Unit-Test sichert die Rückmeldung ab, ohne Browser.

**Nicht im Scope:** echtes Querformat-Layout, ein Hinweis zum Drehen des Geräts, weitere Animationen.

## Capabilities

### New Capabilities

Keine.

### Modified Capabilities

- `app-shell`: neue Anforderung „Rückmeldung auf jedes Antippen“; die Anforderung „Anpassung an die Bildschirmgröße“ bekommt ein Szenario für das Querformat auf dem Handy.

## Impact

- `src/scenes/StartScene.ts`: Hüpf-Logik
- neue, Phaser-freie Hilfsfunktion für die Hüpf-Rückmeldung in `src/ui/`, mit Unit-Test unter `tests/unit/`
- keine neuen Abhängigkeiten
