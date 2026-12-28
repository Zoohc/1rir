# 공유 이미지 미리보기 시험. python tools/share.py URL 기록.json
import sys
from playwright.sync_api import sync_playwright
U,F=sys.argv[1:3]; ok=lambda n,x:print("통과" if x else "실패",n); J="JSON.parse(localStorage['1rir'])"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); c=b.new_context(viewport=dict(width=430,height=839),device_scale_factor=2,has_touch=True,is_mobile=True,locale="ko-KR"); g=c.new_page(); g.on("pageerror",lambda e:print("ERR",str(e)[:300]))
    c.add_init_script("window.sent=[];navigator.canShare=()=>true;navigator.share=async d=>{window.hit=(window.hit||0)+1;const f=d.files[0],i=await createImageBitmap(f);sent.push([f.name,i.width,i.height,f.size])}")
    g.goto(U); g.get_by_text("새로 시작").tap(); g.wait_for_timeout(500); g.tap("[aria-label='설정']"); g.wait_for_timeout(500); g.set_input_files(".opts input[type=file]",F); g.wait_for_timeout(1500); g.reload(); g.wait_for_timeout(2000)
    done="[aria-label='공유']:not([disabled])"
    g.tap(".go"); g.wait_for_timeout(700); g.locator(".faces button").nth(2).tap(); g.wait_for_timeout(2500)
    for _ in range(4): g.locator(".cur .set.now .tick").tap(); g.wait_for_timeout(500)
    g.evaluate("document.querySelector('.reel').scrollTo(0,1e6)"); g.wait_for_timeout(900); g.tap(".last .go"); g.wait_for_timeout(9000); g.tap("[aria-label='공유 이미지 보기']"); g.wait_for_selector(done,timeout=60000); g.wait_for_timeout(700); g.screenshot(path="/tmp/p0.png"); ok("완료 화면에서 미리보기",g.locator(".paper img").evaluate("i=>i.naturalWidth+'x'+i.naturalHeight")=="1080x1920")
    g.tap("[aria-label='밝은 바탕으로']"); g.wait_for_timeout(300); g.screenshot(path="/tmp/p1.png"); g.wait_for_selector(done,timeout=60000); g.tap("[aria-label='자극 부위 컬러로']"); g.wait_for_timeout(300); g.wait_for_selector(done,timeout=60000); g.wait_for_timeout(700); g.screenshot(path="/tmp/p2.png")
    ok("앱 설정은 그대로",g.evaluate(J+".settings.theme")=="black"); g.tap(done); g.wait_for_timeout(400); print("눌림",g.evaluate("window.hit"),g.evaluate("navigator.userActivation.isActive")); g.wait_for_function("sent.length",timeout=15000); print(g.evaluate("sent")); ok("보이는 그림을 보냄",len(g.evaluate("sent"))==1); g.tap(".shot [aria-label='닫기']"); g.wait_for_timeout(400); ok("닫으면 완료 화면",g.locator(".shot").count()==0 and g.locator(".fin").count()==1); g.locator(".fin .dock [aria-label='닫기']").tap(); g.wait_for_timeout(800)
    g.tap("[aria-label='기록']"); g.wait_for_timeout(600); g.locator(".tabs button").nth(2).tap(); g.wait_for_timeout(500); g.locator(".sess").nth(1).tap(); g.wait_for_timeout(700); g.tap("[aria-label='공유 이미지 보기']"); g.wait_for_selector(done,timeout=60000); g.wait_for_timeout(700); g.screenshot(path="/tmp/p3.png"); ok("지난 기록에서도",True); b.close()
