#!/bin/sh
# Publish source to main and the built site to gh-pages of github.com/isaiahbjork/strata-energy.
# Each branch gets one fresh commit per deploy (no history). Throwaway work dirs in $TMPDIR keep this folder free of .git.
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
REPO=isaiahbjork/strata-energy
WORK=${TMPDIR:-/tmp}/strata-energy-deploy
cd "$ROOT" && { [ -n "$SKIP_BUILD" ] || npm run build; }
gh repo view $REPO >/dev/null 2>&1 || gh repo create $REPO --public --description "Strata Energy: launch and reservation site for a solid-state home battery"
rm -rf "$WORK" && mkdir -p "$WORK/src" "$WORK/pages"
# source → main
rsync -a --exclude node_modules --exclude dist --exclude tools/out --exclude photos-incoming --exclude tools/hdr --exclude 'tools/bg/*.jpg' --exclude JUDGE_R2.md --exclude JUDGE_R3.md --exclude JUDGE_R4.md --exclude REVIEW_R4.md --exclude PROGRESS_R4.md --exclude '.DS_Store' --exclude 'lighthouse/*.json' --exclude 'demo.mp4' "$ROOT"/ "$WORK/src/"
cd "$WORK/src" && git init -q -b main && git add -A && git commit -qm "Update site" && git push -qf https://github.com/$REPO.git main
# dist → gh-pages
rsync -a --delete "$ROOT/dist/" "$WORK/pages/"
cd "$WORK/pages" && touch .nojekyll && git init -q -b gh-pages && git add -A && git commit -qm "Deploy" && git push -qf https://github.com/$REPO.git gh-pages
gh api -X POST repos/$REPO/pages -f "source[branch]=gh-pages" -f "source[path]=/" >/dev/null 2>&1 || true
echo "https://isaiahbjork.github.io/strata-energy/"
