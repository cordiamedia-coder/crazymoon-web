#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="https://github.com/cordiamedia-coder/crazymoon-web.git"
cd "$ROOT"

npm run build

rm -rf .deploy
cp -a dist .deploy
cd .deploy
git init -b gh-pages >/dev/null
git config user.name "cordiamedia-coder"
git config user.email "cordiamedia-coder@users.noreply.github.com"
git add -A
git commit -m "Deploy Crazy Moon site $(date -u +%Y-%m-%dT%H:%MZ)" >/dev/null
git push -f "$REPO" gh-pages

echo "Deployed: https://cordiamedia-coder.github.io/crazymoon-web/"
echo "Pages build may take ~30s. Check: gh api repos/cordiamedia-coder/crazymoon-web/pages/builds/latest --jq .status"
