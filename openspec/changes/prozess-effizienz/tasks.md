# Tasks

## 1. CI und Tests

- [x] 1.1 `ci.yml`: Job `statisch` (Lint, Typecheck, Inhalte, Unit, Build, Pages-Artefakt), Matrix `e2e` mit `--shard=n/4`, Gate-Job „Prüfen und bauen“ mit `if: always()`, der nur bei `success` beider Vorgänger grün ist; Deploy hängt am Gate; prüfen: Lauf auf dem PR zeigt vier Teile und den grünen Pflicht-Check
- [x] 1.2 Smoke-Teilmenge: Tag `@smoke` an je einem Test für Startszene, Stufenwahl, Pfad/Overlay, Lexikon, Spielstand und Wocheneinkauf; Skript `test:e2e:smoke`; Live-Smoke nutzt es; prüfen: `npx playwright test --grep @smoke --list` zeigt 14 Tests in beiden Projekten
- [x] 1.3 `agent-review.yml`: Review auf Sonnet, liest die CLAUDE.md der berührten Ordner; prüfen: Agenten-Review auf dem PR läuft durch

## 2. Agenten und Skill

- [x] 2.1 Agenten-Frontmatter `model: sonnet`; Lese- und Testvorgaben je Rolle knapp; prüfen: `grep model: .claude/agents/*.md` zeigt keine `inherit` mehr
- [x] 2.2 `vq`-Skill: kurze `SKILL.md`, `references/` je Phase, `scripts/check.sh`, `scripts/stand.sh`, `scripts/pr.sh`; prüfen: `check.sh --e2e=none` läuft grün und gibt je Schritt eine Zeile aus

## 3. Ordner-Kontext und Hook

- [x] 3.1 Root-`CLAUDE.md` als Projektkarte; `CLAUDE.md` in `src/minigames/`, `src/content/`, `src/core/`, `tests/e2e/`; prüfen: jede Regel aus der alten Root-Datei steht genau an einer Stelle
- [x] 3.2 Hook-Skript `.claude/hooks/check-edited.sh` (Lint der Datei, inkrementeller Typecheck) und Vorschlag für `.claude/settings.json` in `docs/workflow.md`; prüfen: Skript meldet einen absichtlichen Typfehler mit Exitcode 2
- [x] 3.3 `docs/workflow.md` an den neuen Ablauf anpassen; prüfen: Ablauf nennt Testaufwand je Phase und Modellwahl
