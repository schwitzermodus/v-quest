## ADDED Requirements

### Requirement: Sterne einstempeln
Der Ergebnis-Screen SHALL die vergebenen Sterne einzeln nacheinander einstempeln: Abstand 300 ms, Einschlag in 120 ms von Skalierung 2,0 auf 1,0, je Einschlag Bildschirmwackeln (80 ms) und Ton `star`. Sterne sind goldgelb mit schwarzer Kontur und Schatten 12, leere Plätze bleiben Umrisse. Der Endzustand MUST dem bisherigen Ergebnis entsprechen.

#### Scenario: Drei Sterne nacheinander
- **WHEN** der Ergebnis-Screen für einen Versuch mit 3 Sternen erscheint
- **THEN** meldet der Test-Hook `style.stamped` nacheinander 1, 2 und 3 im Abstand von etwa 300 ms
- **AND** nach 1,5 Sekunden sind 3 Sterne gefüllt, alle bei Skalierung 1,0

#### Scenario: Wackeln und Ton
- **WHEN** ein Stern einschlägt
- **THEN** wackelt der Bildschirm kurz (`style.shakes` steigt um 1) und der Ton `star` wird einmal gespielt

#### Scenario: Null Sterne
- **WHEN** der Ergebnis-Screen für 0 Sterne erscheint
- **THEN** wird nichts eingestempelt, `style.shakes` bleibt unverändert und drei leere Plätze stehen sofort da

#### Scenario: Bewegung reduziert
- **WHEN** `prefers-reduced-motion: reduce` gilt
- **THEN** erscheinen die Sterne ohne Skalierung und ohne Wackeln, `style.shakes` bleibt unverändert, der Ton bleibt

#### Scenario: Schnelles Weiter
- **WHEN** jemand während des Stempelns auf „Weiter“ tippt
- **THEN** wechselt das Spiel zum Pfad, ohne Fehler in der Konsole und ohne weitere Wackler

#### Scenario: Knöpfe sofort bedienbar
- **WHEN** der Ergebnis-Screen erscheint
- **THEN** sind „Nochmal“ und „Weiter“ von Anfang an antippbar und die Layoutprüfungen bestehen
