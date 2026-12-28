# 운동 썸네일을 3D 로 찍는다
import base64, json, os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    g = b.new_page(viewport={"width":400,"height":400}); g.goto("http://localhost:5199/tools/lab.html"); g.wait_for_function("() => !!window.thumb")
    for th in ("black","white"):
        os.makedirs(f"public/thumb/{th}", exist_ok=True)
        for i in g.evaluate("ids"):
            d = g.evaluate("([i,l]) => thumb(i,l)", [i, th=="white"]); open(f"public/thumb/{th}/{i}.webp","wb").write(base64.b64decode(d.split(",")[1]))
    b.close()
