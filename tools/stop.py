# 운동 정지 시험. python tools/stop.py URL
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]; ok=lambda n,x:print("통과" if x else "실패",n)
with sync_playwright() as p:
    b=p.webkit.launch(); c=b.new_context(**p.devices["iPhone 14 Pro Max"],locale="ko-KR"); g=c.new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:300])); J=lambda k:g.evaluate(f"JSON.parse(localStorage['1rir']).{k}")
    g.goto(U); g.get_by_text("로그인 없이 쓰기").tap(); g.wait_for_timeout(500)
    def begin(n):
        g.tap(".go"); g.wait_for_timeout(700); g.locator(".faces button").nth(2).tap(); g.wait_for_timeout(2200)
        for _ in range(n):
            g.locator(".cur .set.now .tick").tap(); g.wait_for_timeout(500)
            if g.locator(".pad").count(): [g.locator(".pad button",has_text=k).first.tap() for k in "40"]; g.locator(".pad .cta, .pad .go, .pad [aria-label='확인']").first.tap(); g.wait_for_timeout(600)
        g.tap("[aria-label='운동 정지']"); g.wait_for_timeout(600)
    begin(0); g.screenshot(path="/tmp/t0.png",scale="css"); ok("한 게 없으면 그만하기만",g.get_by_text("여기까지 저장").count()==0); g.get_by_text("운동 그만하기").tap(); g.wait_for_timeout(700); ok("첫 화면으로",J("active")==None and g.locator(".rail").count()==1)
    begin(2); g.screenshot(path="/tmp/t1.png",scale="css"); g.mouse.click(200,60); g.wait_for_timeout(600); ok("바깥을 누르면 계속",J("active")!=None and g.locator(".reel").count()==1); g.tap("[aria-label='운동 정지']"); g.wait_for_timeout(500); g.get_by_text("여기까지 저장").tap(); g.wait_for_timeout(3000); ok("여기까지 저장",J("sessions.length")==1 and J("sessions[0].ex[0].sets.length")>=1 and g.locator(".fin").count()==1); g.locator(".fin .dock [aria-label='닫기']").tap(); g.wait_for_timeout(700)
    begin(1); g.get_by_text("저장 안 하고 끝내기").tap(); g.wait_for_timeout(300); ok("한 번으로는 안 지움",J("active")!=None); g.get_by_text("한 번 더 누르면 지워져요").tap(); g.wait_for_timeout(700); ok("저장 안 하고 끝내기",J("active")==None and J("sessions.length")==1); b.close()
