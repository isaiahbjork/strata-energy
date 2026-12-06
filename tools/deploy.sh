#!/bin/bash
# Strata Energy: builds with Vite and publishes dist/.
# Publishes to the gh-pages branch of github.com/isaiahbjork/strata-energy as a normal commit (no force-push).
# GitHub Pages serves gh-pages; main holds the source and README and is never touched here.
set -e
REPO=isaiahbjork/strata-energy
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT" && { [ -n "$SKIP_BUILD" ] || npm run build; }
OUT="$ROOT/dist"
TMP=$(mktemp -d)
git clone -q --depth 1 --branch gh-pages "https://github.com/$REPO.git" "$TMP"
rsync -a --delete --exclude .git --exclude .DS_Store "$OUT/" "$TMP/"
touch "$TMP/.nojekyll"
cd "$TMP" && git add -A
if git diff --cached --quiet; then echo "gh-pages already up to date"; else git commit -qm "Publish site build" && git push -q origin gh-pages; fi
cd "$ROOT" && rm -rf "$TMP"
echo "https://isaiahbjork.github.io/${REPO#*/}/"
