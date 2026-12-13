#!/usr/bin/env bash
# Bildschirmfotos im iPhone-Format (390 × 844, Touch) gegen den lokalen Build.
# Aufruf: screens.sh [Ausgabeordner]   Standard: test-results/screens
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT="${1:-test-results/screens}"
mkdir -p "$OUT"
SCREENS_DIR="$OUT" npx playwright test --project=screens --reporter=line >"$OUT/lauf.log" 2>&1
status=$?
ls "$OUT"/*.png 2>/dev/null
[ $status -eq 0 ] || { echo "Nicht alle Bildschirme erfasst, siehe $OUT/lauf.log"; tail -n 20 "$OUT/lauf.log"; }
exit 0
