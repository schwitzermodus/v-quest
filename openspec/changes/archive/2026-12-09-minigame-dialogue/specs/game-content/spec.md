# Spec Delta

## ADDED Requirements

### Requirement: Daten von Sonntagsessen bei Mias Eltern
Das Level `jonas-04` SHALL auf den Dialog `jonas-04-sunday-lunch` verweisen. Dieser Dialog MUST 5 Runden mit den Sprechern Mias Mutter, Onkel, Vater, Tom und Tante haben, je mit drei Antworten (+20 freundlich, 0 ausweichend, −15 belehrend) und warmer Reaktion. Karten hängen nur an zwei −15-Antworten. Tom tritt als neugieriger Gast auf; niemand wird vorgeführt, kein Tier beschrieben.

#### Scenario: Aufbau abfragen
- **WHEN** das Spiel das Level `jonas-04` abfragt
- **THEN** verweist es auf `jonas-04-sunday-lunch` mit genau 5 Runden und je 3 Antworten mit den Werten +20, 0 und −15

#### Scenario: Sprecher
- **WHEN** das Spiel die Sprecher des Dialogs abfragt
- **THEN** sind es der Reihe nach Mias Mutter, Mias Onkel, Mias Vater, Tom und Mias Tante

#### Scenario: Karten an den Antworten
- **WHEN** das Spiel die Karten des Dialogs abfragt
- **THEN** verweist in Runde 2 nur die −15-Antwort auf `plant-protein`, in Runde 5 nur die −15-Antwort auf `b12-supplement`, und keine andere Antwort verweist auf eine Karte

#### Scenario: Neues Dialog-Level ohne Code
- **WHEN** eine weitere gültige Level-Datei mit Mechanik Dialog-Duell und eigenem Dialog im Dialog-Ordner liegt und in einem Pfad steht
- **THEN** spielt das Spiel dieses Level nach dem nächsten Build mit dessen Runden, ohne Codeänderung
