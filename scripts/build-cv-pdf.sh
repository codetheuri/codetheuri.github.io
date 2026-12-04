#!/usr/bin/env bash
# Rebuild assets/pdfs/Joseph_Theuri_CV.pdf from cv.html (which renders assets/data/profile.js).
# Run after editing profile.js:  ./scripts/build-cv-pdf.sh
set -euo pipefail
cd "$(dirname "$0")/.."

BROWSER="${BROWSER:-$(command -v chromium || command -v chromium-browser || command -v google-chrome || true)}"
if [ -z "$BROWSER" ]; then
  echo "Need Chromium or Google Chrome installed (or set BROWSER=/path/to/chrome)." >&2
  exit 1
fi

OUT="assets/pdfs/Joseph_Theuri_CV.pdf"
mkdir -p "$(dirname "$OUT")"
"$BROWSER" --headless=new --disable-gpu --no-sandbox \
  --virtual-time-budget=8000 --no-pdf-header-footer \
  --print-to-pdf="$OUT" "file://$PWD/cv.html" 2>/dev/null

echo "Wrote $OUT"
