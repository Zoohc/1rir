# 아이콘과 공유 미리보기를 앱의 고리로 그린다: python tools/art.py http://localhost:5199/
import sys,base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    g=p.chromium.launch(executable_path="/usr/bin/google-chrome").new_page(); g.goto(sys.argv[1])
    d=lambda w,h,R,mime:base64.b64decode(g.evaluate("async([w,h,R,m])=>{const {drawRings}=await import('/src/rings.ts'),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,w,h);drawRings(x,w/2,h/2,R,[.82,.7,.58],false,.2);return c.toDataURL(m,.92)}",[w,h,R,mime]).split(",")[1])
    for s in (180,192,512): open(f"public/icon-{s}.png","wb").write(d(s,s,s*.4,"image/png"))
    open("public/og.jpg","wb").write(d(1200,630,265,"image/jpeg"))
