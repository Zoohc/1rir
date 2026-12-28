import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.webkit.launch(); d=dict(p.devices["iPhone 14 Pro Max"]); d["viewport"]={"width":430,"height":740}; d["device_scale_factor"]=1
    g=b.new_context(**d,locale="ko-KR",timezone_id="Asia/Seoul",ignore_https_errors=True).new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:300])); g.goto(sys.argv[1]); g.wait_for_selector(".rail"); g.wait_for_timeout(2500)
    for f in sys.argv[2:]:
        g.tap("[aria-label='기록']"); g.locator(".tabs button").nth(2).tap(); g.locator("[aria-label='글에서 불러오기']").first.tap(); g.wait_for_timeout(500); g.set_input_files(".paste input[type=file]",f); g.wait_for_timeout(2500); print("불러옴", g.evaluate("JSON.parse(localStorage['1rir']).sessions.length")); g.tap("[aria-label='뒤로']"); g.wait_for_timeout(500)
    g.tap(".go"); g.wait_for_timeout(700); g.locator(".faces button").nth(2).tap(); g.wait_for_timeout(2200); print("시작 무게", g.inner_text(".cur .set.now").replace("\n"," ")); g.screenshot(path="/tmp/f_i1.png"); print("넘침 없음", g.evaluate("document.documentElement.scrollWidth<=innerWidth")); b.close()
