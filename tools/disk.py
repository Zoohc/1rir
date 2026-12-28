# 불러오기와 폴더 자동 저장 확인. 폴더 선택 창 대신 브라우저 안의 임시 폴더를 쓴다. python tools/disk.py URL 기록파일...
import sys, json
from playwright.sync_api import sync_playwright
LS="async()=>{const r=await navigator.storage.getDirectory(),d=await r.getDirectoryHandle('맥',{create:true}),o={};const w=async(d,p)=>{for await(const h of d.values()){if(h.kind=='directory')await w(h,p+h.name+'/');else o[p+h.name]=(await h.getFile()).size}};await w(d,'');return o}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); c=b.new_context(viewport={"width":430,"height":932},locale="ko-KR",timezone_id="Asia/Seoul",ignore_https_errors=True); g=c.new_page()
    g.on("pageerror",lambda e:print("ERR",str(e)[:400])); g.on("console",lambda m:print("LOG",m.text[:300]) if m.type=="error" else None)
    c.add_init_script("window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory(),d=await r.getDirectoryHandle('맥',{create:true});return d};FileSystemDirectoryHandle.prototype.queryPermission=async()=>'granted';FileSystemDirectoryHandle.prototype.requestPermission=async()=>'granted'")
    n=lambda:g.evaluate("JSON.parse(localStorage['1rir']||'{\"sessions\":[]}').sessions.length")
    g.goto(sys.argv[1]); g.wait_for_selector(".rail"); g.wait_for_timeout(1600)
    for f in sys.argv[2:]:
        g.click("[aria-label='기록']"); g.locator(".tabs button").nth(2).click(); g.click("[aria-label='글에서 불러오기'] >> nth=0"); g.wait_for_timeout(500); g.set_input_files(".paste input[type=file]",f); g.wait_for_timeout(1800); print("불러온 뒤", n()); g.click("[aria-label='뒤로']"); g.wait_for_timeout(300)
    g.click("[aria-label='설정']"); g.wait_for_timeout(500); g.click("button:has-text('맥 폴더')"); g.wait_for_timeout(9000); o=g.evaluate(LS); md=[k for k in o if k.startswith("기록/")]; print("폴더", [k for k in o if not k.startswith("기록/")], "md", len(md), sorted(md)[-3:]); g.keyboard.press("Escape"); g.wait_for_timeout(500)
    print("표시", g.locator(".saved.on").count()); g.screenshot(path="/tmp/f_d1.png")
    # 기록 하나 지우면 파일도 사라진다
    g.click("[aria-label='기록']"); g.locator(".tabs button").nth(2).click(); g.wait_for_timeout(700); g.screenshot(path="/tmp/f_d2.png"); g.locator(".sess").first.click(); g.wait_for_timeout(600); g.screenshot(path="/tmp/f_d3.png"); g.click("[aria-label='기록 수정']"); g.click("[aria-label='기록 삭제']"); g.wait_for_timeout(400); g.click(".sheet .cta"); g.wait_for_timeout(3000); m2=[k for k in g.evaluate(LS) if k.startswith("기록/")]; print("삭제 뒤 md", len(m2), "기록", n())
    # 아이폰에서 온 파일이 폴더에 들어오면 합쳐진다
    g.evaluate("async()=>{const r=await navigator.storage.getDirectory(),d=await r.getDirectoryHandle('맥'),f=await d.getFileHandle('1RIR_아이폰.json',{create:true}),w=await f.createWritable();const s=structuredClone(JSON.parse(localStorage['1rir']).sessions[0]);s.id='phone1';s.start+=864e5;s.end+=864e5;await w.write(JSON.stringify({v:1,sessions:[s]}));await w.close()}")
    a=n(); g.reload(); g.wait_for_selector(".rail"); g.wait_for_timeout(4000); print("아이폰 파일 합치기", n()==a+1)
    # 저장소가 비어도 되살아난다
    a=n(); g.evaluate("localStorage.clear()"); g.reload(); g.wait_for_timeout(5000); print("저장소가 지워져도 복구", n()==a, "지운 기록은 그대로 없음"); b.close()
