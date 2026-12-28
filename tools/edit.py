# 아이폰 엔진: 기록 보기·수정·삭제, 옛 기본 세트 갱신. python tools/edit.py URL 씨앗.js
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.webkit.launch(); d=dict(p.devices["iPhone 14 Pro Max"]); d["viewport"]={"width":430,"height":740}; d["device_scale_factor"]=1
    g=b.new_context(**d,locale="ko-KR",timezone_id="Asia/Seoul",ignore_https_errors=True).new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:400]))
    db=lambda x:g.evaluate("JSON.parse(localStorage['1rir'])."+x); g.goto(sys.argv[1]); g.evaluate(open(sys.argv[2]).read())
    g.evaluate("()=>{const s=JSON.parse(localStorage['1rir']);delete s.sets;for(const d of s.routine)for(const i of d.items){if(i.ex=='machine_press')i.w=d.id=='ua'?2:3;if(i.ex=='rdl')i.m=2}localStorage['1rir']=JSON.stringify(s)}"); g.reload(); g.wait_for_selector(".rail")
    g.tap("[aria-label='기록']"); g.locator(".tabs button").nth(2).tap(); g.wait_for_timeout(400); g.locator(".grid7 .on").last.tap(); g.wait_for_timeout(700)
    last="sessions.reduce((a,b)=>a.start>b.start?a:b)"; ex=db(last+".ex.length"); sets=db(last+".ex[0].sets.length"); print("읽기", g.inner_text(".head h1"), g.locator(".rex").count()==ex)
    g.screenshot(path="/tmp/f_e1.png"); g.tap("[aria-label='기록 수정']"); g.wait_for_timeout(300)
    g.locator(".rs button[aria-label=중량]").first.tap(); g.wait_for_timeout(400); g.tap(".keys button:has-text('7')"); g.tap(".keys button:has-text('7')"); g.tap(".pad .cta"); g.wait_for_timeout(500); print("무게 수정", db(last+".ex[0].sets[0].kg")==77)
    g.locator("[aria-label='세트 추가']").first.tap(); g.locator(".rex .more button").nth(2).tap(); g.wait_for_timeout(200); print("세트 추가", db(last+".ex[0].sets.length")==sets+1); g.locator("[aria-label='세트 삭제']").first.tap(); g.wait_for_timeout(200); print("세트 삭제", db(last+".ex[0].sets.length")==sets)
    g.tap("[aria-label='운동 추가']"); g.wait_for_timeout(700); g.locator(".grid button").nth(2).tap(); g.wait_for_timeout(600); g.tap(".viewer .go"); g.wait_for_timeout(500); print("종목 추가", db(last+".ex.length")==ex+1)
    print("가로 넘침 없음", g.evaluate("document.querySelector('.rec .body').scrollWidth<=innerWidth")); g.screenshot(path="/tmp/f_e2.png")
    n=db("sessions.length"); g.tap("[aria-label='기록 삭제']"); g.wait_for_timeout(500); g.tap(".sheet .cta"); g.wait_for_timeout(600); print("기록 삭제", db("sessions.length")==n-1)
    print("루틴 갱신(손댄 3은 유지)", db("routine.flatMap(d=>d.items).filter(i=>['machine_press','rdl'].includes(i.ex)).map(i=>i.ex+' '+i.w+'/'+i.t+'/'+i.m)")); b.close()
