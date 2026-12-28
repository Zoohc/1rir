# 아이콘과 공유 미리보기: 고리 셋
import math
from playwright.sync_api import sync_playwright
def rings(s,r,w,gap): return "".join(f'<circle cx="{s/2}" cy="{s/2}" r="{r-k*gap}" fill="none" stroke="#1c1c1f" stroke-width="{w}"/><circle cx="{s/2}" cy="{s/2}" r="{r-k*gap}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" pathLength="100" stroke-dasharray="{p} 200" transform="rotate(-90 {s/2} {s/2})"/>' for k,(c,p) in enumerate((("#fff",82),("#9b9ba1",70),("#5b5b61",58))))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for s in (180,192,512):
        g=b.new_page(viewport={"width":s,"height":s}); g.set_content(f'<style>body{{margin:0;background:#000}}svg{{display:block}}</style><svg width="{s}" height="{s}" viewBox="0 0 512 512">{rings(512,176,42,54)}</svg>'); g.screenshot(path=f"public/icon-{s}.png")
    g=b.new_page(viewport={"width":1200,"height":630}); g.set_content(f'<style>body{{margin:0;background:#000}}</style><svg width="1200" height="630"><g transform="translate(285 0)">{rings(630,230,44,58)}</g></svg>'); g.screenshot(path="public/og.jpg",type="jpeg",quality=90); b.close()
