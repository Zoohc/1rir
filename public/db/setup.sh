#!/bin/sh
# 1RIR 저장 프로그램을 내 Cloudflare 계정에 올린다. D1 "one-rir" 와 사람 확인 위젯 "1RIR" 만 쓴다. 여러 번 실행해도 된다.
set -e
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT; cd "$D"; export WRANGLER_SEND_METRICS=false
# Node 가 없거나 오래됐으면 공식 파일을 임시 폴더에만 받아 쓰고 끝나면 지운다
if ! command -v npx >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  echo "준비하는 중"; N=v22.20.0; A=$(uname -m); [ "$A" = arm64 ] || A=x64; O=$(uname -s | tr A-Z a-z)
  curl -fsSL "https://nodejs.org/dist/$N/node-$N-$O-$A.tar.gz" | tar xz; export PATH="$D/node-$N-$O-$A/bin:$PATH"
fi
w() { npx -y wrangler@4 "$@"; }
pick() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const i=s.search(/^[\[{]/m);let j;try{j=JSON.parse(s.slice(i))}catch{return}const x=Array.isArray(j)?j.find(q=>q.name==="1RIR"&&q.domains?.includes("zoohc.github.io")):j;process.stdout.write(x?.[process.argv[1]]??"")})' "$1"; }
for f in index.js wrangler.toml; do curl -fsSLO "https://zoohc.github.io/1rir/db/$f"; done
echo "1/3 Cloudflare 확인"
if w whoami 2>&1 | grep -qi "not authenticated\|not logged in"; then w login; fi
echo "2/3 사람 확인 만드는 중"
w turnstile widget list --json > list.json 2> err.txt || { echo "권한을 한 번 더 확인할게요. 브라우저에서 허용을 누르세요"; w login; w turnstile widget list --json > list.json; }
SITE=$(pick sitekey < list.json)
[ -n "$SITE" ] || SITE=$(w turnstile widget create 1RIR --domain zoohc.github.io --mode managed --json | pick sitekey)
SECRET=$(w turnstile widget get "$SITE" --json | pick secret)
[ -n "$SITE" ] && [ -n "$SECRET" ] || { echo "사람 확인을 만들지 못했어요. 위에 나온 글을 Claude 에게 보여 주세요."; exit 1; }
echo "3/3 올리는 중"
printf '%s' "$SECRET" | w secret put TURNSTILE >/dev/null
w deploy --var "SITE:$SITE" >/dev/null
w d1 execute one-rir --remote --yes --command "DELETE FROM door WHERE name='login'" >/dev/null
echo "끝. 폰에서 1RIR 을 열고 로그인하세요."
