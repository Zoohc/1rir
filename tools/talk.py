# 피드백·몸무게 화면: 진행 중이던 운동이 새 판에서도 그대로인지, 끝내고 피드백 → 공유까지
import sys,json,time
from playwright.sync_api import sync_playwright
URL=sys.argv[1]; ARGS=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
now=int(time.time()*1000)
def ex(u,e,sets,done=True,**o): return {"uid":u,"ex":e,"sets":[dict(kind=k,kg=kg,reps=r,rir=1,done=done,lo=lo,hi=hi,hint={"kg":kg,"reps":r},**(dict(gap=g,due=d) if g else {})) for k,kg,r,lo,hi,g,d in sets],**o}
S=lambda id,d,x:{"id":id,"day":"ua","name":"상체 A","start":now-d*86400000,"end":now-d*86400000+3600000,"cond":3,"sore":[],"ex":x}
T,M=(5,7),(8,10)
def xs(a): return [ex("p","incline_machine",[("t",62.5,10 if a else 7,*T,None,None),("m",50,9,*M,110,120)]),ex("c","chin_up",[("t",0,7,*T,None,None),("m",0,8,*M,100,120)]),ex("r","barbell_row",[("m",60,8,*M,None,None),("m",60,10,*M,260,90)]),ex("o","smith_ohp",[("t",40,6,*T,None,None),("m",35,9,*M,90,90)]),ex("l","cable_lateral",[("m",8,12,10,15,None,None),("m",8,11,10,15,60,60)])]
act=S("now",0,xs(1)); act["start"]=now-2400000; del act["end"]; act["ex"][4]["sets"][1]["done"]=False
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS); c=b.new_context(viewport={"width":430,"height":932},device_scale_factor=2,has_touch=True,is_mobile=True,locale="ko-KR",timezone_id="Asia/Seoul",service_workers="block"); g=c.new_page(); errs=[]
    g.on("pageerror",lambda e:errs.append(str(e)[:300])); g.goto(URL); g.wait_for_timeout(1500)
    g.evaluate("([s,a])=>{const q=JSON.parse(localStorage['1rir']||'{}');localStorage['1rir']=JSON.stringify({...q,sets:2,sessions:s,active:a})}",[[S("o1",7,xs(0)),S("o2",14,xs(0))],act])
    g.reload(); g.wait_for_timeout(2500); st=lambda:g.evaluate("JSON.parse(localStorage['1rir'])")
    a=st()["active"]; print("진행 중 그대로", a is not None and [[q["kg"] for q in x["sets"]] for x in a["ex"]]==[[q["kg"] for q in x["sets"]] for x in act["ex"]])
    g.screenshot(path="/tmp/t0.png")
    if not g.locator(".reel").count(): g.tap(".go"); g.wait_for_timeout(1500)
    g.screenshot(path="/tmp/t1.png"); 
    while g.locator(".cur .set.now .tick").count(): g.locator(".cur .set.now .tick").tap(); g.wait_for_timeout(500)
    g.evaluate("document.querySelector('.reel').scrollTo({top:1e6,behavior:'instant'})"); g.wait_for_timeout(1200)
    if g.locator(".cur .set.now .tick").count(): g.locator(".cur .set.now .tick").tap(); g.wait_for_timeout(600); g.evaluate("document.querySelector('.reel').scrollTo({top:1e6,behavior:'instant'})"); g.wait_for_timeout(800)
    g.tap(".last .go"); g.wait_for_timeout(3500); g.screenshot(path="/tmp/t2.png"); g.tap("[aria-label='오늘 운동 피드백 보기']"); g.wait_for_timeout(1500); g.screenshot(path="/tmp/t3.png"); print(g.inner_text(".talk .body")); print("넘침",g.evaluate("document.documentElement.scrollWidth>innerWidth"))
    g.tap(".talk [aria-label='공유 이미지 보기']"); g.wait_for_timeout(4000); g.screenshot(path="/tmp/t4.png"); g.locator("[aria-label='닫기']").last.tap(); g.wait_for_timeout(700)
    if g.locator(".talk").count(): g.tap(".talk [aria-label='뒤로']"); g.wait_for_timeout(500)
    g.locator(".dock [aria-label='닫기']").last.tap(); g.wait_for_timeout(900); g.tap("[aria-label='설정']"); g.wait_for_timeout(900)
    i=g.locator("input[aria-label^='몸무게']"); i.scroll_into_view_if_needed(); i.fill("70.5"); i.blur(); g.wait_for_timeout(700); g.screenshot(path="/tmp/t5.png"); q=st()["settings"]; print("몸무게",q.get("body"),q.get("body0"))
    i.fill("5"); i.blur(); g.wait_for_timeout(300); print("틀린 값",i.input_value(),st()["settings"].get("body")); r=st()["routine"]; print("세트",st()["sets"],sum(q["t"]+q["m"] for d in r for q in d["items"])); print("오류",errs); b.close()
