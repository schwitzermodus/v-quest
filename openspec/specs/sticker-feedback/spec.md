# sticker-feedback Specification

## Purpose

Wiederverwendbare Lautmalerei-Sticker („Zack! +1“, „Combo ×n“) belohnen Treffer und Serien in Minispielen mit kurzer, fröhlicher Rückmeldung.

## Requirements

### Requirement: Treffer-Sticker „ZACK!“
Das Spiel SHALL einen wiederverwendbaren Baustein bereitstellen, der an einer übergebenen Stelle einen Lautmalerei-Sticker in einer Zacken-Sprechblase zeigt, zum Beispiel „ZACK! +1“. Texte kommen aus `locales/de.json`; der Sticker ist rot-orange `#E4572E` mit weißer Lilita-One-Schrift, Kontur und Schatten 12. Er poppt mit Skalierung 0,6 → 1,1 → 1 in 250 ms ein, steht 600 ms, blendet in 200 ms aus und zerstört sich selbst. Er MUST keine Tipps abfangen.

#### Scenario: Prüfweg
- **WHEN** die Sticker-Szenarien geprüft werden
- **THEN** läuft das als Unit-Test mit der Fake-Szene (`tests/unit/fakeScene.ts`, gesteuerte Zeit und Tweens), ohne Test-Hook-Aktion und ohne Dev-Szene, weil die Sticker im Spiel erst mit #46 vorkommen

#### Scenario: Pop-Animation
- **WHEN** der Baustein mit dem Wort „ZACK!“ und dem Wert „+1“ ausgelöst wird
- **THEN** startet die Skalierung bei 0,6, erreicht zwischen 100 und 200 ms einen Wert von etwa 1,1 und endet bei 1
- **AND** der Baustein liefert Art `zack`, Text „ZACK! +1“ und Lage im Spielfeld (geprüft per Unit-Test mit Fake-Szene, die Zeit und Tweens steuert)

#### Scenario: Selbstaufräumen
- **WHEN** 1,2 Sekunden seit dem Auslösen vergangen sind
- **THEN** ist der Sticker zerstört und der Baustein hält keine Sticker mehr

#### Scenario: Mehrfach schnell hintereinander
- **WHEN** der Baustein zehnmal innerhalb von 1 Sekunde ausgelöst wird
- **THEN** zeigt er höchstens 3 Sticker gleichzeitig (der älteste verschwindet zuerst) und keiner bleibt hängen

#### Scenario: Bewegung reduziert
- **WHEN** `prefers-reduced-motion: reduce` gilt und der Sticker ausgelöst wird
- **THEN** erscheint er ohne Pop-Skalierung (Skalierung bleibt 1) mit einer Einblendung von höchstens 150 ms

#### Scenario: Lesbarkeit
- **WHEN** der Sticker ganz sichtbar ist
- **THEN** ist seine Schrift mindestens 32 Spielpixel groß, liegt vollständig im Spielfeld und ist nicht antippbar

### Requirement: Serien-Sticker „COMBO ×n“
Das Spiel SHALL einen wiederverwendbaren Baustein bereitstellen, der einen Sticker „COMBO ×n“ für eine Serie der Länge n ≥ 2 zeigt. Der Sticker MUST mit jeder Stufe wachsen: Skalierung 1,0 bei n = 2, +0,1 je weitere Stufe, höchstens 1,5. Wird er bei laufender Serie erneut mit größerem n ausgelöst, ersetzt er den alten Sticker und poppt neu. Für n < 2 MUST nichts erscheinen.

#### Scenario: Wachstum
- **WHEN** der Baustein nacheinander mit n = 2, 3 und 4 ausgelöst wird
- **THEN** sind die Zielskalierungen 1,0, 1,1 und 1,2 und der Text lautet „COMBO ×2“, „COMBO ×3“, „COMBO ×4“

#### Scenario: Obergrenze
- **WHEN** der Baustein mit n = 12 ausgelöst wird
- **THEN** beträgt die Zielskalierung 1,5 und der Sticker liegt vollständig im Spielfeld

#### Scenario: Keine Serie
- **WHEN** der Baustein mit n = 1 oder n = 0 ausgelöst wird
- **THEN** erscheint kein Sticker

#### Scenario: Ersetzen statt Stapeln
- **WHEN** bei sichtbarem „COMBO ×3“ „COMBO ×4“ ausgelöst wird
- **THEN** ist genau ein Combo-Sticker sichtbar

### Requirement: Freundlicher Ton der Sticker
Sticker-Texte SHALL freundlich und lautmalerisch sein und nie jemanden bloßstellen oder bestrafen. Sie stehen als Schlüssel in `locales/de.json` (`sticker.zack`, `sticker.combo` mit Platzhalter für n).

#### Scenario: Texte aus der Übersetzung
- **WHEN** die Prüfung `no-literal-ui-text` und der Übersetzungstest laufen
- **THEN** stehen alle Sticker-Texte in `locales/de.json` und kein Sticker-Text im Code
