# 친구 판 시험: 계정 만들기, 내 판과 섞이지 않는지. python tools/mate.py http://localhost:5199/ 기록.json
import sys,json
from playwright.sync_api import sync_playwright
U,F=sys.argv[1:3]; j=json.load(open(F)); ok=lambda n,x:print("통과" if x else "실패",n)
JS="window.turnstile={render(e,o){setTimeout(()=>o.callback('good'),400);return 'w'},reset(){},remove(){}}"
with sync_playwright() as p:
    b=p.webkit.launch(); d=dict(p.devices["iPhone 14 Pro Max"])
    def dev():
        c=b.new_context(**d,locale="ko-KR",service_workers="block"); g=c.new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:300])); c.route("**/challenges.cloudflare.com/**",lambda r:r.fulfill(body=JS,content_type="text/javascript")); return g
    def fill(g,i,*q): g.fill("[name=username]",i); g.fill("[name=password]",q[0]); (len(q)>1 and g.fill("[name=again]",q[1])); g.wait_for_selector(".link .cta:not([disabled])"); g.locator(".link .cta").tap(); g.wait_for_timeout(2500)
    L=lambda g,k:g.evaluate(f"(JSON.parse(localStorage['{k}']||'{{}}').sessions||[]).length")
    g=dev(); g.goto(U+"1rir/guide.html"); g.evaluate("j=>{localStorage['1rir']=JSON.stringify({v:1,sets:2,sessions:j.sessions,custom:[]});localStorage['1rir-key']='mine'}",j); g.goto(U+"1rir/mate/"); g.wait_for_timeout(2500); g.screenshot(path="/tmp/m0.png",scale="css")
    ok("내 기록이 든 브라우저에서 열어도 비어 있음",L(g,"1rirm")==0); ok("계정 만들기 창",g.get_by_text("계정 만들기").count()==1)
    fill(g,"buddy","abcd1234","abcd9999"); ok("두 비밀번호가 다르면 막음",not g.evaluate("localStorage['1rirm-key']")); fill(g,"buddy","abcd1234","abcd1234"); ok("계정 만들고 로그인",bool(g.evaluate("localStorage['1rirm-key']")))
    ok("내 것은 그대로",L(g,"1rir")==168 and g.evaluate("localStorage['1rir-key']")=="mine")
    g.goto("about:blank"); g.goto(U+"1rir/guide.html"); g.evaluate("""s=>{const j=JSON.parse(localStorage['1rirm']||'{"v":1,"sets":2}');j.sessions=[{...s,id:'pal1',name:'친구 운동',ref:undefined}];localStorage['1rirm']=JSON.stringify(j)}""",j["sessions"][-1]); g.goto(U+"1rir/mate/"); g.wait_for_timeout(4000); n=L(g,"1rirm")
    h=dev(); h.goto(U+"1rir/mate/"); h.wait_for_timeout(2000); ok("두 번째부터는 로그인",h.get_by_text("계정 만들기").count()==0); fill(h,"stranger","abcd1234"); ok("다른 사람은 못 만듦",not h.evaluate("localStorage['1rirm-key']")); fill(h,"buddy","abcd1234"); h.wait_for_timeout(2500); ok(f"다른 기기에서 친구 기록 {n}개",n>=1 and L(h,"1rirm")==n)
    g.goto(U+"1rir/"); g.wait_for_timeout(2500); print("캐시",g.evaluate("caches.keys()")); ok("내 판은 여전히 168일",L(g,"1rir")==168); b.close()
