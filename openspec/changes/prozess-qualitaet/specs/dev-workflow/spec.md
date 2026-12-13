## MODIFIED Requirements

### Requirement: Refinement-Gate
Ein Change SHALL erst umgesetzt werden, wenn sein Proposal die strikte OpenSpec-Validierung besteht und der Kritiker-Agent es mit APPROVE bewertet hat. Der Kritiker MUST ein anderer Agent sein als der Verfasser. Ausgenommen sind Bugfixes der Schnellspur, die keine Spielregel, keine Texte für Spielende und keine Gestaltung ändern; ihr Proposal schreibt der Orchestrator, und sie MUST trotzdem QA und alle Merge-Gates durchlaufen.

#### Scenario: Kritiker fordert Überarbeitung
- **WHEN** der Kritiker REVISE mit Befunden zurückgibt
- **THEN** überarbeitet der Produkt-Agent das Proposal und es wird erneut kritisiert

#### Scenario: Keine Einigung
- **WHEN** nach zwei Überarbeitungen noch kein APPROVE vorliegt
- **THEN** eskaliert der Orchestrator an den PO

#### Scenario: Bugfix in der Schnellspur
- **WHEN** ein `feedback`-Issue einen Fehler ohne neue Regel, Texte oder Gestaltung beschreibt
- **THEN** schreibt der Orchestrator einen kurzen Change selbst und startet ohne Kritiker die Umsetzung

### Requirement: Abnahme nach dem Deploy
Nach jedem erfolgreichen Deploy eines für Spielende sichtbaren oder hörbaren Changes SHALL der Orchestrator ein Issue mit Label `abnahme` anlegen, das in wenigen Punkten beschreibt, was der PO am iPhone testen soll, und dem PO im Bericht Bildschirmfotos im iPhone-Format zeigen. Rückmeldungen des PO, ob im Issue oder im Chat, MUST als `feedback`-Issues in den Backlog fließen.

#### Scenario: PO meldet einen Fehler
- **WHEN** der PO im Abnahme-Issue oder im Chat einen Fehler beschreibt
- **THEN** entsteht daraus ein `feedback`-Issue, das beim nächsten Lauf vorrangig bearbeitet wird

#### Scenario: PO ist zufrieden
- **WHEN** der PO das Abnahme-Issue mit „ok“ kommentiert, schließt oder im Chat zustimmt
- **THEN** gilt der Change als abgenommen

## ADDED Requirements

### Requirement: Spielgefühl-Gate
Für Spielende sichtbare Changes SHALL in design.md einen Abschnitt „Spielgefühl“ enthalten, der Rückmeldung je Aktion, Belohnung und Bezug auf den Stilleitfaden `docs/stil.md` beschreibt; der Kritiker MUST ohne diesen Abschnitt REVISE geben.

#### Scenario: Abschnitt fehlt
- **WHEN** ein Proposal neue Bildschirme oder Minispiel-Elemente ohne Abschnitt „Spielgefühl“ plant
- **THEN** gibt der Kritiker REVISE mit diesem Befund

### Requirement: Gerätenahe Prüfung
Tests für Hör- und Sichtbares SHALL das echte Ergebnis prüfen (zum Beispiel laufender Audio-Kontext, spielender Sound, sichtbares Element), nicht nur Zähler. Der QA-Agent MUST jeden als Beleg genannten Test gelesen haben.

#### Scenario: Beleg nur über Testnamen
- **WHEN** QA ein Szenario nur über den Namen eines Tests belegt
- **THEN** gilt der Beleg als fehlend und der Orchestrator lässt nachprüfen

### Requirement: Lizenznachweis ohne PO
Jedes Asset SHALL einen von den Agenten selbst prüfbaren Lizenznachweis haben: die Lizenzdatei des Pakets unter `assets/licenses/` oder eine abrufbare Quellseite. Der PO MUST NOT mit der Prüfung von Lizenzen beauftragt werden.

#### Scenario: Quelle nicht prüfbar
- **WHEN** der Inhalts-Agent weder Lizenzdatei noch Quellseite prüfen kann
- **THEN** blockiert er, und der Entwickler ersetzt das Asset durch eines mit Lizenzdatei
