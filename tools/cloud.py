# DB 동기화 시험: 기기 두 대, 끊긴 인터넷, 앱 삭제, 충돌, 지우기. python tools/cloud.py APP 연결글 기록.json
import sys,json
from playwright.sync_api import sync_playwright
U,K,F=sys.argv[1:4]
with sync_playwright() as p:
    b=p.webkit.launch(); d=dict(p.devices["iPhone 14 Pro Max"]); d["device_scale_factor"]=1; d["viewport"]={"width":430,"height":740}
    def dev(n):
        c=b.new_context(**d,locale="ko-KR",timezone_id="Asia/Seoul",ignore_https_errors=True); g=c.new_page(); g.on("pageerror",lambda e:print(n,"ERR",str(e)[:300])); return c,g
    N=lambda g:g.evaluate("JSON.parse(localStorage['1rir']||'{\"sessions\":[]}').sessions.length"); ok=lambda n,x:print("통과" if x else "실패",n)
    ca,A=dev("A"); A.goto(U); A.wait_for_timeout(2000); A.get_by_text("로그인 없이 쓰기").tap(); A.wait_for_timeout(500); A.tap("[aria-label='설정']"); A.wait_for_timeout(500); A.set_input_files(".opts input[type=file]",F); A.wait_for_timeout(1500); ok("A 에 기록 넣기",N(A)==168)
    A.goto("about:blank"); A.goto(U+"#k="+K); A.wait_for_timeout(5000); ok("A 연결 후 그대로",N(A)==168)
    cb,B=dev("B"); B.goto(U+"#k="+K); B.wait_for_timeout(5000); ok("새 기기 B 에 링크만으로 168일",N(B)==168); ok("B 달력 표시",B.locator(".grid7 .on").count()==4); B.screenshot(path="/tmp/f_b.png")
    # 운동 중간 저장
    A.goto("about:blank"); A.goto(U); A.wait_for_timeout(2500); A.tap(".go"); A.wait_for_timeout(700); A.locator(".faces button").nth(2).tap(); A.wait_for_timeout(2000); A.locator(".cur .set.now .tick").tap(); A.wait_for_timeout(2500)
    B.goto("about:blank"); B.goto(U); B.wait_for_timeout(3500); ok("A 가 체크한 세트가 B 에",B.evaluate("JSON.parse(localStorage['1rir']).active?.ex[0].sets[0].done")==True)
    # 끊긴 채로 세트 체크 → 연결되면 올라감
    ca.set_offline(True); A.locator(".cur .set.now .tick").tap(); A.wait_for_timeout(2500); ok("오프라인에서도 체크됨",A.locator(".set.done").count()==2); ca.set_offline(False); A.evaluate("dispatchEvent(new Event('online'))"); A.wait_for_timeout(3000)
    B.goto("about:blank"); B.goto(U); B.wait_for_timeout(3500); ok("다시 연결되자 올라감",B.evaluate("JSON.parse(localStorage['1rir']).active?.ex[0].sets[1].done")==True)
    # 완료
    A.evaluate("document.querySelector('.reel').scrollTo(0,1e6)"); A.wait_for_timeout(900); A.tap(".last .go"); A.wait_for_timeout(5000); B.goto("about:blank"); B.goto(U); B.wait_for_timeout(3500); ok("완료한 기록이 B 에",N(B)==169 and B.evaluate("JSON.parse(localStorage['1rir']).active")==None)
    # B 에서 지우기 → A 에서도 사라짐
    B.tap("[aria-label='기록']"); B.locator(".tabs button").nth(2).tap(); B.wait_for_timeout(500); B.locator(".sess").first.tap(); B.wait_for_timeout(600); B.tap("[aria-label='기록 수정']"); B.tap("[aria-label='기록 삭제']"); B.wait_for_timeout(500); B.tap(".sheet .cta"); B.wait_for_timeout(3000); A.goto("about:blank"); A.goto(U); A.wait_for_timeout(3500); ok("지우면 양쪽에서",N(A)==168)
    # 루틴
    A.evaluate("()=>{const s=JSON.parse(localStorage['1rir']);s.routine[0].name='가슴날';localStorage['1rir']=JSON.stringify(s)}"); A.goto("about:blank"); A.goto(U); A.wait_for_timeout(4000); B.goto("about:blank"); B.goto(U); B.wait_for_timeout(3500); ok("루틴 이름도",B.evaluate("JSON.parse(localStorage['1rir']).routine[0].name")=="가슴날")
    # 앱을 지웠다 다시
    cc,C=dev("C"); C.goto(U+"#k="+K); C.wait_for_timeout(5000); ok("앱을 지워도 복구",N(C)==168 and C.evaluate("JSON.parse(localStorage['1rir']).routine[0].name")=="가슴날"); C.goto("about:blank"); C.goto(U); C.wait_for_timeout(2500); ok("저장 표시",C.locator("[aria-label='DB에 저장됨']").count()==1); C.screenshot(path="/tmp/f_c.png")
    cx,X=dev("X"); X.goto(U+"#k="+K[:-4]+"aaaa"); X.wait_for_timeout(4000); ok("틀린 열쇠는 거부",N(X)==0 and not X.evaluate("localStorage['1rir-key']")); b.close()
