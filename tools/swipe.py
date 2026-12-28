# 첫 화면 넘기기: 프레임 간격과 긴 작업, 실시간 3D 가 얹히는지, 초기화. python tools/swipe.py URL
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]; ok=lambda n,x:print("통과" if x else "실패",n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    c=b.new_context(viewport=dict(width=430,height=860),device_scale_factor=2,has_touch=True,is_mobile=True,locale="ko-KR"); g=c.new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:300])); g.on("console",lambda m:print("JS",m.text[:200]) if m.type=="error" else None)
    g.goto(U); g.wait_for_timeout(1500); g.get_by_text("로그인 없이 쓰기").tap(); g.wait_for_timeout(500); g.screenshot(path="/tmp/s0.png")
    try: g.wait_for_function("()=>document.querySelector('.live')?.style.opacity==='1'",timeout=30000); ok("실시간 3D",True)
    except Exception: ok("실시간 3D",False)
    g.wait_for_timeout(600); g.screenshot(path="/tmp/s1.png")
    q=c.new_cdp_session(g)
    g.evaluate("()=>{window.F=[];window.LT=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>LT.push(e.duration))).observe({entryTypes:['longtask']});let p=performance.now();const f=n=>{F.push(n-p);p=n;requestAnimationFrame(f)};requestAnimationFrame(f)}")
    for d in(-1,-1,-1,1,1):
        x=330 if d<0 else 100; q.send("Input.dispatchTouchEvent",dict(type="touchStart",touchPoints=[dict(x=x,y=400)]))
        for i in range(1,13): q.send("Input.dispatchTouchEvent",dict(type="touchMove",touchPoints=[dict(x=x+d*i*19,y=400)])); g.wait_for_timeout(14)
        if d==-1 and x==330: g.screenshot(path="/tmp/s2.png")
        q.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[])); g.wait_for_timeout(1100)
    r=g.evaluate("()=>{const s=F.slice().sort((a,b)=>a-b);return{n:s.length,p50:s[s.length>>1],p95:s[Math.floor(s.length*.95)],max:s.at(-1),long:LT}}"); print({k:(round(v,1) if isinstance(v,float) else v) for k,v in r.items()}); ok("둘째 날로 멈춤",g.evaluate("document.querySelector('.day[aria-current=true] b').textContent")=="하체 A")
    g.wait_for_timeout(1500); g.screenshot(path="/tmp/s3.png"); ok("멈춘 날에서 다시 움직임",g.evaluate("!!document.querySelector('.day[aria-current=true] .live')"))
    J="JSON.parse(localStorage['1rir']||'null')?.routine"
    g.tap("[aria-label='루틴 수정']"); g.wait_for_timeout(500); [g.locator(".cut").first.tap() for _ in range(3)]; g.wait_for_timeout(300); ok("세 개 뺌",g.locator(".item").count()==2)
    g.tap("[aria-label='초기화']"); g.wait_for_timeout(500); g.screenshot(path="/tmp/s4.png"); g.locator(".undo .cta").first.tap(); g.wait_for_timeout(500); ok("이 날 초기화",g.locator(".item").count()==5)
    ok("루틴 지우기 없음",g.locator("[aria-label='루틴 지우기']").count()==0); g.evaluate("()=>{const s=JSON.parse(localStorage['1rir']);s.routine=s.routine.filter(d=>d.id!=='la');s.routine[0].items.pop();localStorage['1rir']=JSON.stringify(s)}"); g.reload(); g.wait_for_timeout(2000); g.get_by_text("로그인 없이 쓰기").tap(); g.wait_for_timeout(500); ok("지워진 기본 루틴이 되살아남",g.locator(".day").count()==5 and g.locator(".day b").nth(1).text_content()=="하체 A")
    g.tap("[aria-label='루틴 수정']"); g.wait_for_timeout(400); g.tap("[aria-label='초기화']"); g.wait_for_timeout(500); g.locator(".undo .cta").nth(1).tap(); g.wait_for_timeout(900); ok("전체 초기화",g.locator(".day").count()==5); g.screenshot(path="/tmp/s5.png")
    b.close()
