# asset-credits Specification

## Purpose

Jede ausgelieferte Grafik- und Tondatei ist mit Quelle, Urheber und freier Lizenz (CC0 oder CC-BY) belegt, und die Inhaltsprüfung erzwingt das zusammen mit einem Größenbudget.

## Requirements

### Requirement: Credits für jede Asset-Datei
`assets/CREDITS.md` SHALL für jede Datei unter `public/assets/` einen Eintrag mit Dateiname, Quelle (URL), Urheber und Lizenz enthalten; erlaubt sind CC0 und CC-BY, für Schriftdateien und ihren Lizenztext zusätzlich die SIL Open Font License (`OFL-1.1`). Jede ausgelieferte OFL-Schrift MUST ihren Lizenztext `OFL*.txt` im selben Ordner haben.

#### Scenario: Vollständig
- **WHEN** die Inhaltsprüfung läuft und jede Asset-Datei einen Eintrag mit URL und Lizenz CC0 oder CC-BY hat
- **THEN** besteht die Prüfung

#### Scenario: Fremde Quelldateien
- **WHEN** unter `assets/` fremde Rohdateien liegen, die nicht ausgeliefert werden
- **THEN** stehen sie ebenfalls in `CREDITS.md`; die automatische Prüfung verlangt dies nur für `public/assets/`

#### Scenario: Eintrag fehlt
- **WHEN** eine Datei unter `public/assets/` keinen Eintrag hat
- **THEN** schlägt die Prüfung fehl und nennt die Datei

#### Scenario: Unzulässige Lizenz
- **WHEN** ein Eintrag eine andere Lizenz als CC0 oder CC-BY nennt (zum Beispiel CC-BY-NC) oder OFL für eine Datei, die keine Schrift und kein OFL-Lizenztext ist
- **THEN** schlägt die Prüfung fehl

#### Scenario: Schrift unter OFL
- **WHEN** eine Schriftdatei mit Lizenz `OFL-1.1` und daneben `OFL*.txt` ausgeliefert wird
- **THEN** besteht die Prüfung

#### Scenario: OFL-Schrift ohne Lizenztext
- **WHEN** eine OFL-Schrift ohne `OFL*.txt` im selben Ordner ausgeliefert wird
- **THEN** schlägt die Prüfung fehl und nennt die Schrift

### Requirement: Namensnennung bei CC-BY
Das Spiel SHALL für jedes CC-BY-Asset den Urheber im Spiel nennen, sofern das Asset verwendet wird.

#### Scenario: Nur CC0 im Einsatz
- **WHEN** alle Einträge CC0 sind
- **THEN** ist keine Namensnennung im Spiel nötig und die Prüfung verlangt keine

#### Scenario: CC-BY im Einsatz
- **WHEN** ein CC-BY-Asset eingebunden ist
- **THEN** nennt ein Text aus `locales/de.json` auf dem Startbildschirm den Urheber
