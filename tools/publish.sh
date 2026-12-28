#!/bin/sh
# 두 판을 함께 올린다: /1rir/ 는 내 것, /1rir/mate/ 는 친구 것
set -e
cd "$(dirname "$0")/.."; npm run build | tail -1; npm run build:mate | tail -1
N=$(git log -1 --format=%an); E=$(git log -1 --format=%ae); P=$(mktemp -d); cp -r dist/. "$P"; mkdir "$P/mate"; cp -r dist-mate/. "$P/mate"; touch "$P/.nojekyll"; cd "$P"
git init -qb gh-pages; git add -A; git -c user.name="$N" -c user.email="$E" commit -qm "배포

Co-Authored-By: Claude <noreply@anthropic.com>"; git push -qf https://github.com/Zoohc/1rir gh-pages; rm -rf "$P"
