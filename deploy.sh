#!/usr/bin/env bash
# Publish the concept sample to GitHub Pages.
# Usage: ./deploy.sh "commit message"
set -euo pipefail

SRC="${SRC:-G:/My Drive/Hermes/influencer-shop-2026-12-02/storefront-sample-v1}"
DEST="$(cd "$(dirname "$0")" && pwd)"

cp "$SRC/index.html" "$SRC/app.css" "$SRC/app.js" "$DEST/"
cp "$SRC/ds/styles.css" "$DEST/ds/"
cp "$SRC/README.md" "$DEST/"

cd "$DEST"
git add -A
if git diff --cached --quiet; then
  echo "No changes to publish."
  exit 0
fi
git commit -m "${1:-Update storefront concept}"
git push origin main
echo "Pushed. GitHub Pages rebuilds in about 30-60s: https://dizang.github.io/studio01-concept/"
