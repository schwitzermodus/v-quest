# Spec Delta

## MODIFIED Requirements

### Requirement: Startszene beim Aufruf
Das Spiel SHALL beim Aufruf der Seite ohne weitere Interaktion eine Startszene mit dem Spieltitel, einem Untertitel und der Stufenwahl anzeigen.

#### Scenario: Erster Aufruf
- **WHEN** jemand die Seite des Spiels in einem aktuellen Browser öffnet
- **THEN** erscheint innerhalb von 5 Sekunden die Startszene mit Titel, Untertitel und den Karten der fünf Figuren
- **AND** in der Browser-Konsole erscheinen keine Fehler

#### Scenario: Neuladen
- **WHEN** die Seite neu geladen wird, auch während der Level-Pfad oder ein Overlay angezeigt wird
- **THEN** erscheint die Startszene erneut unverändert

### Requirement: Rückmeldung auf jedes Antippen
Jedes Antippen oder Anklicken eines antippbaren Elements (Figurenkarten, Stationen, Schaltflächen) SHALL eine sichtbare Rückmeldung an genau diesem Element auslösen, auch wenn schnell hintereinander getippt wird. Nach jeder Rückmeldung MUST das Element zu seiner Ausgangsgröße zurückkehren. Ausgenommen ist der Hintergrund eines Overlays; seine Rückmeldung ist das Schließen des Overlays.

#### Scenario: Schnelles mehrfaches Tippen auf der Startszene
- **WHEN** jemand innerhalb einer Sekunde zehnmal auf die Karte von Tom tippt
- **THEN** hüpft die Karte bei jedem Tippen sichtbar
- **AND** hat die Karte eine Sekunde nach dem letzten Tippen wieder genau ihre Ausgangsgröße

#### Scenario: Tippen nach einer Pause
- **WHEN** jemand nach mehrfachem schnellem Tippen eine Weile wartet und erneut tippt
- **THEN** hüpft die Karte genauso deutlich wie beim allerersten Tippen

#### Scenario: Rückmeldung auf dem Pfad
- **WHEN** jemand auf eine gesperrte Station tippt
- **THEN** hüpft diese Station sichtbar und kehrt danach zu ihrer Ausgangsgröße zurück

#### Scenario: Element während eines laufenden Wechsels
- **WHEN** jemand ein Element erneut antippt, während ein von ihm ausgelöster Wechsel noch nicht abgeschlossen ist
- **THEN** hüpft das Element erneut
- **AND** löst der zweite Tipp nichts weiter aus

#### Scenario: Hintergrund eines Overlays
- **WHEN** jemand neben das offene Overlay auf dessen Hintergrund tippt
- **THEN** schließt sich das Overlay, ohne dass der Hintergrund hüpft

## ADDED Requirements

### Requirement: Große Touch-Ziele
Jedes antippbare Element SHALL eine Tippfläche von mindestens 100 × 100 Spielpixeln haben. In der sichtbaren Fläche von Safari auf einem kleinen iPhone (375 × 635 Pixel) MUST das mindestens 44 × 44 Bildschirmpixel ergeben.

#### Scenario: Touch-Ziele auf dem Smartphone
- **WHEN** die Stufenwahl, der Level-Pfad und das „Kommt bald!“-Overlay, jeweils auch im Vorschau-Modus, in einem Fenster von 375 × 635 Pixeln angezeigt werden
- **THEN** ist jede Tippfläche mindestens 100 Spielpixel und mindestens 44 Bildschirmpixel breit und hoch

#### Scenario: Tippen auf den Rand
- **WHEN** jemand auf eine Stelle innerhalb der Tippfläche einer Station tippt, die außerhalb des gezeichneten Kreises liegt
- **THEN** reagiert die Station wie bei einem Tipp in die Mitte

### Requirement: Gut lesbare Texte
Jeder sichtbare Text SHALL eine Schriftgröße von mindestens 32 Spielpixeln haben. In einem Fenster von 375 × 635 Pixeln MUST das mindestens 15 Bildschirmpixel ergeben.

#### Scenario: Schriftgrößen
- **WHEN** die Stufenwahl, der Level-Pfad mit Lebenswerte-Leiste und das „Kommt bald!“-Overlay, jeweils auch im Vorschau-Modus, in einem Fenster von 375 × 635 Pixeln angezeigt werden
- **THEN** hat kein sichtbarer Text eine Schriftgröße unter 32 Spielpixeln oder unter 15 Bildschirmpixeln

### Requirement: Texte bleiben in ihrer Fläche
Jeder sichtbare Text SHALL vollständig innerhalb des Spielfelds und innerhalb der Karte oder Fläche liegen, zu der er gehört. Texte derselben Karte oder Fläche MUST NOT einander überlappen, auch nicht Plaketten wie „Bald verfügbar“ oder „Los geht’s“ mit Name oder Kurzbeschreibung.

#### Scenario: Alle Karten der Stufenwahl
- **WHEN** die Stufenwahl angezeigt wird, mit und ohne Vorschau-Modus
- **THEN** liegen Name, Plakette, Stufe und Kurzbeschreibung jeder Karte vollständig in ihrer Karte und überlappen einander nicht, auch auf der Karte von Jonas und der von Mia mit „29, Grundschullehrerin, Partnerin von Jonas, liebt Käse“

#### Scenario: Pfad und Overlay
- **WHEN** der Level-Pfad und das „Kommt bald!“-Overlay jeder offenen Station angezeigt werden, mit und ohne Vorschau-Modus
- **THEN** liegt jeder Text vollständig in seiner Fläche und Texte derselben Fläche überlappen einander nicht
