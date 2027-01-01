#!/bin/sh
# /1rir/ 는 내 것, /1rir/mate/ 는 친구 것. 친구 것은 지금 올라가 있는 그대로 두고, MATE=1 일 때만 새로 굽는다
set -e
cd "$(dirname "$0")/.."; npm run build | tail -1; [ -z "$MATE" ] || npm run build:mate | tail -1
N=$(git log -1 --format=%an); E=$(git log -1 --format=%ae); P=$(mktemp -d); cp -r dist/. "$P"; if [ -n "$MATE" ]; then mkdir "$P/mate"; cp -r dist-mate/. "$P/mate"; else git fetch -q https://github.com/Zoohc/1rir gh-pages; git archive FETCH_HEAD mate | tar x -C "$P"; fi; touch "$P/.nojekyll"; cd "$P"
git init -qb gh-pages; git add -A; git -c user.name="$N" -c user.email="$E" commit -qm "배포

Co-Authored-By: Claude <noreply@anthropic.com>"; git push -qf https://github.com/Zoohc/1rir gh-pages; rm -rf "$P"
