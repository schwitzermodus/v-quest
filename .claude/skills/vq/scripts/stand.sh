#!/usr/bin/env bash
# Stand für Schritt 0 und 1 des Orchestrators in wenigen Zeilen.
set -u
echo "== main: letzter CI-Lauf"
gh run list --branch main --limit 1 --json conclusion,status,displayTitle \
  --jq '.[] | "\(.status) \(.conclusion // "-")  \(.displayTitle)"'
echo "== Abnahme-Issues (offen)"
gh issue list --label abnahme --state open --json number,title,comments \
  --jq '.[] | "#\(.number) \(.title) | Kommentare: \(.comments | length)" + (if (.comments | length) > 0 then " | zuletzt: " + (.comments[-1].body | gsub("\n"; " ") | .[0:160]) else "" end)'
echo "== Rückfragen vq:frage (offen)"
gh issue list --label vq:frage --state open --json number,title,comments \
  --jq '.[] | "#\(.number) \(.title) | Antworten: \(.comments | length)"'
for label in feedback richtung roadmap; do
  echo "== Backlog: $label"
  gh issue list --label "$label" --state open --limit 30 --json number,title --jq '.[] | "#\(.number) \(.title)"'
done
