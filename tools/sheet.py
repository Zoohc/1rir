import sys, base64, json
from playwright.sync_api import sync_playwright
ids, out, opts = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else "{}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    g = b.new_page(viewport={"width":400,"height":400}); g.on("console", lambda m: print("LOG", m.text[:300]) if m.type=="error" else None); g.on("pageerror", lambda e: print("ERR", e))
    g.goto("http://localhost:5199/tools/lab.html"); g.wait_for_function("() => !!window.sheet")
    want = f"ids.slice({ids})" if ids[0].isdigit() else json.dumps(ids.split(","))
    d = g.evaluate(f"(async()=>await sheet({want}, {opts}))()")
    open(out,"wb").write(base64.b64decode(d.split(",")[1])); b.close()
