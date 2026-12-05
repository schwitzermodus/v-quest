# dev-workflow Specification

## Purpose

Legt fest, wie ein Change von der Richtungsvorgabe des Product Owners bis zur Abnahme läuft: Agenten erledigen Refinement, Entwicklung, Test, QA, Merge und Archivierung, der PO setzt nur Richtung und nimmt den Live-Stand ab.

## Requirements

### Requirement: Kontaktpunkte des Product Owners
Der Workflow SHALL den PO nur an zwei Punkten einbeziehen: bei der Richtungsvorgabe und bei der Abnahme des Live-Stands. Rückfragen außerhalb davon MUST über die Eskalationsregeln laufen.

#### Scenario: Thema vorgeben
- **WHEN** der PO ein Thema vorgibt oder ein Issue mit Label `richtung` anlegt
- **THEN** läuft der Change ohne weitere Rückfragen bis zum Live-Stand, sofern keine Eskalation eintritt

#### Scenario: Nächstes Thema ohne Vorgabe
- **WHEN** der Orchestrator ohne Thema gestartet wird
- **THEN** wählt er das nächste Thema in der Reihenfolge `feedback`, dann `richtung`, dann `roadmap` aus den offenen Issues

### Requirement: Refinement-Gate
Ein Change SHALL erst umgesetzt werden, wenn sein Proposal die strikte OpenSpec-Validierung besteht und der Kritiker-Agent es mit APPROVE bewertet hat. Der Kritiker MUST ein anderer Agent sein als der Verfasser.

#### Scenario: Kritiker fordert Überarbeitung
- **WHEN** der Kritiker REVISE mit Befunden zurückgibt
- **THEN** überarbeitet der Produkt-Agent das Proposal und es wird erneut kritisiert

#### Scenario: Keine Einigung
- **WHEN** nach zwei Überarbeitungen noch kein APPROVE vorliegt
- **THEN** eskaliert der Orchestrator an den PO

### Requirement: Merge-Gate
Ein PR SHALL nur gemergt werden, wenn die CI grün ist, das unabhängige Agenten-Review in GitHub APPROVE liefert, der lokale QA-Agent APPROVE liefert und, bei geänderten Texten oder Fakten, der Inhalts-Agent APPROVE liefert. CI und Agenten-Review MUST technisch als Pflicht-Checks erzwungen sein.

#### Scenario: Alles grün
- **WHEN** alle Gates erfüllt sind
- **THEN** wird der PR automatisch gemergt und der Branch gelöscht

#### Scenario: Review blockiert
- **WHEN** das Agenten-Review BLOCK liefert
- **THEN** kann der PR nicht gemergt werden, und der Entwickler-Agent behebt die Befunde

### Requirement: Ein Change pro Pull Request
Jeder Change SHALL in genau einem PR landen, der Proposal, Umsetzung, Tests und die Archivierung des Changes enthält, damit `openspec/specs/` nach dem Merge den aktuellen Stand zeigt.

#### Scenario: Merge eines Changes
- **WHEN** ein Change-PR gemergt ist
- **THEN** liegt der Change unter `openspec/changes/archive/` und die Haupt-Specs sind aktualisiert

### Requirement: Faktencheck
Jede Wissensaussage SHALL vor dem Merge vom Inhalts-Agenten gegen ihre tatsächlich geöffnete Quelle geprüft werden. Nicht belegbare Aussagen MUST den Merge blockieren. Geprüfte Aussagen MUST in `docs/faktencheck.md` mit Quelle, Prüfdatum und Urteil stehen.

#### Scenario: Quelle bestätigt Aussage
- **WHEN** die geöffnete Quelle die Aussage stützt
- **THEN** wird die Karte mit Urteil „belegt“ in die Sammelliste eingetragen

#### Scenario: Quelle fehlt oder widerspricht
- **WHEN** die Quelle nicht erreichbar ist oder die Aussage nicht stützt
- **THEN** blockiert der Inhalts-Agent den Merge mit Begründung

### Requirement: Eskalation an den PO
Agenten SHALL anhalten und den PO über ein Issue mit Label `vq:frage` fragen, wenn eine Produktentscheidung nötig ist, das GDD widersprochen würde, Ton oder Fakten zweifelhaft bleiben oder eine Prüfschleife nach zwei Runden nicht konvergiert. In allen anderen Fällen MUST NOT gefragt werden.

#### Scenario: Produktentscheidung nötig
- **WHEN** ein Proposal zwei gleichwertige Spielvarianten offenlässt
- **THEN** legt der Orchestrator ein `vq:frage`-Issue mit Optionen und Empfehlung an und arbeitet erst nach Antwort weiter

### Requirement: Abnahme nach dem Deploy
Nach jedem erfolgreichen Deploy SHALL der Orchestrator die Live-Seite prüfen und ein Issue mit Label `abnahme` anlegen, das in wenigen Punkten beschreibt, was der PO am Gerät testen soll. Rückmeldungen des PO MUST als `feedback`-Issues in den Backlog fließen.

#### Scenario: PO meldet einen Fehler
- **WHEN** der PO im Abnahme-Issue einen Fehler beschreibt
- **THEN** entsteht daraus ein `feedback`-Issue, das beim nächsten Lauf vorrangig bearbeitet wird

#### Scenario: PO ist zufrieden
- **WHEN** der PO das Abnahme-Issue mit „ok“ kommentiert oder schließt
- **THEN** gilt der Change als abgenommen
