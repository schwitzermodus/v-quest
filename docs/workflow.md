# V Quest – Agentischer Workflow

Verbindlich ist die Spec [`dev-workflow`](../openspec/specs/dev-workflow/spec.md). Hier steht der Ablauf zum Nachlesen.

## Deine Rolle als Product Owner

Du bist nur an **zwei Stellen** beteiligt:

| Wann | Was du tust | Wo |
| --- | --- | --- |
| **Richtung** | Thema vorgeben oder einfach „weiter“ sagen | In Claude Code: `/vq <Thema>` oder `/vq weiter` · oder am Handy ein Issue mit Label `richtung` anlegen |
| **Abnahme** | Live-Stand am iPhone anspielen, mit „ok“ antworten oder beschreiben, was nicht passt | Einfach im Chat (auch zusammen mit `/vq weiter`) oder im Issue mit Label `abnahme`. Bildschirmfotos zeigt dir der Bericht direkt. |

Dazu kommen **seltene Rückfragen**: Wenn die Agenten eine echte Produktentscheidung brauchen, entsteht ein Issue mit Label `vq:frage`, darin Optionen und eine Empfehlung. Pro Meilenstein (Change 5, 10, 11) überfliegst du außerdem die [Faktencheck-Sammelliste](faktencheck.md).

**Was du nie tun musst:** Lizenzen, Quellen oder Technik prüfen. Das machen die Agenten; Assets kommen nur aus Quellen mit prüfbarer Lizenzdatei.

**Ordnung in der Seitenleiste:** Starte Sitzungen immer im Ordner `v-quest`. Am Ende jedes Laufs bietet der Orchestrator an, die Sitzung zu archivieren; alle V-Quest-Sitzungen liegen in der Gruppe „V Quest“.

## Ablauf eines Changes

**Zwei Spuren:** Neue Inhalte, Regeln oder Gestaltung laufen über Refinement mit Produkt-Agent und Kritiker. Reine Fehlerbehebungen (`fix-…`) nehmen die **Schnellspur**: Der Orchestrator schreibt einen kurzen Change selbst, QA und alle Merge-Prüfungen bleiben. Für alles Sichtbare gilt `docs/stil.md`, und der Kritiker verlangt einen Abschnitt „Spielgefühl“.


```mermaid
flowchart LR
  R["Richtung<br/>(PO oder Backlog)"] --> P["vq-produkt<br/>Proposal + Specs + Tasks"]
  P --> K{"vq-kritiker"}
  K -- REVISE --> P
  K -- APPROVE --> E["vq-entwickler<br/>Code + Tests"]
  E --> Q{"vq-qa ∥ vq-inhalt"}
  Q -- BLOCK --> E
  Q -- APPROVE --> A["Archiv im selben PR"]
  A --> PR["Pull Request<br/>Auto-Merge"]
  PR --> G{"CI + Agenten-Review<br/>in GitHub"}
  G -- BLOCK --> E
  G -- grün --> D["Deploy + Live-Smoke-Test"]
  D --> AB["Abnahme-Issue<br/>an den PO"]
  AB -- Feedback --> R
```

1. **Rückmeldungen einsammeln:** offene `abnahme`-Issues auswerten (ok → schließen, Kritik → `feedback`-Issues), Antworten auf `vq:frage` übernehmen.
2. **Thema wählen:** vorgegebenes Thema oder nach Priorität `feedback` → `richtung` → `roadmap`.
3. **Refinement:** Der Produkt-Agent schreibt den OpenSpec-Change, der Kritiker prüft ihn. Höchstens 3 Runden, sonst Rückfrage an dich.
4. **Entwicklung:** Der Entwickler-Agent setzt die Tasks um, alle Tests müssen grün sein.
5. **Prüfung:** Der QA-Agent belegt jedes Spec-Szenario mit einem Test oder Browserlauf. Der Inhalts-Agent prüft Ton und Fakten an den geöffneten Quellen. Höchstens 2 Fix-Runden.
6. **Archiv:** Der Change wird im selben PR archiviert, die Specs zeigen danach den neuen Stand.
7. **Merge:** Der PR geht mit Auto-Merge raus. GitHub mergt erst, wenn „Prüfen und bauen“ und „Agenten-Review“ grün sind (Branch-Schutz).
8. **Live:** Deploy (bei Serverfehler automatisch ein zweiter Versuch), danach der Smoke-Test (`@smoke`-Teilmenge) gegen die Live-URL, danach Abnahme-Issue an dich.

## Sparsam arbeiten

| Hebel | Regel |
| --- | --- |
| Sitzung | Ein Change pro Sitzung, gestartet im Ordner `v-quest`. Danach `/clear` oder neue Sitzung, dann `/vq weiter`. |
| Modelle | Alle Agenten auf Sonnet. Der Entwickler läuft auf Opus nur bei neuer Minispiel-Mechanik oder nach einem gescheiterten Fix. Das GitHub-Review läuft auf Sonnet. |
| Tests | Entwickler und QA: statische Prüfungen plus nur die betroffenen Browser-Tests. Volle Suite einmal beim Orchestrator, dann in der CI (sechs parallele Teile im Playwright-Container, das Touch-Projekt mit den langen Spielläufen in vier davon). Nach dem Deploy nur die `@smoke`-Tests. |
| Kontext | Root-`CLAUDE.md` ist eine kurze Projektkarte. Regeln je Bereich stehen in `src/core/`, `src/minigames/`, `src/content/` und `tests/e2e/` als `CLAUDE.md` und werden erst geladen, wenn dort gearbeitet wird. Der Skill `vq` liest Details je Phase aus `references/`. |
| Skripte | `.claude/skills/vq/scripts/`: `check.sh` (Prüfkette, eine Zeile je Schritt), `stand.sh` (Abnahmen, Rückfragen, Backlog), `pr.sh` (Push, PR, Auto-Merge). |

## Rollen

| Agent | Datei | Aufgabe | Urteil |
| --- | --- | --- | --- |
| Orchestrator | `.claude/skills/vq/SKILL.md` (+ `references/`, `scripts/`) | steuert den Ablauf, eskaliert | – |
| Produkt | `.claude/agents/vq-produkt.md` | Ideation, Refinement zum OpenSpec-Change | – |
| Kritiker | `.claude/agents/vq-kritiker.md` | ersetzt die Proposal-Freigabe | APPROVE / REVISE |
| Entwickler | `.claude/agents/vq-entwickler.md` | Code und Tests | – |
| QA | `.claude/agents/vq-qa.md` | Spec-Abdeckung, Tests, Browser, Fehlersuche | APPROVE / BLOCK |
| Inhalt | `.claude/agents/vq-inhalt.md` | Ton-Leitplanken, Faktencheck, Sammelliste | APPROVE / BLOCK |
| GitHub-Review | `.github/workflows/agent-review.yml` | unabhängiges Review jedes PRs (Pflicht-Check) | APPROVE / BLOCK |

Kein Agent bewertet seine eigene Arbeit. Jeder Prüfer startet mit frischem Kontext.

## Wann die Agenten dich fragen

Nur in diesen Fällen, und dann per `vq:frage`-Issue:

- Es braucht eine echte Produktentscheidung, die das GDD nicht beantwortet.
- Eine Änderung würde dem GDD widersprechen.
- Ton oder Fakten bleiben zweifelhaft.
- Eine Prüfschleife erreicht ihr Limit.

Alle anderen Entscheidungen treffen die Agenten selbst und dokumentieren sie im PR unter „Annahmen“.

## Einrichtung (einmalig, durch dich)

### 1. Token für das Agenten-Review in GitHub

Das Review läuft über dein Claude-Abo.

1. In einem Terminal: `claude setup-token` → im Browser bestätigen → Token (beginnt mit `sk-ant-oat`) in die Zwischenablage kopieren.
2. In PowerShell als Secret hinterlegen. Der Befehl entfernt Zeilenumbrüche und Leerzeichen, die beim Kopieren aus dem umgebrochenen Terminal entstehen:

   ```powershell
   $t = (Get-Clipboard -Raw) -replace '\s',''; if ($t -like 'sk-ant-oat*') { gh secret set CLAUDE_CODE_OAUTH_TOKEN --repo schwitzermodus/v-quest --body $t; "Secret gesetzt (Länge $($t.Length))" } else { 'Die Zwischenablage enthält kein Token. Erst das Token kopieren, dann diesen Befehl ausführen.' }; Remove-Variable t
   ```

   Den Befehl nicht in die Zwischenablage kopieren (das würde das Token überschreiben), sondern abtippen oder in der Claude-App über die Run-Schaltfläche starten.

   Alternativ im Browser: Repo **v-quest** → Settings → Secrets and variables → Actions → **New repository secret**, Name `CLAUDE_CODE_OAUTH_TOKEN`. Das Token dort in einer Zeile ohne Umbrüche einfügen.
3. Fertig. Ohne gültiges Secret schlägt der Check „Agenten-Review“ absichtlich fehl und nennt den Grund (fehlt, Umbrüche, falsche Form), und nichts wird gemergt.

### 2. Weniger Rückfragen in lokalen Agenten-Läufen (optional)

Damit `/vq` nicht bei jedem Routinebefehl nach Erlaubnis fragt, kannst du in `.claude/settings.json` (oder `.claude/settings.local.json`) diese Regeln eintragen. Claude darf seine eigenen Berechtigungen nicht selbst erweitern, deshalb machst du das:

```json
{
  "permissions": {
    "allow": [
      "Bash(npm run lint)", "Bash(npm run typecheck)", "Bash(npm test)", "Bash(npm run test:e2e)",
      "Bash(npm run build)", "Bash(npm ci)", "Bash(npx -y @fission-ai/openspec@2.2.0:*)",
      "Bash(git status:*)", "Bash(git diff:*)", "Bash(git log:*)", "Bash(git switch:*)",
      "Bash(git add:*)", "Bash(git commit:*)", "Bash(git pull --ff-only:*)", "Bash(git push -u origin change/:*)",
      "Bash(gh pr create:*)", "Bash(gh pr view:*)", "Bash(gh pr checks:*)", "Bash(gh pr diff:*)",
      "Bash(gh pr merge --auto --merge --delete-branch:*)",
      "Bash(gh issue list:*)", "Bash(gh issue view:*)", "Bash(gh issue create:*)",
      "Bash(gh issue comment:*)", "Bash(gh issue close:*)",
      "Bash(gh run list:*)", "Bash(gh run view:*)", "Bash(gh run watch:*)", "WebFetch"
    ],
    "deny": [
      "Bash(git push --force:*)", "Bash(git push -f:*)", "Bash(git push origin main:*)",
      "Bash(gh pr merge --admin:*)", "Bash(gh repo delete:*)", "Bash(gh secret:*)"
    ]
  }
}
```

### 3. Sofort-Prüfung nach jeder Bearbeitung (empfohlen)

Das Skript `.claude/hooks/check-edited.mjs` prüft nach jeder Bearbeitung einer TypeScript-Datei Lint und Typen (≈ 2 s) und meldet Fehler sofort an den Agenten. Sind ESLint oder TypeScript nicht installiert (kein `npm ci`), endet der Hook ohne Prüfung mit Exitcode 0 und passt daher gefahrlos in die eingecheckte `settings.json`; das Eintragen macht der PO. Claude trägt Hooks nicht selbst ein; du ergänzt in `.claude/settings.json` (gemeinsam mit den Regeln aus Abschnitt 2, falls du sie nutzt):

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/check-edited.mjs\"", "timeout": 60 }]
      }
    ]
  }
}
```
