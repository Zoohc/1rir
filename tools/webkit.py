# 아이폰과 같은 엔진으로 핵심 흐름 확인
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.webkit.launch(); d=dict(p.devices["iPhone 14 Pro Max"]); d["viewport"]={"width":430,"height":int(sys.argv[2]) if len(sys.argv)>2 else 932}; d["device_scale_factor"]=1
    c=b.new_context(**d,locale="ko-KR",timezone_id="Asia/Seoul",ignore_https_errors=True); g=c.new_page()
    g.on("console",lambda m:print("LOG",m.text[:300]) if m.type=="error" else None); g.on("pageerror",lambda e:print("ERR",str(e)[:500]))
    g.goto(sys.argv[1]); g.wait_for_selector(".rail"); g.wait_for_timeout(1500); name=lambda:g.inner_text(".day.on b"); print("오늘",name())
    g.evaluate("document.querySelector('.rail').scrollBy({left:360,behavior:'smooth'})"); g.wait_for_timeout(1300); print("밀어서 교체",name()); g.screenshot(path="/tmp/f_w1.png")
    g.tap(".go"); g.wait_for_timeout(600); g.tap(".faces button >> nth=2"); g.wait_for_timeout(1900); print("시작한 날",g.evaluate("JSON.parse(localStorage['1rir']).active.name"))
    print("가로 넘침 없음",g.evaluate("document.documentElement.scrollWidth<=innerWidth && document.querySelector('.reel').scrollWidth<=innerWidth"))
    now=lambda:g.locator(".cur .set.now .tick"); now().tap(); g.wait_for_timeout(500); g.tap(".keys button:has-text('4')"); g.tap(".keys button:has-text('0')"); g.tap(".pad .cta"); g.wait_for_timeout(700); print("체크",g.locator(".set.done").count())
    g.tap("[aria-label=일시정지]"); g.wait_for_timeout(300); a=g.inner_text(".pod output"); g.wait_for_timeout(2200); print("일시정지",a==g.inner_text(".pod output"))
    g.reload(); g.wait_for_selector(".rail"); g.wait_for_timeout(800); g.tap(".go"); g.wait_for_timeout(700); print("새로고침 뒤 유지",g.locator(".set.done").count(),"멈춤",g.locator(".halt").count()); now().tap(); g.wait_for_timeout(500)
    if g.locator(".pad").count(): g.tap(".keys button:has-text('5')"); g.tap(".keys button:has-text('0')"); g.tap(".pad .cta"); g.wait_for_timeout(500)
    print("체크로 재개",g.locator(".halt").count()==0); g.screenshot(path="/tmp/f_w2.png")
    while g.locator(".cur .set.now").count():
        now().tap(); g.wait_for_timeout(400)
        if g.locator(".pad").count(): g.tap(".keys button:has-text('6')"); g.tap(".keys button:has-text('0')"); g.tap(".pad .cta"); g.wait_for_timeout(400)
    y=g.evaluate("document.querySelector('.reel').scrollTop"); g.locator(".cur .faces button").nth(2).tap(); g.wait_for_timeout(1500); print("다음 종목으로",g.evaluate("document.querySelector('.reel').scrollTop")>y)
    g.locator(".cur .show").tap(); g.wait_for_timeout(1200); g.tap("[aria-label='대체 운동']"); g.wait_for_timeout(500); g.locator(".alts button").nth(1).tap(); g.wait_for_timeout(300); n=g.inner_text(".scene h1"); g.tap(".viewer .go"); g.wait_for_timeout(500); print("대체",n==g.inner_text(".cur .show>b").strip())
    g.evaluate("document.querySelector('.reel').scrollTo(0,1e6)"); g.wait_for_timeout(900); g.tap(".last .go"); g.wait_for_timeout(3500); g.screenshot(path="/tmp/f_w3.png"); print("고리",g.inner_text(".legend").replace("\n"," ")); g.tap(".dock [aria-label='닫기']"); g.wait_for_timeout(600); print("다음 차례",name())
    g.locator(".dots button").last.tap(); g.wait_for_timeout(1000); g.tap(".go"); g.wait_for_timeout(900); g.locator(".grid button").nth(2).tap(); g.wait_for_timeout(700); g.tap(".viewer .go"); g.wait_for_timeout(900); print("자유운동",g.evaluate("JSON.parse(localStorage['1rir']).active.ex.map(x=>x.ex)")); b.close()
