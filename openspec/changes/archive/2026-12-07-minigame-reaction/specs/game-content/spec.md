# Spec Delta

## ADDED Requirements

### Requirement: Daten des Wocheneinkaufs
Das Level `jonas-01` SHALL die Daten seines Reaktionsspiels tragen: Listenziel 15, Dauer 75 Sekunden, Temposteigerung 20 %, Grundgeld 20 € und Produkte mit ID, Namensschlüssel, vegan ja/nein, Spielpreis in ganzen Euro, Form, Farbe und optionaler Karte. Das Spiel MUST diese Daten ohne Phaser abfragen können.

#### Scenario: Regelwerte abfragen
- **WHEN** das Spiel das Level `jonas-01` abfragt
- **THEN** enthält es das Listenziel 15, die Dauer 75 Sekunden, die Temposteigerung 20 % und das Grundgeld 20 €, und es nennt keine Karte für durchgerutschte Produkte

#### Scenario: Vegane Produkte
- **WHEN** das Spiel die veganen Produkte von `jonas-01` abfragt
- **THEN** sind es Haferflocken, Linsen, Reis, Kartoffeln, Zwiebeln, Karotten, Kichererbsen, Haferdrink, Tofu, Erbsen-Protein, Veganer Käse und Vegane Würstchen, sofern der Faktencheck keines streicht

#### Scenario: Nicht vegane Produkte
- **WHEN** das Spiel die nicht veganen Produkte von `jonas-01` abfragt
- **THEN** sind es Kuhmilch, Butter, Eier, Gouda und Whey-Pulver, und nur Whey-Pulver verweist auf eine Karte, nämlich `whey-is-milk`

#### Scenario: Keine heiklen Produkte
- **WHEN** die Produktnamen von `jonas-01` gelesen werden
- **THEN** kommt kein Fleisch, kein Fisch, kein Honig, kein Obst mit möglichem Überzug (etwa Äpfel) und kein Tier als Figur vor

#### Scenario: Neues Reaktions-Level ohne Code
- **WHEN** eine weitere gültige Level-Datei mit Mechanik Reaktion & Geschick und eigenem Reaktions-Block im Level-Ordner liegt und in einem Pfad steht
- **THEN** spielt das Spiel dieses Level nach dem nächsten Build mit dessen Produkten, ohne Codeänderung
