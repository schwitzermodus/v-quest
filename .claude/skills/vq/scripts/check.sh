#!/usr/bin/env bash
# Prüfkette mit knapper Ausgabe: je Schritt eine Zeile, bei Fehlern nur die letzten Zeilen.
# Aufruf: check.sh [--e2e=none|all|<datei>[,<datei>…]]
#   none (Standard)  nur Lint, Typecheck, Inhalte, Unit-Tests
#   all              zusätzlich die volle Browser-Suite (einmal pro Change, Orchestrator)
#   <dateien>        zusätzlich nur diese Browser-Tests (Entwickler, QA)
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1

E2E=none
for arg in "$@"; do
  case "$arg" in
    --e2e=*) E2E="${arg#--e2e=}" ;;
    *) echo "Unbekanntes Argument: $arg"; exit 64 ;;
  esac
done

LOG_DIR="$(mktemp -d)"

summary() {
  grep -aE '^ +Tests +[0-9]+|^ +[0-9]+ (passed|failed|flaky|skipped)' "$1" | sed -E 's/^ +//; s/ +/ /g' | paste -sd ',' -
}

step() {
  local name="$1"; shift
  local start=$SECONDS
  if "$@" >"$LOG_DIR/$name.log" 2>&1; then
    printf 'ok   %-10s %4ss  %s\n' "$name" "$((SECONDS - start))" "$(summary "$LOG_DIR/$name.log")"
  else
    printf 'ROT  %-10s %4ss  %s\n' "$name" "$((SECONDS - start))" "$(summary "$LOG_DIR/$name.log")"
    echo "--- letzte Zeilen ---"
    grep -av '^\s*$' "$LOG_DIR/$name.log" | tail -n 60
    echo "--- volles Log: $LOG_DIR/$name.log"
    exit 1
  fi
}

step lint      npm run lint
step typecheck npm run typecheck
step inhalte   npm run content:check
step unit      npm test

case "$E2E" in
  none) ;;
  all) step e2e env CI=true npx playwright test --project=mobil-hochkant --project=desktop ;;
  *)   IFS=',' read -r -a files <<<"$E2E"; step e2e env CI=true npx playwright test --project=mobil-hochkant --project=desktop "${files[@]}" ;;
esac
echo "Alles grün."
