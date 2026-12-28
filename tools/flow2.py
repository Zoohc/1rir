shot("home2"); g.click(".coachpill"); g.wait_for_timeout(700); shot("coach"); g.keyboard.press("Escape"); g.wait_for_timeout(500)
g.click(".go"); g.wait_for_timeout(500); g.click("text=운동 시작"); g.wait_for_timeout(2200); shot("work2")
import re
n=g.locator(".exstrip button").count()-1
for i in range(n):
    t=g.locator(".set:not(.done) .tick")
    while t.count(): 
        t.first.click()
        if g.locator(".pad").count(): g.click(".keys button:has-text('8')"); g.click(".pad .cta"); g.wait_for_timeout(350)
    g.wait_for_timeout(200)
    if i==0: shot("feel")
    g.locator(".feel button").nth([1,0,1,2,1,3,1,1][i%8]).click(); g.wait_for_timeout(300)
    if i==1: shot("flash")
    g.wait_for_timeout(1000)
g.wait_for_timeout(500); shot("end"); g.click("text=운동 완료"); g.wait_for_timeout(2500); shot("done")
g.click(".go.low"); g.wait_for_selector(".shot img",timeout=60000); g.wait_for_timeout(400); shot("share")
import base64
for k in (0,1):
    g.locator(".swatch button").nth(k).click(); g.wait_for_timeout(3500); g.wait_for_selector(".shot img",timeout=60000)
    d=g.evaluate("async()=>{const b=await (await fetch(document.querySelector('.shot img').src)).blob();return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})}"); open(f"/tmp/card{k}.png","wb").write(base64.b64decode(d.split(",")[1]))
g.click(".sharing [aria-label=닫기]"); g.click("[aria-label=닫기]"); g.wait_for_timeout(500)
g.click(".dock [aria-label=기록]"); g.wait_for_timeout(1500); shot("log"); g.click("text=운동별"); g.wait_for_timeout(1500); shot("logex")
g.click(".dock [aria-label=루틴]"); g.wait_for_timeout(1200); shot("routine")
g.locator(".days button").nth(1).click(); g.wait_for_timeout(300); g.locator(".item .main").nth(2).click(); g.wait_for_timeout(1800); shot("detail"); g.locator(".alts button").nth(1).click(); g.wait_for_timeout(1800); shot("alt"); g.click("[aria-label=뒤로]"); g.wait_for_timeout(500)
g.click(".addrow"); g.wait_for_timeout(1200); shot("library"); g.click(".new"); g.wait_for_timeout(700); shot("make"); g.keyboard.press("Escape"); g.wait_for_timeout(400)
g.click(".dock [aria-label=오늘]"); g.wait_for_timeout(500); g.click("[aria-label=설정]"); g.wait_for_timeout(700); shot("settings"); g.click("[aria-label='흰 화면']"); g.wait_for_timeout(300); g.keyboard.press("Escape"); g.wait_for_timeout(1500); shot("white"); g.click(".dock [aria-label=기록]"); g.wait_for_timeout(1500); shot("whitelog")
