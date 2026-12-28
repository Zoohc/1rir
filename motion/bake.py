# 운동마다 화면에 맞춘 구도(src/live/views.json)와 정지 그림(still 1080, thumb 240)을 굽는다.
# 앱은 같은 장면을 실시간으로 그리므로 정지 그림에서 움직임으로 티 나지 않게 넘어간다.
# npx vite --port 5199 --base / 를 켜 두고: python motion/bake.py [id,id…]
import sys,io,json,base64,os
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));m=json.load(open(f'{R}/motion/map.json'));VP=f'{R}/src/live/views.json';views=json.load(open(VP)) if os.path.exists(VP) else {}
BOX='''()=>{const T=S.THREE,B=S.body,c=S.cam,v=new T.Vector3(),n=[9,9,-9,-9],a=[9,9,-9,-9],add=(r)=>{v.project(c);r[0]=Math.min(r[0],v.x);r[1]=Math.min(r[1],-v.y);r[2]=Math.max(r[2],v.x);r[3]=Math.max(r[3],-v.y)};
 const all=(o,rs,st)=>{const P=o.geometry.attributes.position;if(P)for(let i=0;i<P.count;i+=st){for(const r of rs){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);add(r)}}};S.sc.updateMatrixWorld();c.updateMatrixWorld();all(B.mesh,[n,a],5);all(B.head,[n,a],5);S.sc.traverse(o=>{if(o.isMesh&&o!==B.mesh&&o!==B.head)all(o,[a],1)});return[n,a].map(r=>r.map(x=>(x+1)*270))}'''
U=lambda a,b:[min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    g.goto('http://localhost:5199/motion/live.html');g.wait_for_function('()=>window.ready===true',timeout=90000);g.evaluate('S.size(1080)');slug=g.evaluate("()=>Object.fromEntries(Object.entries(EX).map(([k,e])=>[e.name,k]))")
    for id in (sys.argv[1].split(',') if sys.argv[1:] else m):
        k=m[id] if m[id].startswith('m_') else slug[m[id]];D=g.evaluate('k=>{const d=S.load(k);S.view(null);return d}',k);A=[9e9,9e9,-9e9,-9e9];B=A
        for j in range(8):g.evaluate('t=>{S.pose(t)}',D*j/8);x,y=g.evaluate(BOX);A=U(A,x);B=U(B,y)
        a=max(A[2]-A[0],A[3]-A[1]);w=max(B[2]-B[0],B[3]-B[1]);s=max(a*1.1,min(w*1.05,a*1.5))
        def pos(q):
            c=(B[q]+B[q+2])/2;lo=A[q+2]+a*.05-s/2;hi=A[q]-a*.05+s/2
            return max(lo,min(hi,c)) if lo<hi else (A[q]+A[q+2])/2
        v=[round(pos(0)-s/2,1),round(pos(1)-s/2,1),round(s,1)]
        ps=g.evaluate("D=>Array.from({length:60},(_,i)=>S.cur().pose(S.body,D*i/60,S.cur().props).p??0)",D);f=max(range(60),key=lambda i:ps[i] if ps[i]<=.62 else -1);t=round(D*f/60,3);views[id]=[k,*v,t]
        for th in('black','white','black-c','white-c'):
            u=g.evaluate("([v,t,n])=>{S.view(v);S.look(n);S.pose(t);S.draw();S.look(n);return png()}",[v,t,th]);im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')
            for d,n,q in(('still',1080,84),('thumb',240,84)):os.makedirs(f'{R}/public/{d}/{th}',exist_ok=True);(im if n==1080 else im.resize((n,n),Image.LANCZOS)).save(f'{R}/public/{d}/{th}/{id}.webp',quality=q,method=6)
        print(id,end=' ',flush=True)
    b.close()
json.dump(views,open(VP,'w'),separators=(',',':'))
