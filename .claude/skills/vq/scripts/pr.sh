#!/usr/bin/env bash
# Branch pushen, PR anlegen, Auto-Merge einschalten. Aufruf: pr.sh "<Titel>" <Datei mit PR-Text>
set -eu
title="$1"; body_file="$2"
branch="$(git branch --show-current)"
case "$branch" in
  change/*) ;;
  *) echo "Abbruch: Branch $branch ist kein change/<name>-Branch."; exit 1 ;;
esac
git push -u origin "$branch" >/dev/null 2>&1 || git push origin "$branch"
url="$(gh pr view --json url --jq .url 2>/dev/null || true)"
if [ -z "$url" ]; then
  url="$(gh pr create --base main --head "$branch" --title "$title" --body-file "$body_file")"
fi
gh pr merge "$url" --auto --merge --delete-branch >/dev/null
echo "PR: $url (Auto-Merge an)"
