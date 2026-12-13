# result-screen Specification

## Purpose

Der Ergebnis-Screen zeigt nach jedem Minispiel Sterne, Änderungen der Lebenswerte und neu freigeschaltete Stationen. Er ermuntert auch nach einem misslungenen Versuch und führt mit „Nochmal“ oder „Weiter“ zurück ins Spiel.

## Requirements

### Requirement: Ergebnis-Screen nach dem Spielende
Nach dem Spielende (und nach den Wissenskarten, falls es welche gibt) SHALL das Spiel einen Ergebnis-Screen zeigen mit dem Stationstitel, drei Sternplätzen (so viele gefüllt wie der Versuch Sterne hat) und einem freundlichen Titel passend zur Sternzahl. Die Titel MUST nie belehren oder beschämen; auch bei 0 Sternen ermuntern sie zum nächsten Versuch.

#### Scenario: Drei Sterne
- **WHEN** ein Spiel mit 3 Sternen endet
- **THEN** zeigt der Ergebnis-Screen den Stationstitel, 3 gefüllte Sterne und den Titel für 3 Sterne

#### Scenario: Null Sterne
- **WHEN** ein Spiel mit 0 Sternen endet
- **THEN** zeigt der Ergebnis-Screen 0 gefüllte Sterne und einen ermunternden Titel statt „Gescheitert“ o. Ä.

#### Scenario: Versuch schlechter als Bestwert
- **WHEN** Jonas an Station 1 bereits 3 Sterne hat und ein Versuch mit 1 Stern endet
- **THEN** zeigt der Ergebnis-Screen 1 gefüllten Stern für den Versuch und den Hinweis, dass der Bestwert 3 Sterne bleibt

### Requirement: Lebenswert-Änderungen sichtbar
Der Ergebnis-Screen SHALL für jeden Lebenswert mit Änderung ungleich 0 eine Zeile mit Bezeichnung, Vorzeichen und Betrag der tatsächlich eingetretenen Änderung (nach Rundung und Begrenzung auf 0 bis 100) und dem neuen Wert zeigen. Gab es keine Änderung, MUST er einen kurzen Satz dazu zeigen. Es MUST nichts als Game Over oder Strafe formuliert sein.

#### Scenario: Zwei Änderungen
- **WHEN** Jonas Budget 50 und Gelassenheit 50 hat und ein Spiel mit Budget −5 und Gelassenheit +10 endet
- **THEN** zeigt der Ergebnis-Screen „Budget −5 → 45“ und „Gelassenheit +10 → 60“ und keine Zeile für Beziehungen

#### Scenario: Begrenzung
- **WHEN** Jonas Budget 98 hat und ein Spiel mit Budget +10 endet
- **THEN** zeigt der Ergebnis-Screen für Budget +2 und den neuen Wert 100

#### Scenario: Keine Änderung
- **WHEN** ein Spiel ohne Lebenswert-Änderungen endet
- **THEN** zeigt der Ergebnis-Screen den Satz, dass die Lebenswerte bleiben, und keine Lebenswert-Zeile

### Requirement: Freischaltung melden
Hat der Versuch eine zuvor gesperrte Station geöffnet, SHALL der Ergebnis-Screen deren Titel nennen („Neu offen: …“). Sonst MUST dieser Hinweis fehlen.

#### Scenario: Station freigeschaltet
- **WHEN** Jonas an Station 1 0 Sterne hat und ein Versuch mit 1 Stern endet
- **THEN** nennt der Ergebnis-Screen „Das Kleingedruckte“ als neu offen

#### Scenario: Nichts Neues
- **WHEN** Station 2 schon offen ist und Station 1 erneut mit 2 Sternen gespielt wird
- **THEN** zeigt der Ergebnis-Screen keinen Freischaltungshinweis

### Requirement: Nochmal und Weiter
Der Ergebnis-Screen SHALL die Schaltflächen „Nochmal“ und „Weiter“ zeigen. „Nochmal“ MUST dieselbe Station neu starten, ohne einen weiteren Verlaufseintrag anzulegen. „Weiter“ MUST zum Pfad zurückführen, mit aktualisierter Sternesumme und Lebenswerte-Leiste.

#### Scenario: Nochmal
- **WHEN** der Ergebnis-Screen angezeigt wird und jemand auf „Nochmal“ tippt
- **THEN** startet dasselbe Minispiel für dieselbe Station erneut
- **AND** führt Zurück des Browsers danach zum Pfad

#### Scenario: Weiter
- **WHEN** der Ergebnis-Screen angezeigt wird und jemand auf „Weiter“ tippt
- **THEN** erscheint der Pfad mit der neuen Sternesumme und den neuen Lebenswerten

### Requirement: Ergebnis lesbar auf dem Smartphone
Alle Texte des Ergebnis-Screens SHALL mindestens 32 Spielpixel groß sein, in ihrer Fläche liegen und nicht überlappen; alle Schaltflächen MUST mindestens 100 × 100 Spielpixel groß sein. Das gilt in einem Fenster von 375 × 635 Pixeln, mit und ohne Vorschau-Modus, auch mit drei Lebenswert-Zeilen und Freischaltungshinweis.

#### Scenario: Volles Ergebnis
- **WHEN** ein Ergebnis mit drei Lebenswert-Änderungen und Freischaltung angezeigt wird
- **THEN** bestehen die Layout-Prüfungen für Schrift, Tippflächen, Lage in der Fläche und Überlappung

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
