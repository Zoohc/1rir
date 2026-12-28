# 화면 캡처: python tools/flow.py URL [씨앗.js] [테마]
import sys
from playwright.sync_api import sync_playwright
from PIL import Image
URL=sys.argv[1]; seed=open(sys.argv[2]).read() if len(sys.argv)>2 and sys.argv[2]!="-" else ""; th=sys.argv[3] if len(sys.argv)>3 else "black"; H=int(sys.argv[4]) if len(sys.argv)>4 else 932
shots=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); c=b.new_context(viewport={"width":430,"height":H},has_touch=True,is_mobile=True,locale="ko-KR",timezone_id="Asia/Seoul",permissions=["clipboard-read","clipboard-write"]); g=c.new_page()
    g.on("console",lambda m:print("LOG",m.text[:300]) if m.type=="error" else None); g.on("pageerror",lambda e:print("ERR",str(e)[:400]))
    g.goto(URL); 
    if seed: g.evaluate(seed)
    if th=="white": g.evaluate("()=>{const s=JSON.parse(localStorage['1rir']||'null');if(s){s.settings.theme='white';localStorage['1rir']=JSON.stringify(s)}}")
    g.reload(); g.wait_for_selector(".rail"); g.wait_for_timeout(1200)
    def shot(n): g.screenshot(path=f"/tmp/s_{n}.png"); shots.append(n)
    shot("home"); g.locator(".dots button").last.tap(); g.wait_for_timeout(900); shot("free"); g.locator(".dots button").nth(1).tap(); g.wait_for_timeout(1200); print("민 뒤", g.inner_text(".day.on b"))
    g.tap(".dock [aria-label='루틴 수정']"); g.wait_for_timeout(700); shot("edit"); g.locator(".item .line").nth(2).tap(); g.wait_for_timeout(900); shot("view"); g.tap("[aria-label='대체 운동']"); g.wait_for_timeout(600); g.locator(".alts button").nth(2).tap(); g.wait_for_timeout(900); shot("alt"); g.tap(".viewer [aria-label='닫기']"); g.wait_for_timeout(200); g.tap(".edit [aria-label='뒤로']"); g.wait_for_timeout(600)
    g.tap(".go"); g.wait_for_timeout(700); shot("ready"); g.locator(".faces button").nth(2).tap(); g.wait_for_timeout(500); shot("wipe"); g.wait_for_timeout(1600); shot("work")
    n=g.evaluate("JSON.parse(localStorage['1rir']).active.ex.map(x=>x.sets.map(s=>s.kg??s.hint.kg))"); print(n)
    def tick():
        g.locator(".cur .set.now .tick").tap(); g.wait_for_timeout(350)
        if g.locator(".pad").count(): shot("pad") if "pad" not in shots else None; [g.tap(f".keys button:has-text('{k}')") for k in "60"]; g.tap(".pad .cta"); g.wait_for_timeout(400)
    for i in range(2): tick()
    g.wait_for_timeout(500); shot("rest"); g.locator(".cur .set.now .cell").nth(1).tap(); g.wait_for_timeout(500); shot("reps"); g.tap(".scrim",position={"x":200,"y":40}); g.wait_for_timeout(500)
    while g.locator(".cur .set.now").count(): tick()
    g.wait_for_timeout(500); shot("feel"); g.locator(".cur .faces button").nth(2).tap(); g.wait_for_timeout(1300); shot("next")
    k=0
    while g.locator(".cur .set.now").count() and k<40:
        while g.locator(".cur .set.now").count(): tick(); k+=1
        g.locator(".cur .faces button").nth(2 if k%3 else 3).tap(); g.wait_for_timeout(1200)
        if k>9: break
    g.evaluate("document.querySelector('.reel').scrollTo({top:1e6,behavior:'instant'})"); g.wait_for_timeout(700); shot("last"); g.tap(".last .go"); g.wait_for_timeout(3400); shot("done")
    with g.expect_download() as d: g.tap(".fin .go")
    d.value.save_as("/tmp/s_card.png"); g.tap(".dock [aria-label='닫기']"); g.wait_for_timeout(600); g.tap("[aria-label='기록']"); g.wait_for_timeout(1000); shot("chart"); g.locator(".picks button").nth(1).tap(); g.wait_for_timeout(700); shot("one"); g.locator(".tabs button").nth(1).tap(); g.wait_for_timeout(600); shot("body"); g.locator(".tabs button").nth(2).tap(); g.wait_for_timeout(500); shot("list"); g.locator(".grid7 .on").nth(-2).tap(); g.wait_for_timeout(600); shot("rec"); g.tap("[aria-label='기록 수정']"); g.wait_for_timeout(400); shot("recedit"); g.locator(".rs.t button").nth(1).tap(); g.wait_for_timeout(500); shot("recpad"); g.tap(".keys button:has-text('9')"); g.tap(".pad .cta"); g.wait_for_timeout(500); g.tap(".rec [aria-label='기록 삭제']"); g.wait_for_timeout(500); shot("bin"); n0=g.evaluate("JSON.parse(localStorage['1rir']).sessions.length"); g.tap(".sheet .cta"); g.wait_for_timeout(600); print("삭제", n0, g.evaluate("JSON.parse(localStorage['1rir']).sessions.length"), g.locator(".rec").count()); g.tap("[aria-label='뒤로']"); g.wait_for_timeout(500)
    g.tap("[aria-label='설정']"); g.wait_for_timeout(600); shot("set"); g.tap(".scrim",position={"x":200,"y":20}); g.wait_for_timeout(500); g.locator(".dots button").last.tap(); g.wait_for_timeout(800); g.tap(".go"); g.wait_for_timeout(900); shot("lib"); g.locator(".grid button").nth(3).tap(); g.wait_for_timeout(500); g.tap(".viewer .go"); g.wait_for_timeout(900); shot("freework"); b.close()
W,h=300,int(300*H/430); n=len(shots); r=(n+6)//7; s=Image.new("RGB",(W*7+60,(h+10)*r),(255,60,60) if 0 else (120,120,128))
for i,k in enumerate(shots): s.paste(Image.open(f"/tmp/s_{k}.png").convert("RGB").resize((W,h)),((W+10)*(i%7),(h+10)*(i//7)))
s.save("/tmp/flow.png"); print(shots)
