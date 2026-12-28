#!/bin/sh
# 1RIR 저장 프로그램을 내 Cloudflare 계정에 올린다. 계정에 만들어 둔 D1 "one-rir" 하나만 쓴다.
set -e
KEY="$1"; case "$KEY" in *[!A-Za-z0-9]*|"") echo "열쇠가 없어요. 받은 한 줄을 그대로 붙여넣으세요."; exit 1;; esac
command -v npx >/dev/null 2>&1 || { echo "Node.js 가 필요해요: https://nodejs.org"; exit 1; }
D=$(mktemp -d); cd "$D"; export WRANGLER_SEND_METRICS=false
for f in index.js wrangler.toml; do curl -fsSLO "https://zoohc.github.io/1rir/db/$f"; done
echo "1/3 Cloudflare 확인 (처음이면 브라우저가 열려요. 허용을 누르세요)"
npx -y wrangler@4 whoami 2>&1 | grep -qi "not authenticated\|not logged in" && npx -y wrangler@4 login
echo "2/3 올리는 중"
WRANGLER_OUTPUT_FILE_PATH="$D/out.json" npx -y wrangler@4 deploy
SUB=$(grep -o 'one-rir\.[a-z0-9-]*\.workers\.dev' "$D/out.json" | head -1 | sed 's/^one-rir\.//; s/\.workers\.dev$//')
[ -n "$SUB" ] || { echo "주소를 찾지 못했어요. 위에 나온 글을 Claude 에게 보여 주세요."; exit 1; }
npx -y wrangler@4 d1 execute one-rir --remote --yes --command "UPDATE door SET name='$SUB'" >/dev/null 2>&1 || true
LINK="https://zoohc.github.io/1rir/#k=1RIRDB$(printf %s "$SUB" | sed 's/-/Z8/g')Z9$KEY"
printf %s "$LINK" | pbcopy 2>/dev/null || true
echo "3/3 끝. 연결 링크를 복사해 두었어요:"; echo "$LINK"
