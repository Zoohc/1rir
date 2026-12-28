import sys, json, time
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5199/"
seed = sys.argv[2] if len(sys.argv) > 2 else ""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    c = b.new_context(viewport={"width":430,"height":932}, device_scale_factor=1, has_touch=True, is_mobile=True, locale="ko-KR", timezone_id="Asia/Seoul", permissions=["clipboard-read","clipboard-write"])
    g = c.new_page(); g.on("console", lambda m: print("LOG", m.text[:400]) if m.type=="error" else None); g.on("pageerror", lambda e: print("ERR", str(e)[:600]))
    # 아이폰 14 Pro Max 홈 화면 앱의 안전 영역 흉내
    g.add_init_script("addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=':root{--t:59px!important;--b:34px!important}';document.head.append(s)})")
    if seed: g.add_init_script(open(seed).read())
    g.goto(URL); g.wait_for_selector(".boot", state="detached", timeout=60000); g.wait_for_timeout(2500)

    def shot(k): g.screenshot(path=f"/tmp/f_{k}.png")
    exec(open(sys.argv[3] if len(sys.argv)>3 else "tools/flow1.py").read())
    b.close()
