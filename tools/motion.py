import sys,json
from playwright.sync_api import sync_playwright
from PIL import Image
sh=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); c=b.new_context(viewport={"width":430,"height":932},has_touch=True,is_mobile=True,locale="ko-KR",timezone_id="Asia/Seoul",ignore_https_errors=True); g=c.new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:400]))
    def s(n): g.screenshot(path=f"/tmp/m_{n}.png"); sh.append(n)
    d=json.load(open(sys.argv[2])); g.goto(sys.argv[1]); g.wait_for_timeout(500); 
    th=sys.argv[3] if len(sys.argv)>3 else "black"
    g.evaluate("([d,t])=>{const o=JSON.parse(localStorage['1rir']||'null');localStorage['1rir']=JSON.stringify({...d,settings:{theme:t,unit:'kg',rest:{w:60,t:120,m:90},sound:true,remind:{hour:19,min:0},nick:''}})}",[d,th]); g.goto(sys.argv[1],wait_until="commit"); g.wait_for_selector(".splash",timeout=5000); g.wait_for_timeout(420); s("splash"); g.wait_for_timeout(1800); s("home")
    g.evaluate("document.querySelector('.rail').style.scrollSnapType='none';document.querySelector('.rail').scrollLeft+=170"); g.wait_for_timeout(120); s("swipe"); g.evaluate("document.querySelector('.rail').style.scrollSnapType='';document.querySelector('.rail').scrollLeft=0"); g.wait_for_timeout(700)
    g.tap(".go"); g.wait_for_timeout(700); g.locator(".faces button").nth(2).tap(); g.wait_for_timeout(300); s("wipe"); g.wait_for_timeout(2000); s("work"); T=lambda:g.locator(".cur .set.now .tick").tap()
    T(); g.wait_for_timeout(190); s("tick"); g.wait_for_timeout(900); g.locator(".cur .set.now .cell").first.tap(); g.wait_for_timeout(400); [g.tap(f".keys button:has-text('{k}')") for k in "90"]; g.tap(".pad .cta"); g.wait_for_timeout(500); T(); g.wait_for_timeout(1250); s("peak"); g.wait_for_timeout(1500)
    g.evaluate("()=>0"); 
    while g.locator(".cur .set.now").count(): T(); g.wait_for_timeout(250)
    g.evaluate("""()=>{const o=JSON.parse(localStorage['1rir']);o.active.rest={end:Date.now()+5200,len:90};localStorage['1rir']=JSON.stringify(o)}"""); g.reload(); g.wait_for_timeout(1300); g.tap(".go"); g.wait_for_timeout(1250); s("count"); g.wait_for_timeout(3500)
    for k in range(4):
        while g.locator(".cur .set.now").count():
            T(); g.wait_for_timeout(200)
            if g.locator(".pad").count(): [g.tap(f".keys button:has-text('{k}')") for k in "20"]; g.tap(".pad .cta"); g.wait_for_timeout(300)
        g.locator(".cur .faces button").nth(2).tap(); g.wait_for_timeout(1200)
    g.evaluate("document.querySelector('.reel').scrollTo({top:1e6,behavior:'instant'})"); g.wait_for_timeout(500); g.tap(".last .go"); g.wait_for_timeout(420); s("fwipe"); g.wait_for_timeout(1500); s("rings"); g.wait_for_timeout(9000); s("done"); g.wait_for_selector(".fin .go:not([disabled])",timeout=90000)
    with g.expect_download() as dl: g.tap(".fin .go")
    dl.value.save_as("/tmp/m_card.png"); g.tap(".dock [aria-label='닫기']"); g.wait_for_timeout(500); g.tap("[aria-label='기록']"); g.wait_for_timeout(1300); s("log"); g.locator(".picks button").nth(2).tap(); g.wait_for_timeout(1300); s("one"); g.locator(".tabs button").nth(2).tap(); g.wait_for_timeout(900); s("cal"); b.close()
n=len(sh); W,H=300,650; r=(n+6)//7; o=Image.new("RGB",((W+8)*7,(H+8)*r),(120,120,128))
for i,k in enumerate(sh): o.paste(Image.open(f"/tmp/m_{k}.png").convert("RGB").resize((W,H)),((W+8)*(i%7),(H+8)*(i//7)))
o.save("/tmp/motion.png"); print(sh)
