## Why

Reflexion des PO nach dem MVP (12.12.2026): Der automatisierte Ablauf funktioniert, aber das Ergebnis ist optisch und spielerisch zu rudimentär, der Ton blieb am iPhone stumm, obwohl alle Tests grün waren, die Lizenzprüfung landete beim PO, Abnahme-Issues wurden nie beantwortet, und die Seitenleiste mit Sitzungen in zwei Ordnern wirkte unübersichtlich. Der Prozess prüft Korrektheit, aber nicht Spielgefühl und nicht das echte Gerät.

## What Changes

- **Spielgefühl-Gate:** Für Spielende sichtbare Changes brauchen in design.md einen Abschnitt „Spielgefühl“ (Rückmeldung je Aktion, Animation, Belohnung, Bezug auf `docs/stil.md`); der Kritiker prüft ihn.
- **Schnellspur für Bugfixes:** Fehlerbehebung ohne neue Regel, Texte oder Gestaltung läuft ohne Produkt-Agent und Kritiker; QA und Merge-Gates bleiben.
- **Gerätenahe Prüfung:** Ton und Optik werden am echten Ergebnis getestet (Audio-Kontext, laufender Sound, sichtbares Element); QA muss genannte Tests lesen, nicht nur ihre Namen. Formate fürs iPhone (`.m4a` plus `.ogg`).
- **Lizenznachweis ohne PO:** Assets nur mit Lizenzdatei des Pakets unter `assets/licenses/` oder selbst prüfbarer Quellseite; ohne Nachweis tauscht der Entwickler das Asset.
- **Abnahme leichter:** Feedback im Chat zählt; der Orchestrator legt die Issues an. Abnahme-Issues nur für sichtbare Changes, mit Prüfpunkten fürs iPhone; der Bericht zeigt Bildschirmfotos (`screens.sh`, Projekt `screens`).
- **Ordnung:** Sitzungen nur im Ordner `v-quest`, Angebot zum Archivieren am Ende des Laufs; Rechner während der vollen Suite wach halten.

## Capabilities

### New Capabilities

### Modified Capabilities
- `dev-workflow`: Spielgefühl-Gate, Schnellspur, gerätenahe Prüfung, Lizenznachweis, Abnahme im Chat.

## Impact

`.claude/skills/vq/` (SKILL.md, references, scripts `check.sh`, neu `screens.sh`), `.claude/agents/`, `CLAUDE.md`, `tests/e2e/CLAUDE.md`, `docs/workflow.md`, `playwright.config.ts` (Projekt `screens`), `tests/screens/`, `package.json` (`test:e2e` auf die Testprojekte begrenzt). Kein Spielcode.

## Annahmen

- Umgesetzt im Auftrag des PO direkt im Chat (Reflexion), ohne Produkt-Agent und Kritiker, weil es ausschließlich Prozessdateien betrifft.
- `docs/stil.md` entsteht erst nach der Wahl einer Stilrichtung durch den PO; bis dahin verweisen die Regeln darauf mit „sobald vorhanden“.
