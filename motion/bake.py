import sys,json,time,os
from mono import *
OUT='/home/claude/1rir/public';FPS=15
JS='''()=>{const T=K.THREE,B=K.body,c=K.cam;c.clearViewOffset();c.updateMatrixWorld();let r=[9,9,-9,-9];const P=B.geo.attributes.position.array,v=new T.Vector3();for(let i=0;i<P.length;i+=15){v.set(P[i],P[i+1],P[i+2]).project(c);r=[Math.min(r[0],v.x),Math.min(r[1],-v.y),Math.max(r[2],v.x),Math.max(r[3],-v.y)]}
 const bb=new T.Box3().setFromObject(B.head);for(let k=0;k<8;k++){v.set(k&1?bb.max.x:bb.min.x,k&2?bb.max.y:bb.min.y,k&4?bb.max.z:bb.min.z).project(c);r=[Math.min(r[0],v.x),Math.min(r[1],-v.y),Math.max(r[2],v.x),Math.max(r[3],-v.y)]}return r.map(x=>(x+1)*270)}'''
def union(a,b):return [min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])]
def box(g,D):
    A=[9e9,9e9,-9e9,-9e9];B=A
    for j in range(8):
        g.evaluate('()=>K.cam.clearViewOffset()');g.evaluate('t=>draw(t)',D*j/8);g.evaluate("()=>look('white')");g.evaluate('()=>again()')
        A=union(A,g.evaluate(JS));im=grab(g).convert('L').point(lambda v:255 if v<250 else 0);bb=im.getbbox();B=union(B,bb)
    a=max(A[2]-A[0],A[3]-A[1]);b=max(B[2]-B[0],B[3]-B[1]);s=max(a*1.14,min(b*1.06,a*1.32))
    def pos(k):
        c=(B[k]+B[k+2])/2;lo=A[k+2]+a*.05-s/2;hi=A[k]-a*.05+s/2
        return max(lo,min(hi,c)) if lo<hi else (A[k]+A[k+2])/2
    return pos(0)-s/2,pos(1)-s/2,s
if __name__=='__main__':
    m=json.load(open('/home/claude/1rir/motion/map.json'));ks=list(m) if sys.argv[2:]==[] else sys.argv[2].split(',');n,of=map(int,sys.argv[1].split('/'));ks=ks[n::of]
    for t in('black','white'):
        for d in('move','thumb'):os.makedirs(f'{OUT}/{d}/{t}',exist_ok=True)
    with sync_playwright() as p:
        b,g=kit(p);slug={x['slug']:x['key'] for x in g.evaluate('()=>list()')}
        for id in ks:
            q=m[id];k=q if q.startswith('m_') else slug[q];D=g.evaluate('k=>load(k)',k);x,y,s=box(g,D)
            F=round(D*FPS);fr={'black':[],'white':[]};best=(-1,0)
            for f in range(F):
                g.evaluate('([x,y,s])=>K.cam.setViewOffset(540,540,x,y,s,s)',[x,y,s]);i=g.evaluate('t=>draw(t)',f*D/F)
                if best[0]<i['p']<=.62:best=(i['p'],f)
                for t in fr:g.evaluate('n=>look(n)',t);g.evaluate('()=>again()');fr[t].append(grab(g))
            z=0
            for t,l in fr.items():
                l=[i.resize((480,480),Image.LANCZOS) for i in l];l[0].save(f'{OUT}/move/{t}/{id}.webp',save_all=True,append_images=l[1:],duration=round(1000/FPS),loop=0,quality=58,method=4);z+=os.path.getsize(f'{OUT}/move/{t}/{id}.webp')
                l[best[1]].resize((200,200),Image.LANCZOS).save(f'{OUT}/thumb/{t}/{id}.webp',quality=80,method=6)
            print(id,F,z//2048,flush=True)
        b.close()
