# 친구 판 시험: 로그인 없이 바로, 내 판과도 남과도 섞이지 않는지. python tools/mate.py http://localhost:5199/ 기록.json
import sys,json
from playwright.sync_api import sync_playwright
U,F=sys.argv[1:3]; j=json.load(open(F)); ok=lambda n,x:print("통과" if x else "실패",n)
with sync_playwright() as p:
    b=p.webkit.launch(); d=dict(p.devices["iPhone 14 Pro Max"])
    def dev(): c=b.new_context(**d,locale="ko-KR",service_workers="block"); g=c.new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:300])); return g
    L=lambda g,k:g.evaluate(f"(JSON.parse(localStorage['{k}']||'{{}}').sessions||[]).length")
    def put(g,i): g.goto("about:blank"); g.goto(U+"1rir/guide.html"); g.evaluate("""([s,i])=>{const j=JSON.parse(localStorage['1rirm']||'{"v":1,"sets":2}');j.sessions=[{...s,id:i,name:i}];localStorage['1rirm']=JSON.stringify(j)}""",[j["sessions"][-1],i]); g.goto(U+"1rir/mate/"); g.wait_for_timeout(3500)
    g=dev(); g.goto(U+"1rir/guide.html"); g.evaluate("j=>{localStorage['1rir']=JSON.stringify({v:1,sets:2,sessions:j.sessions,custom:[]});localStorage['1rir-key']='mine'}",j); g.goto(U+"1rir/mate/"); g.wait_for_timeout(3000); g.screenshot(path="/tmp/m0.png",scale="css")
    ok("로그인 창도 버튼도 없이 바로 시작",g.locator("[name=password],.enter,.scrim").count()==0); ok("비어 있음",L(g,"1rirm")==0); ok("저장 상태",g.locator("[aria-label='DB에 저장됨']").count()==1)
    put(g,"pal"); g.tap("[aria-label='설정']"); g.wait_for_timeout(600); g.screenshot(path="/tmp/m1.png",scale="css"); ok("로그아웃 없음",g.get_by_text("로그아웃").count()==0); g.tap("[aria-label='다른 기기 연결']"); g.wait_for_selector(".qr path",state="attached"); g.wait_for_timeout(500); g.screenshot(path="/tmp/m2.png",scale="css"); k=g.evaluate("localStorage['1rirm-key']")
    h=dev(); h.goto(U+"1rir/mate/"); h.wait_for_timeout(2500); ok("다른 사람이 열면 안 보임",L(h,"1rirm")==0); put(h,"other")
    n=dev(); n.goto(U+"1rir/mate/#k="+k); n.wait_for_timeout(4000); ok("연결 링크를 쓴 기기만 같은 기록",n.evaluate("JSON.parse(localStorage['1rirm']).sessions.map(s=>s.id).join()")=="pal"); h.reload(); h.wait_for_timeout(3000); ok("서로 섞이지 않음",h.evaluate("JSON.parse(localStorage['1rirm']).sessions.map(s=>s.id).join()")=="other")
    ok("내 것은 그대로",L(g,"1rir")==168 and g.evaluate("localStorage['1rir-key']")=="mine"); b.close()
