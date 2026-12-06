#!/bin/sh
# Lighthouse against a local static mirror of GitHub Pages (or LH_BASE=https://isaiahbjork.github.io).
BASE=${LH_BASE:-http://localhost:5187}
mkdir -p lighthouse
for page in "" preorder.html; do
  name=${page%.html}; name=${name:-home}
  npx -y lighthouse@12 "$BASE/strata-energy/$page" --quiet --chrome-flags="--headless=new" --output=json --output=html --output-path=lighthouse/$name-mobile${LH_SUFFIX}
  npx -y lighthouse@12 "$BASE/strata-energy/$page" --quiet --chrome-flags="--headless=new" --preset=desktop --output=json --output=html --output-path=lighthouse/$name-desktop${LH_SUFFIX}
done
