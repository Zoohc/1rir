# 끝낸 뒤 기록에서 다시 공유: 완료 화면의 공유 그림과 같은지, 다른 그림이 위에 떠 있지 않은지
import sys,time
src=open("tools/talk.py").read().split("with sync_playwright")[0]; exec(src)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS); c=b.new_context(viewport={"width":430,"height":932},device_scale_factor=2,has_touch=True,is_mobile=True,locale="ko-KR",timezone_id="Asia/Seoul",service_workers="block"); g=c.new_page(); errs=[]
    g.on("pageerror",lambda e:errs.append(str(e)[:300])); g.goto(URL); g.wait_for_timeout(1500)
    g.evaluate("([s])=>{const q=JSON.parse(localStorage['1rir']||'{}');localStorage['1rir']=JSON.stringify({...q,sessions:s})}",[[S("o1",7,xs(0)),S("o2",14,xs(0)),S("n",0,xs(1))]])
    g.reload(); g.wait_for_timeout(2500); [(g.tap('.scrim.in',position={'x':200,'y':25}),g.wait_for_timeout(700)) for _ in range(1) if g.locator('.scrim.in').count()]; g.tap("[aria-label='기록']"); g.wait_for_timeout(1500); g.screenshot(path="/tmp/a0.png"); g.locator(".tabs button").last.tap(); g.wait_for_timeout(900); g.locator(".grid7 .on").last.tap(); g.wait_for_timeout(2500); g.screenshot(path="/tmp/a1.png")
    g.locator("[aria-label='공유 이미지 보기']").last.tap(); g.wait_for_timeout(2500); g.screenshot(path="/tmp/a2.png")
    if g.locator(".talk").count(): g.tap(".talk [aria-label='공유 이미지 보기']")
    g.wait_for_timeout(800); g.screenshot(path="/tmp/a3.png"); g.wait_for_timeout(5000); g.screenshot(path="/tmp/a4.png"); g.tap("[aria-label='밝은 바탕으로']"); t=time.time(); g.wait_for_timeout(900); g.wait_for_selector(".paper:not(.busy) img",timeout=120000); print("밝은 바탕",round(time.time()-t,1),"초"); g.wait_for_timeout(600); g.screenshot(path="/tmp/a5.png")
    print(g.evaluate("[...document.querySelectorAll('canvas')].map(c=>{const r=c.getBoundingClientRect();let z=[],e=c;while(e&&e!==document.body){z.push((e.className&&e.className.baseVal===undefined?e.className:'')+':'+getComputedStyle(e).zIndex);e=e.parentElement}return [r.x|0,r.y|0,r.width|0,r.height|0,getComputedStyle(c).opacity,z.join(' < ')].join(',')}).join('\\n')")); print("오류",errs); b.close()
