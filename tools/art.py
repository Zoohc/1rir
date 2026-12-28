# 아이콘과 공유 미리보기
import base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    g = b.new_page(viewport={"width":1200,"height":630}); g.goto("http://localhost:5199/tools/lab.html"); g.wait_for_function("() => !!window.sheet")
    def fig(**k): return g.evaluate("async o => { await stage.ready; return (await stage.shot(o)).toDataURL('image/png') }", k)
    lit={"chest":1,"shoulders":1,"biceps":.8,"triceps":.8,"abs":.7,"quads":1}
    a=fig(lit=lit,w=900,h=900,yaw=-24,pitch=2,y=1.38,vh=0.86); o1=fig(lit={"chest":1,"triceps":.6,"deltoid_anterior":.6},id="machine_press",s=.4,w=760,h=630); o2=fig(lit={"rectus_femoris":1,"quads":.9},id="reverse_nordic",s=.35,w=760,h=630)
    font="@font-face{font-family:A;src:url(/node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2);font-weight:100 900;font-stretch:62% 125%}"
    g.set_content(f"<style>{font}body{{margin:0;width:512px;height:512px;background:radial-gradient(circle at 50% 42%,#4a4a4e,#0b0b0c 62%,#000);overflow:hidden;position:relative}}img{{position:absolute;width:600px;left:-44px;top:-6px}}</style><body><img src='{a}'>")
    g.wait_for_timeout(500); g.screenshot(path="/tmp/icon.png",clip={"x":0,"y":0,"width":512,"height":512})
    g.goto("http://localhost:5199/guide.html"); g.evaluate("h=>{document.open();document.write(h);document.close()}", f"<style>{font}body{{margin:0;width:1200px;height:630px;background:radial-gradient(circle at 50% 55%,#3c3c40,#0c0c0d 60%,#000);overflow:hidden;position:relative;color:#fff}}img{{position:absolute;top:0;height:630px}}b{{position:absolute;left:0;right:0;top:225px;text-align:center;font:850 176px A;font-stretch:125%;letter-spacing:-.05em}}</style><b>1RIR</b><img src='{o1}' style='left:-170px'><img src='{o2}' style='right:-170px'>")
    g.wait_for_timeout(1200); g.screenshot(path="public/og.jpg",type="jpeg",quality=86); b.close()
from PIL import Image
i=Image.open("/tmp/icon.png").convert("RGB")
for s in (180,192,512): i.resize((s,s),Image.LANCZOS).save(f"public/icon-{s}.png")
