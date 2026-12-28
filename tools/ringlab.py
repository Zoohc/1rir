import sys,json,base64,time
from playwright.sync_api import sync_playwright
from PIL import Image
import io
vs=json.loads(sys.argv[2]); S=int(sys.argv[3]); N=int(sys.argv[4])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); g=b.new_page(); g.on("console",lambda m:print(m.text[:600]) if m.type=="error" else None); g.goto("http://localhost:5199/guide.html")
    g.evaluate("async S=>{const {Ring3D}=await import('/src/ring3d.ts');window.R3=new Ring3D(S)}",S); o=[]
    for v in vs:
        t=time.time(); g.evaluate("()=>R3.reset()")
        for k in range(N): g.evaluate("([v,l])=>{R3.add(v,l,4);R3.g.finish()}",[v["v"],{"tone":v["t"],"tilt":v.get("tilt",.55),"yaw":v.get("yaw",0),"light":v.get("light",False)}])
        d=g.evaluate("l=>{R3.show(l);return R3.canvas.toDataURL()}",v.get("light",False)); o.append(Image.open(io.BytesIO(base64.b64decode(d.split(",")[1]))).convert("RGB")); print(round(time.time()-t,1),"s",flush=True)
    b.close()
c=min(4,len(o)); s=Image.new("RGB",(S*c,S*((len(o)+c-1)//c)))
for i,m in enumerate(o): s.paste(m,(S*(i%c),S*(i//c)))
s.save(sys.argv[1])
