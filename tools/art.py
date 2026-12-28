# 아이콘, 공유 미리보기, 시작 영상을 앱의 3D 고리로 굽는다: python tools/art.py http://localhost:5199/
import sys,io,base64
from PIL import Image
from playwright.sync_api import sync_playwright
out=lambda u:1-(1-u)**4
with sync_playwright() as p:
    g=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]).new_page(); g.goto(sys.argv[1]+"guide.html")
    def ring(S,v,spp,light=False,tilt=.62,yaw=0):
        g.evaluate("async S=>{const m=await import('/src/ring3d.ts');if(!window.R||R.canvas.width!=S){window.R?.drop();window.R=new m.Ring3D(S)}window.M=m;R.reset()}",S)
        for _ in range(spp//4): g.evaluate("([v,l,t,y])=>{R.add(v,{tone:M.TONE,tilt:t,yaw:y,light:l},4);R.g.finish()}",[v,light,tilt,yaw])
        return Image.open(io.BytesIO(base64.b64decode(g.evaluate("l=>{R.show(l);return R.canvas.toDataURL()}",light).split(",")[1]))).convert("RGB")
    big=ring(720,[.82,.7,.55],200); ic=Image.new("RGB",(660,660)); ic.paste(big.crop((30,40,690,700)),(0,0))
    for s in (180,192,512): ic.resize((s,s),Image.LANCZOS).save(f"public/icon-{s}.png")
    og=Image.new("RGB",(1200,630)); og.paste(big.crop((0,45,720,675)),(240,0)); og.save("public/og.jpg",quality=93)
    for th in ("black","white"):
        fr=[]
        for i in range(26):
            u=i/25; e=out(u); fr.append(ring(400,[x*out(max(0,min(1,u*1.35-k*.12))) for k,x in enumerate((1,1,1))],40,th=="white",.62+(1-e)*.62,(1-e)*-1.5))
        fr[0].save(f"public/ring-{th}.webp",save_all=True,append_images=fr[1:],duration=[40]*25+[2000],loop=1,quality=82,method=4)
