#!/bin/sh
# 1RIR 저장 프로그램을 내 Cloudflare 계정에 올린다. D1 "one-rir-mate" 만 쓴다. 여러 번 실행해도 된다.
set -e
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT; cd "$D"; export WRANGLER_SEND_METRICS=false
# Node 가 없거나 오래됐으면 공식 파일을 임시 폴더에만 받아 쓰고 끝나면 지운다
if ! command -v npx >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  echo "준비하는 중"; N=v22.20.0; A=$(uname -m); [ "$A" = arm64 ] || A=x64; O=$(uname -s | tr A-Z a-z)
  curl -fsSL "https://nodejs.org/dist/$N/node-$N-$O-$A.tar.gz" | tar xz; export PATH="$D/node-$N-$O-$A/bin:$PATH"
fi
w() { npx -y wrangler@4 "$@"; }
for f in index.js wrangler.toml; do curl -fsSLO "https://zoohc.github.io/1rir/mate/db/$f"; done
echo "1/2 Cloudflare 확인"
if w whoami 2>&1 | grep -qi "not authenticated\|not logged in"; then w login; fi
echo "2/2 올리는 중"
w deploy >/dev/null
echo "끝. 친구에게 이 링크를 보내세요: https://zoohc.github.io/1rir/mate/"
