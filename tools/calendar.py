# 링크 하나로 기록이 들어가고, 모든 날이 달력에 있는지: python tools/calendar.py URL 꾸러미.txt
import sys
from playwright.sync_api import sync_playwright
t=open(sys.argv[2]).read().strip()
with sync_playwright() as p:
    for mode in ("링크","붙여넣기"):
        b=p.webkit.launch(); d=dict(p.devices["iPhone 14 Pro Max"]); d["viewport"]={"width":430,"height":740}; d["device_scale_factor"]=1
        g=b.new_context(**d,locale="ko-KR",timezone_id="Asia/Seoul",ignore_https_errors=True).new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:300]))
        if mode=="링크": g.goto(sys.argv[1]+"#r="+t); g.wait_for_timeout(3500)
        else:
            g.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{readText:async()=>window.__t}})"); g.goto(sys.argv[1]); g.evaluate("t=>{window.__t=t}",t); g.wait_for_timeout(2200); g.screenshot(path="/tmp/f_c0.png"); g.tap("[aria-label='기록 불러오기']"); g.wait_for_timeout(1500)
        want=set(g.evaluate("JSON.parse(localStorage['1rir']).sessions.map(s=>{const d=new Date(s.start);return d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate()})")); g.screenshot(path="/tmp/f_c1.png"); got=set(); n=0
        for _ in range(40):
            m=g.inner_text(".cal header b"); got|={f"{m}.{x}" for x in g.locator(".grid7 .on").all_inner_texts()}; n+=g.locator(".sess").count(); g.tap("[aria-label='지난달']"); g.wait_for_timeout(60)
        print(mode,"기록",g.evaluate("JSON.parse(localStorage['1rir']).sessions.length"),"날짜",len(want),"달력에 표시",len(got),"일치",want==got,"목록 줄",n); g.reload(); g.wait_for_timeout(1500); print("다시 열어도",g.evaluate("JSON.parse(localStorage['1rir']).sessions.length")); b.close()
