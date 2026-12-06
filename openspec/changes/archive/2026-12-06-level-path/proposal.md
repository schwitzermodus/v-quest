# Proposal

## Why

Spielkern und Inhalte stehen, aber im Browser sieht man nur einen Titel mit „Bald geht’s los!“. `level-path` (Issue #7) macht daraus den ersten echten Einstieg: Stufenwahl, Jonas’ Level-Pfad und die Lebenswerte-Leiste. Es ist der erste Change, den der Product Owner am iPhone (Safari, Hochformat) abnimmt. Er muss sich dort wie ein Spiel anfühlen: große Touch-Ziele, gut lesbar, spürbare Rückmeldung beim Tippen und ein Zurück, das nie ins Leere führt. Die Minispiele bauen danach direkt auf diesem Pfad auf.

## What Changes

- **Stufenwahl auf der Startszene:** Unter Titel und Untertitel stehen alle fünf Figuren als große Karten in Stufenreihenfolge (Tom, Mia, Jonas, Aylin, Helga), jeweils mit Name, „Stufe N · Bezeichnung“, Kurzbeschreibung und eigener Farbe. Jonas ist spielbar und hervorgehoben, die übrigen vier sind gedämpft und als „Bald verfügbar“ gekennzeichnet. Ein Tipp auf eine nicht verfügbare Figur zeigt einen kurzen, freundlichen Hinweis statt einer Sackgasse. Der bisherige Hinweis „Bald geht’s los!“ entfällt.
- **Level-Pfad für Jonas:** eine Karte mit den fünf Stationen von unten nach oben, verbunden durch einen Weg. Jede Station zeigt Nummer und Titel. Gesperrte Stationen tragen ein Schloss, offene zeigen ihre besten Sterne (drei Plätze). Die nächste zu spielende Station ist hervorgehoben, die Quiz-Station sieht anders aus als die Minispiel-Stationen. Oben stehen eine Zurück-Schaltfläche, Jonas’ Name und die Sternesumme („2 / 15“).
- **Lebenswerte-Leiste:** Auf dem Pfad zeigt eine Leiste Beziehungen, Budget und Gelassenheit von Jonas mit Zahl (0–100) und Füllstand. Sie aktualisiert sich nach jedem verbuchten Ergebnis.
- **Offene Station antippen:** Ein Overlay „Kommt bald!“ zeigt Titel, Spielart und die betroffenen Lebenswerte der Station und erklärt freundlich, dass Minispiel bzw. Quiz bald kommen. Schließen per „Alles klar“, Tipp daneben oder Zurück des Browsers. Es wird nichts verbucht.
- **Gesperrte Station antippen:** ein kurzer Hinweis, welche Station vorher mindestens einen Stern braucht.
- **Zurück-Navigation:** Zurück-Schaltfläche, Zurück-Taste des Browsers und die Wischgeste in Safari führen vom Overlay zurück zum Pfad und vom Pfad zur Stufenwahl. Vorwärts des Browsers führt wieder hin. Ein Neuladen startet immer auf der Stufenwahl, und Zurück verhält sich danach wie bei einem frischen Aufruf.
- **Handy-Tauglichkeit für alle Szenen:** Jedes antippbare Element ist mindestens 100 × 100 Spielpixel groß, jeder Text mindestens 32 Spielpixel. Auch in der sichtbaren Fläche von Safari mit Leisten (375 × 635) sind das mindestens 44 bzw. 15 Bildschirmpixel. Texte bleiben in ihrer Karte und überlappen nicht. Jedes Antippen löst die bestehende Hüpf-Rückmeldung am getippten Element aus, auch wenn es gerade nichts auslösen kann.
- **Vorschau-Modus für die Abnahme:** Wer das Spiel mit `?vorschau` in der Adresse öffnet, sieht ein deutliches „Vorschau“-Abzeichen und im „Kommt bald!“-Overlay die Knöpfe 0 ★ bis 3 ★. Sie verbuchen ein Ergebnis nach den echten Regeln des Spielkerns, sodass der PO Freischaltung, Sterne und Lebenswerte am Handy erleben kann. Der Vorschau-Modus arbeitet mit einem eigenen Spielstand im Arbeitsspeicher und berührt den gespeicherten Spielstand nie.
- **Test-Hook:** Der bestehende, nur lesende Test-Hook veröffentlicht ausschließlich Kopien und meldet zusätzlich Szene, antippbare Elemente samt Position, Stationszustände, Lebenswerte, Overlay und Hinweise. Playwright tippt damit echt auf das Spielfeld (Touch im Mobil-Projekt, Maus im Desktop-Projekt) und prüft Zustände statt Bilder.
- **Texte:** Alle neuen Texte (Stufenwahl, Hinweise, Overlay, Spielarten, Lebensbereiche, Lebenswerte, Vorschau) kommen als Schlüssel in `locales/de.json`.

**Nicht im Scope:**
- Minispiel-Schnittstelle, Start eines Minispiels, Ergebnis-Screen, Wissenskarten und Lexikon (`minigame-framework`) sowie jedes konkrete Minispiel (`minigame-*`, `quiz-station`)
- Wirkung der Lebenswerte auf das nächste Level; die Leiste zeigt die Werte nur an
- Pfade für Tom, Mia, Aylin und Helga, Abschnitte, Aufstieg zur nächsten Stufe
- Figuren-Illustrationen, Asset-Packs, Sound und Ton-Schalter (`assets-and-sound`); Figuren erscheinen vorerst als Farbkreis mit Anfangsbuchstaben
- Vibration beim Tippen (Safari auf dem iPhone unterstützt sie nicht); die Rückmeldung bleibt sichtbar
- Eigenes Querformat-Layout, Barrierefreiheit, Englisch
- Spielstand zurücksetzen, Einstellungen, Rückkehr nach dem Neuladen in die zuletzt offene Szene

## Annahmen

1. **Offene Station = „Kommt bald!“-Overlay.** Bis `minigame-framework` und `minigame-reaction` kommen, öffnet eine offene Station ein Overlay mit Titel, Spielart und betroffenen Lebenswerten der Station und einem freundlichen Text. Es führt immer zurück auf den Pfad und verbucht nichts. Ein Ergebnis-Screen oder Minispiel-Rahmen wird bewusst nicht vorweggenommen; `minigame-framework` ersetzt das Overlay für Stationen mit fertigem Minispiel.
2. **Vorschau-Modus statt sichtbarer Schummelknöpfe.** Ohne Minispiele könnte der PO Freischaltung, Sterne und Lebenswerte am Handy sonst gar nicht erleben. Abgewogen:
   - Nichts vorsehen: Der PO sähe bis Change 6 nur Station 1 offen und alles andere gesperrt.
   - Nur einen Test-Hook für Playwright: Das Verhalten wäre getestet, aber nicht erlebbar.
   - Gewählt: ein Vorschau-Modus, der nur über `?vorschau` in der Adresse aktiv wird, immer sichtbar als „Vorschau“ gekennzeichnet ist und einen eigenen Spielstand im Arbeitsspeicher nutzt. Normale Spielende sehen ihn nie, und echte Spielstände bleiben sauber.

   Das Abnahme-Issue nennt beide Links. Ob der Modus nach dem MVP bleibt, entscheidet ein späterer Change.
3. **Lebenswerte in der Vorschau:** Jeder von der Station betroffene Lebenswert ändert sich um (Sterne − 1) × 5, also −5, 0, +5 oder +10. Die Quiz-Station ändert keine Lebenswerte. Das ist nur eine Vorschau-Regel, damit die Leiste sichtbar reagiert, keine Spielregel; die echten Werte liefern später die Minispiele.
4. **Test-Hook bleibt nur lesend.** Playwright legt Spielstände wie im bestehenden Test `save.spec.ts` über den lokalen Speicher an und tippt über die gemeldeten Positionen echt aufs Spielfeld. Der Hook veröffentlicht nur eingefrorene Kopien ohne Funktionen. Es gibt keine schreibende Testfunktion im veröffentlichten Spiel. Die Live-Prüfung nutzt dieselben Tests.
5. **Pfad von unten nach oben**, Station 1 unten, wie bei klassischen Puzzle-Spielen. Alle fünf Stationen passen ohne Scrollen auf den Bildschirm.
6. **Mindestgrößen mit Reserve:** In Safari ist die sichtbare Fläche durch die Leisten kleiner als der Bildschirm, auf einem kleinen iPhone etwa 375 × 635 Pixel. Das Spielfeld schrumpft dort auf Faktor ≈ 0,5. Deshalb gelten 100 × 100 Spielpixel für Touch-Ziele (≥ 49 Bildschirmpixel, über den 44 Punkten aus den iOS-Richtlinien) und 32 Spielpixel für Schrift (≥ 15,8 Bildschirmpixel). Ein eigener Playwright-Test prüft das in genau dieser Fenstergröße.
7. **Auslösen beim Loslassen:** Die Hüpf-Rückmeldung startet beim Aufsetzen des Fingers, die Aktion beim Loslassen auf demselben Element. Mehrfaches schnelles Tippen löst einen Szenenwechsel genau einmal aus. Gesperrte Elemente hüpfen trotzdem, damit sich kein Tipp tot anfühlt. Ausgenommen ist nur der Overlay-Hintergrund; seine Rückmeldung ist das Schließen.
8. **Zurück und Vorwärts:** Pfad und Overlay legen je einen Verlaufseintrag an, der sein Ziel selbst beschreibt. Der Eintrag entsteht synchron im Tipp, nur der sichtbare Wechsel wartet auf das Hüpfen. Sonst könnte Safari den Eintrag bei der Wischgeste überspringen und das Spiel verlassen. Zurück und Vorwärts zeigen immer die Ansicht ihres Eintrags. Nach einem Neuladen startet das Spiel laut `app-shell` auf der Stufenwahl und räumt den Verlauf so auf, dass das erste Zurück das Spiel wie bei einem frischen Aufruf verlässt. Ein Wiederherstellen der zuletzt offenen Ansicht wäre aufwendiger und widerspräche `app-shell`.
9. **Nächste Station** ist die erste offene Station ohne mindestens einen Stern. Haben alle Stationen mindestens einen Stern, ist keine hervorgehoben.
10. **Sternesumme** zeigt erreichte von höchstens möglichen Sternen, bei Jonas `/ 15` (5 Stationen × 3).
11. **Gesperrte Stationen** zeigen keine Sterne. Offene Stationen zeigen immer drei Sternplätze, gefüllt nach bestem Ergebnis. „Nicht gespielt“ und „0 Sterne“ sehen auf dem Pfad gleich aus.
12. **Hinweise** (nicht verfügbare Figur, gesperrte Station) verschwinden nach spätestens 3 Sekunden oder beim nächsten Tipp. Der Hinweis zu nicht verfügbaren Figuren ist ein gemeinsamer Text mit dem Namen der Figur, damit keine Figur auf ihre Lebensweise reduziert wird.
13. **Eigener Text für die Quiz-Station** im Overlay („Die Quizfragen werden gerade noch gemischt …“), weil „Minispiel“ dort nicht passt.
14. **Textvorschläge** stehen in design.md, Entscheidung 9. Der Inhalts-Agent prüft sie, die PR-Beschreibung listet sie auf.

## Capabilities

### New Capabilities

- `stage-select`: Stufenwahl auf der Startszene: alle fünf Figuren, Kennzeichnung „Bald verfügbar“, Hinweis bei nicht verfügbaren Figuren, Wechsel zum Pfad der verfügbaren Figur.
- `level-path-view`: Anzeige des Level-Pfads einer Figur mit Stationszuständen, Sternen, nächster Station und Sternesumme, das „Kommt bald!“-Overlay, der Hinweis bei gesperrten Stationen und die Zurück-Navigation.
- `life-values-bar`: Anzeige der drei Lebenswerte einer Figur mit Zahl und Füllstand, aktuell nach jedem verbuchten Ergebnis.
- `preview-mode`: Vorschau-Modus über die Adresse, mit eigenem Spielstand im Arbeitsspeicher und Knöpfen zum Ausprobieren von Ergebnissen.

### Modified Capabilities

- `app-shell`: Die Startszene zeigt die Stufenwahl statt des Hinweises auf den kommenden Spielstart. Die Tipp-Rückmeldung gilt für jedes antippbare Element statt nur für den Titel (außer dem Overlay-Hintergrund). Neu sind Mindestgrößen für Touch-Ziele und Schrift sowie die Regel, dass Texte in ihrer Fläche bleiben.

## Impact

- Neu: `src/scenes/PathScene.ts`, `src/ui/` (Tipp-Ziel mit Rückmeldung, Hinweis, Lebenswerte-Leiste, „Kommt bald!“-Overlay, Pfad-Ansichtsmodell, Zurück-Navigation), `src/preview.ts`, Unit-Tests unter `tests/unit/`, E2E-Tests und Hilfsfunktionen unter `tests/e2e/`.
- Geändert: `src/scenes/StartScene.ts` (Stufenwahl), `src/main.ts` (Szenen, Navigation), `src/session.ts` (Vorschau-Sitzung), `src/testHook.ts` (mehr Zustand), `src/config.ts` (Farben, Maße), `locales/de.json`, `tests/e2e/smoke.spec.ts` und `tests/e2e/save.spec.ts` (neue Startszene), `tests/unit/i18n.test.ts`, `src/ui/README.md`.
- Keine Änderung an `src/core`, am Spielstandformat, an den Inhaltsdaten oder Schemas. Keine neuen Abhängigkeiten.
