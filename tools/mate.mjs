// 친구용 판(dist-mate)에서 이름과 주소, DB 를 친구 것으로 바꾼다. 내 DB 이름이 하나라도 남으면 멈춘다
import { readFileSync as r, writeFileSync as w, copyFileSync } from "node:fs"; const D = "dist-mate/", MINE = "c43146da-3f85-446b-aa86-e896555d57c8", THEIRS = "7db22f50-4ac9-44a2-b566-af78016d81af";
const ed = (f, ...p) => { let s = r(D + f, "utf8"); for (const [a, b] of p) { if (!s.includes(a)) throw Error(f + ": " + a); s = s.replaceAll(a, b); } w(D + f, s); };
ed("index.html", ["github.io/1rir/og.jpg", "github.io/1rir/mate/og.jpg"]);
ed("guide.html", ['getItem("1rir")', 'getItem("1rirm")'], ["내 Cloudflare DB", "Cloudflare DB"], ["DB는 앱 주인의 계정에 있고 로그인한 기기만 읽고 쓸 수 있어요.", "DB는 이 앱을 만들어 준 사람의 Cloudflare 계정에 있어서, 그 사람은 기록을 볼 수 있습니다. 다른 사람은 볼 수 없어요."]);
// 로그인 이야기를 이 판에 맞게 바꾼다
{ let s = r(D + "guide.html", "utf8"); const row = (t, d) => `<div class="u"><dt>${t}</dt><dd>${d}</dd></div>`, cut = (t) => { const i = s.indexOf(`<dt>${t}</dt>`); if (i < 0) throw Error("설명서에 없음: " + t); const a = s.lastIndexOf('<div class="u"', i), b = s.indexOf("</div>", i) + 6; s = s.slice(0, a) + s.slice(b); };
  for (const t of ["로그인", "브라우저마다 한 번", "로그인 없이 쓰기", "DB", "기록이 안 보임", "여러 기기"]) cut(t);
  const a = s.indexOf('<section id="account"'), b = s.indexOf("</section>", a) + 10;
  s = s.slice(0, a) + `<section id="account" data-k="기기 폰 바꾸기 QR 옮기기 연결 동기화 로그인"><h2>다른 기기에서 쓰기</h2><p class="u">로그인은 없습니다. 처음 열 때 이 브라우저만의 비밀 열쇠가 저절로 생기고, 기록은 그 열쇠로 DB에 저장돼요.</p><dl>${row("먼저 할 일", "아이폰에서는 홈 화면에 추가한 다음 그 아이콘으로만 쓰세요. 사파리와 홈 화면 앱은 서로 다른 기기로 봅니다.")}${row("기기 연결", "기록이 있는 기기의 설정에서 다른 기기를 눌러 QR을 띄웁니다. 새 기기에서도 같은 버튼을 누르고 다른 기기 QR 찍기로 비추면 같은 기록을 씁니다.")}${row("링크 보관", "같은 화면의 링크 복사를 눌러 메모에 붙여 두세요. 앱을 지우거나 폰을 잃어버리면 이 링크로만 기록을 되찾을 수 있습니다. 비밀번호와 같으니 남에게 보내지 마세요.")}</dl></section>` + s.slice(b);
  s = s.replace(">로그인과 로그아웃</a>", ">다른 기기에서 쓰기</a>").replace('data-k="설치 로그인"', 'data-k="설치"').replace("화면, 휴식 시간, 알림, 계정이 들어 있어요.", "화면, 휴식 시간, 알림, 다른 기기 연결이 들어 있어요."); w(D + "guide.html", s); const left = s.match(/[^<>]*(로그아웃|사람 확인|아이디)[^<>]*/g); if (left) throw Error("남은 로그인 설명: " + left.join(" / ")); }
copyFileSync("worker/mate.js", D + "db/index.js");
ed("db/wrangler.toml", ["one-rir", "one-rir-mate"], [MINE, THEIRS]);
{ let s = r(D + "db/setup.sh", "utf8"); const a = s.indexOf('echo "2/3'), b = s.indexOf('echo "3/3'), c = s.indexOf("w deploy"); if (a < 0 || b < a || c < b) throw Error("setup.sh");
  s = s.slice(0, a) + `echo "2/2 올리는 중"\nw deploy >/dev/null\necho "끝. 친구에게 이 링크를 보내세요: https://zoohc.github.io/1rir/mate/"\n`; s = s.replace("1/3", "1/2").replaceAll("1rir/db/", "1rir/mate/db/").replaceAll("one-rir", "one-rir-mate").replace(' 와 사람 확인 위젯 "1RIR" 만', " 만").replace(/^pick\(\).*\n/m, ""); if (/turnstile|TURNSTILE/.test(s)) throw Error("사람 확인이 남음"); w(D + "db/setup.sh", s); }
if (r(D + "db/wrangler.toml", "utf8").includes(MINE)) throw Error("내 DB 가 남아 있음");
