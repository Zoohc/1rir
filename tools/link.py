# 로그인 시험. 로컬 저장 프로그램과 가짜 사람 확인 위젯을 쓴다. python tools/link.py URL 아이디 비밀번호
import sys
from playwright.sync_api import sync_playwright
U,I,P=sys.argv[1:4]; ok=lambda n,x:print("통과" if x else "실패",n); N="(JSON.parse(localStorage['1rir']||'{}').sessions||[]).length"
JS="window.T0='good';window.R=0;window.turnstile={render(e,o){window.R++;e.innerHTML='<div style=\"height:65px;background:#3a3a3e\"></div>';this.o=o;setTimeout(()=>window.T0==='err'?o['error-callback']('600010'):o.callback(window.T0),900);return 'w'},reset(){},remove(){}}"
with sync_playwright() as p:
    b=p.webkit.launch(); d=dict(p.devices["iPhone 14 Pro Max"])
    def dev(mock=True):
        c=b.new_context(**d,locale="ko-KR"); g=c.new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:300])); c.route("**/challenges.cloudflare.com/**",lambda r:r.fulfill(body=JS,content_type="text/javascript")); return c,g
    def enter(g,i,q): g.fill("[name=username]",i); g.fill("[name=password]",q); g.wait_for_selector(".link .cta:not([disabled])"); g.locator(".link .cta").tap()
    c,g=dev(); g.goto(U); g.wait_for_selector("[name=password]"); g.wait_for_selector(".human > div"); ok("확인 전에는 못 누름",g.locator(".link .cta").is_disabled()); g.wait_for_timeout(500); g.screenshot(path="/tmp/k0.png",scale="css")
    enter(g,I,"wrong"); g.wait_for_timeout(2500); ok("틀린 비밀번호 거부",g.evaluate(N)==0); g.evaluate("()=>{T0='bad'}"); enter(g,I,"wrong"); g.wait_for_timeout(2500); g.evaluate("()=>{T0='bad'}"); enter(g,I,P); g.wait_for_timeout(3000); ok("사람 확인 실패면 맞는 비밀번호도 거부",g.evaluate(N)==0)
    g.evaluate("()=>{T0='good'}"); enter(g,I,P); g.wait_for_timeout(2500); enter(g," "+I.upper(),P); g.wait_for_timeout(5000); ok("로그인하면 168일",g.evaluate(N)==168); k=g.evaluate("localStorage['1rir-key']")
    g.goto("about:blank"); g.goto(U); g.wait_for_timeout(3000); ok("다시 열면 그대로",g.locator("[name=password]").count()==0 and g.evaluate(N)==168)
    g.evaluate("()=>{const s=JSON.parse(localStorage['1rir']);s.sessions=s.sessions.slice(0,3);window.stop();localStorage['1rir']=JSON.stringify(s)}"); g.goto("about:blank"); g.goto(U); g.wait_for_timeout(5000); ok("기기에서 사라진 기록은 다시 받음",g.evaluate(N)==168)
    g.evaluate("()=>{localStorage['1rir-key']=localStorage['1rir-key'].slice(0,-3)+'aaa'}"); g.goto("about:blank"); g.goto(U); g.wait_for_timeout(3500); ok("열쇠가 끊기면 다시 로그인, 기록은 그대로",g.locator("[name=password]").count()==1 and g.evaluate(N)==168)
    n=g.evaluate("R"); [ (g.evaluate("dispatchEvent(new Event('online'));document.dispatchEvent(new Event('visibilitychange'))"),g.wait_for_timeout(700)) for _ in range(4)]; ok("뒤에서 다시 접속해도 인증을 새로 그리지 않음",g.evaluate("R")==n and n<=2)
    g.evaluate("()=>{T0='err'}"); g.get_by_text("새로 시작").tap(); g.wait_for_timeout(600); g.locator("[aria-label='설정']").tap(); g.wait_for_timeout(500); g.tap("[aria-label='DB 연결']"); g.wait_for_timeout(2500); m=g.evaluate("R"); g.wait_for_timeout(3000); ok("인증이 안 되면 멈추고 까닭을 보임",g.evaluate("R")==m and "600010" in g.locator(".note").last.text_content()); g.screenshot(path="/tmp/k1.png",scale="css")
    g.evaluate("()=>{T0='good'}"); g.get_by_text("사람 확인 다시").last.tap(); g.wait_for_timeout(1500); g.locator("[name=username]").last.fill(I); g.locator("[name=password]").last.fill(P); g.locator(".link .cta").last.tap(); g.wait_for_timeout(4000); ok("다시 눌러 로그인",g.evaluate("!!localStorage['1rir-key']"))
    g.screenshot(path="/tmp/k2.png",scale="css"); g.get_by_text("로그아웃",exact=True).tap(); g.wait_for_timeout(300); g.context.set_offline(True); g.get_by_text("한 번 더 누르면 로그아웃").tap(); g.wait_for_timeout(2500); ok("인터넷이 없으면 나가지 않음",g.evaluate("!!localStorage['1rir-key']") and g.evaluate(N)==168); g.context.set_offline(False); g.wait_for_timeout(500)
    g.get_by_text("로그아웃",exact=True).tap(); g.wait_for_timeout(300); g.get_by_text("한 번 더 누르면 로그아웃").tap(); g.wait_for_timeout(3000); ok("로그아웃하면 기기에서 지워짐",g.evaluate(N)==0 and not g.evaluate("localStorage['1rir-key']") and g.locator("[name=password]").count()==1); g.screenshot(path="/tmp/k3.png",scale="css"); g.goto("about:blank"); g.goto(U); g.wait_for_timeout(2500); ok("다시 열어도 비어 있음",g.evaluate(N)==0)
    enter(g,I,P); g.wait_for_timeout(5000); ok("다시 로그인하면 전부 돌아옴",g.evaluate(N)==168)
    c2,h=dev(); h.goto(U); enter(h,I,P); h.wait_for_timeout(5000); ok("기기마다 다른 열쇠",h.evaluate("localStorage['1rir-key']")!=k and h.evaluate(N)==168)
    c3,h=dev(); h.goto(U); h.wait_for_timeout(1500); h.get_by_text("새로 시작").tap(); h.wait_for_timeout(600); ok("새로 시작",h.locator("[name=password]").count()==0); b.close()
