#!/usr/bin/env bash
# Puts the committed game online: checks, build, push to GitHub, upload to Cloudflare, then confirms the live site has it.
#   npm run deploy
set -euo pipefail
cd "$(dirname "$0")/.."
step() { printf '\n== %s\n' "$1"; }

[[ -z $(git status --porcelain) ]] || { echo 'Commit your changes first, so every build online can be traced to a commit.'; git status --short; exit 1; }
[[ $(git branch --show-current) == master ]] || { echo 'Switch to master first. That is the branch players get.'; exit 1; }
[[ -f public/audio/reveal.mp3 ]] || { echo 'public/audio is missing. The sounds are not in git (see README), so deploy from a computer that has them.'; exit 1; }
npx cf auth whoami >/dev/null 2>&1 || { echo 'Not signed in to Cloudflare. Run: npx cf auth login'; exit 1; }

step 'Checking types and running tests'
npm run --silent typecheck & types=$!
npm test --silent & tests=$!
wait $types
wait $tests

step 'Pushing to GitHub'
git push origin master

step 'Building and uploading'
export HOST_FOR=cloudflare
log=$(mktemp)
trap 'rm -f "$log"' EXIT
commit=$(git rev-parse --short HEAD)
npx cf deploy --tag "$commit" --message "Build $commit" 2>&1 | tee "$log" | { grep -vE '^│  \+ /|assets$|kB' || true; }
url=$(grep -m1 -oE 'https://nobody-special\.[a-z0-9.-]+\.workers\.dev' "$log" || true)
[[ -n $url ]] || { echo 'Uploaded, but Cloudflare gave no address.'; exit 1; }

step 'Checking the live site'
# The service worker lists every file and carries a hash of them all, so if it matches, the whole build is there.
want=$(sha256sum < .cloudflare/output/v1/workers/default/assets/sw.js)
for _ in {1..30}; do
  if [[ $(curl -fsS "$url/sw.js" 2>/dev/null | sha256sum) == "$want" ]]; then
    printf '\nLive: %s  (build %s)\n' "$url" "$commit"
    exit 0
  fi
  sleep 2
done
echo "The upload finished, but $url still serves the old build after a minute."
exit 1
