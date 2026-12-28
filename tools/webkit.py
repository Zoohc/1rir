import sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1]
with sync_playwright() as p:
    b = p.webkit.launch(); d = dict(p.devices["iPhone 14 Pro Max"]); d["viewport"] = {"width":430,"height":932}; d["device_scale_factor"] = 1
    c = b.new_context(**d, locale="ko-KR", timezone_id="Asia/Seoul", ignore_https_errors=True); g = c.new_page()
    g.on("console", lambda m: print("LOG", m.type, m.text[:300]) if m.type in("error","warning") else None); g.on("pageerror", lambda e: print("ERR", str(e)[:500]))
    g.goto(URL); g.wait_for_selector(".boot", state="detached", timeout=90000); g.wait_for_timeout(3000); g.screenshot(path="/tmp/f_w1.png")
    print("overflow", g.evaluate("[document.documentElement.scrollWidth, innerWidth]"))
    g.tap(".go"); g.wait_for_timeout(600); g.tap("text=운동 시작"); g.wait_for_timeout(1500)
    g.tap(".set .tick >> nth=2"); g.wait_for_timeout(500); g.tap(".keys button:has-text('8')"); g.tap(".keys button:has-text('0')"); g.tap(".pad .cta"); g.wait_for_timeout(900); g.screenshot(path="/tmp/f_w2.png")
    print("본세트 제안", g.locator(".km .kg button").nth(1).inner_text())
    # 새로고침해도 이어지는지
    g.reload(); g.wait_for_selector(".boot", state="detached", timeout=90000); g.wait_for_timeout(1200); print("재접속:", g.inner_text(".go")); g.tap(".go"); g.wait_for_timeout(1500); print("완료 세트", g.locator(".set.done").count())
    g.tap("[aria-label='운동 끝내기']"); g.wait_for_timeout(500); g.tap("text=운동 완료"); g.wait_for_timeout(2500); g.tap(".go.low"); g.wait_for_selector(".shot img", timeout=90000); g.wait_for_timeout(500); g.screenshot(path="/tmp/f_w3.png")
    g.tap(".sharing [aria-label=닫기]"); g.tap("[aria-label=닫기]"); g.wait_for_timeout(400); g.tap(".dock [aria-label=기록]"); g.wait_for_timeout(1500); g.screenshot(path="/tmp/f_w4.png")
    b.close()
