import sys,io,json,base64,http.server,threading,time
from PIL import Image
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map['.js']='text/javascript'
def kit(p):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page(viewport=dict(width=540,height=540))
    g.on('console',lambda m:print('JS',m.text[:300]) if m.type=='error' and '404' not in m.text else None);g.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    g.goto(f'http://127.0.0.1:{srv.server_port}/mono.html');g.wait_for_function('()=>window.ready===true',timeout=60000);return b,g
def grab(g):return Image.open(io.BytesIO(base64.b64decode(g.evaluate("document.querySelector('canvas').toDataURL('image/png')").split(',')[1]))).convert('RGB')
if __name__=='__main__':
    with sync_playwright() as p:
        b,g=kit(p);ks=sys.argv[2].split(',');sheet=Image.new('RGB',(300*6,300*((len(ks)*3+5)//6)))
        t0=time.time()
        for n,k in enumerate(ks):
            D=g.evaluate('k=>load(k)',k)
            for j,(f,th) in enumerate(((0,'black'),(.36,'black'),(.2,'white'))):
                g.evaluate('n=>look(n)',th);g.evaluate('t=>draw(t)',D*f);g.evaluate('n=>look(n)',th);g.evaluate('()=>again()');i=n*3+j;sheet.paste(grab(g).resize((300,300)),(300*(i%6),300*(i//6)))
        print('s/frame',(time.time()-t0)/len(ks)/3);sheet.save(sys.argv[1]);b.close()
