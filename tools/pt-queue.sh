#!/bin/sh
# Render every product image from the canonical model. Dev server on :5186 must be running.
set -e
export BASE=http://localhost:5188
cd "$(dirname "$0")/.."

node tools/pt-run.mjs studio-frost studio-graphite profile2 detail-mark detail-gland macro2 pair
node tools/pt-run.mjs cfg-frost-10 cfg-frost-20 cfg-frost-30 cfg-graphite-10 cfg-graphite-20 cfg-graphite-30
node tools/pt-run.mjs exterior:mask exterior:plate:250 exterior:beauty:500
node tools/pt-run.mjs garage:mask garage:plate:250 garage:beauty:450
node tools/pt-run.mjs cta:mask cta:plate:250 cta:beauty:500
node tools/pt-run.mjs exploded
echo ALL DONE
