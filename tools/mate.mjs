// 친구용 판(dist-mate)에서 이름과 주소, DB 를 친구 것으로 바꾼다. 내 DB 이름이 하나라도 남으면 멈춘다
import { readFileSync as r, writeFileSync as w, rmSync } from "node:fs"; const D = "dist-mate/", MINE = "c43146da-3f85-446b-aa86-e896555d57c8", THEIRS = "7db22f50-4ac9-44a2-b566-af78016d81af";
const ed = (f, ...p) => { let s = r(D + f, "utf8"); for (const [a, b] of p) { if (!s.includes(a)) throw Error(f + ": " + a); s = s.replaceAll(a, b); } w(D + f, s); };
ed("index.html", ["github.io/1rir/og.jpg", "github.io/1rir/mate/og.jpg"]);
ed("guide.html", ['getItem("1rir")', 'getItem("1rirm")'], ["처음 열면 로그인 창이 나옵니다. 아이디와 비밀번호를 넣고 사람 확인을 마치면 기록이 모두 내려와요.", "맨 처음에는 계정 만들기 창이 나옵니다. 쓸 아이디와 비밀번호를 직접 정하고 사람 확인을 마치세요. 그 뒤로는 그 아이디로 로그인하면 기록이 모두 내려와요."], ["내 Cloudflare DB", "Cloudflare DB"], ["DB는 앱 주인의 계정에 있고 로그인한 기기만 읽고 쓸 수 있어요.", "DB는 이 앱을 만들어 준 사람의 Cloudflare 계정에 있어서, 그 사람은 기록을 볼 수 있습니다. 그 밖에는 로그인한 기기만 읽고 쓸 수 있어요."]);
ed("db/wrangler.toml", ["one-rir", "one-rir-mate"], [MINE, THEIRS]);
ed("db/setup.sh", ["1rir/db/", "1rir/mate/db/"], ["one-rir", "one-rir-mate"], ['--var "SITE:$SITE"', '--var "SITE:$SITE" --var CLAIM:1'], ["폰에서 1RIR 을 열고 로그인하세요.", "이제 친구에게 https://zoohc.github.io/1rir/mate/ 를 보내세요."]);
if (r(D + "db/wrangler.toml", "utf8").includes(MINE)) throw Error("내 DB 가 남아 있음");
