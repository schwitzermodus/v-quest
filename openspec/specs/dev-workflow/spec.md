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
Nach jedem erfolgreichen Deploy eines für Spielende sichtbaren oder hörbaren Changes SHALL der Orchestrator ein Issue mit Label `abnahme` anlegen, das in wenigen Punkten beschreibt, was der PO am iPhone testen soll, und dem PO im Bericht Bildschirmfotos im iPhone-Format zeigen. Rückmeldungen des PO, ob im Issue oder im Chat, MUST als `feedback`-Issues in den Backlog fließen.

#### Scenario: PO meldet einen Fehler
- **WHEN** der PO im Abnahme-Issue oder im Chat einen Fehler beschreibt
- **THEN** entsteht daraus ein `feedback`-Issue, das beim nächsten Lauf vorrangig bearbeitet wird

#### Scenario: PO ist zufrieden
- **WHEN** der PO das Abnahme-Issue mit „ok“ kommentiert, schließt oder im Chat zustimmt
- **THEN** gilt der Change als abgenommen

### Requirement: Modellwahl je Rolle
Jeder Agent SHALL ein in seiner Definition festgelegtes Modell nutzen statt das Modell der Sitzung zu erben. Planung, Kritik, QA, Faktencheck und Umsetzung MUST standardmäßig ein mittleres Modell (Sonnet) nutzen; der Orchestrator SHALL den Entwickler nur bei neuer Spielmechanik oder nach einem gescheiterten Fix-Versuch mit dem größten Modell (Opus) starten.

#### Scenario: Routine-Change
- **WHEN** der Orchestrator einen Change ohne neue Spielmechanik umsetzen lässt
- **THEN** laufen alle Agenten auf Sonnet

#### Scenario: Neue Minispiel-Mechanik
- **WHEN** ein Change ein neues Minispiel-Modul einführt
- **THEN** startet der Orchestrator den Entwickler mit Opus

### Requirement: Testaufwand je Phase
Die volle Browser-Suite SHALL pro Change lokal genau einmal laufen, nach der Umsetzung durch den Orchestrator, und danach in der CI. Entwickler und QA MUST während ihrer Arbeit nur die vom Change betroffenen Browser-Tests ausführen; Lint, Typecheck, Inhaltsprüfung und Unit-Tests laufen bei ihnen immer vollständig.

#### Scenario: QA prüft einen Change
- **WHEN** die QA einen Change prüft, dessen volle Suite der Orchestrator bereits grün gemeldet hat
- **THEN** führt sie die statischen Prüfungen und die betroffenen Browser-Tests aus, nicht die ganze Suite

#### Scenario: Volle Suite rot
- **WHEN** die volle Suite beim Orchestrator fehlschlägt
- **THEN** geht die Ausgabe der fehlgeschlagenen Tests an den Entwickler, und nach der Korrektur läuft die volle Suite erneut

### Requirement: Kontext je Ordner
Regeln, die nur für einen Bereich gelten, SHALL in einer `CLAUDE.md` des jeweiligen Ordners stehen; die `CLAUDE.md` im Root MUST eine kompakte Projektkarte mit den übergreifenden Regeln bleiben. Der Orchestrator-Skill SHALL Details je Phase in Nachschlagedateien halten und wiederkehrende Befehlsfolgen als Skripte bereitstellen.

#### Scenario: Arbeit an einem Minispiel
- **WHEN** ein Agent Dateien unter `src/minigames/` bearbeitet
- **THEN** gelten für ihn die Regeln aus `src/minigames/CLAUDE.md`, ohne dass er Inhalts- oder E2E-Regeln lesen muss

#### Scenario: Prüfkette
- **WHEN** ein Agent die Prüfkette ausführt
- **THEN** nutzt er das Skript des Skills, das je Schritt nur „ok“ oder bei Fehlern die letzten Zeilen der Ausgabe zeigt

### Requirement: Sofort-Prüfung ohne Abhängigkeiten
Der Hook `.claude/hooks/check-edited.mjs` SHALL nach der Bearbeitung einer TypeScript-Datei Lint und Typen prüfen und echte Fehler mit Exitcode 2 melden. Fehlen ESLint oder TypeScript in `node_modules`, MUST der Hook ohne Prüfung mit Exitcode 0 enden und DARF höchstens eine kurze Notiz auf stderr schreiben.

#### Scenario: Werkzeuge fehlen
- **WHEN** der Hook für eine `.ts`-Datei in einem Projektordner ohne `node_modules` läuft
- **THEN** endet er mit Exitcode 0, und die Bearbeitung wird nicht blockiert

#### Scenario: Echter Fehler
- **WHEN** ESLint und TypeScript installiert sind und die bearbeitete Datei einen Lint- oder Typfehler hat
- **THEN** endet der Hook mit Exitcode 2 und gibt die Fehlermeldung auf stderr aus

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
