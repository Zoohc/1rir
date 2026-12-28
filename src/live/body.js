import * as THREE from 'three';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const Q=()=>new THREE.Quaternion();
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
export const rot=(axis,deg)=>Q().setFromAxisAngle(axis,deg*Math.PI/180);
export const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ease=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10)};
function basis(d,h){const a=d.clone().normalize(),c=a.clone().cross(h).normalize(),b=c.clone().cross(a);return new THREE.Matrix4().makeBasis(a,b,c)}
// rotation taking the rest frame (direction, hinge) to a new one
export function frame(d0,h0,d,h){const m=basis(d,h).multiply(basis(d0,h0).transpose());return Q().setFromRotationMatrix(m)}

// ---------- Catmull-Clark (one level), topology precomputed ----------
function subdiv(nv,F){
  const E=new Map(),fe=[];
  F.forEach((f,fi)=>{const l=[];for(let i=0;i<4;i++){const a=f[i],b=f[(i+1)%4],k=a<b?a*1e6+b:b*1e6+a;let e=E.get(k);if(!e){e={a,b,f:[],i:E.size};E.set(k,e)}e.f.push(fi);l.push(e.i)}fe.push(l)});
  const el=[...E.values()],nf=F.length,vf=Array.from({length:nv},()=>[]),ve=Array.from({length:nv},()=>[]);
  F.forEach((f,i)=>f.forEach(v=>vf[v].push(i)));el.forEach(e=>{ve[e.a].push(e.i);ve[e.b].push(e.i)});
  const G=[];F.forEach((f,i)=>{for(let k=0;k<4;k++)G.push([f[k],nv+nf+fe[i][k],nv+i,nv+nf+fe[i][(k+3)%4]])});
  const N=nv+nf+el.length,ne=el.length,FA=Int32Array.from(F.flat()),EA=Int32Array.from(el.flatMap(e=>[e.a,e.b,e.f[0],e.f.length==2?e.f[1]:-1]));
  // 점마다 이웃: 면(짝수 자리 수)과 변의 반대쪽. 가장자리 점은 가장자리 이웃만
  const VO=new Int32Array(nv+1),VL=[],VB=new Uint8Array(nv);for(let v=0;v<nv;v++){const bd=ve[v].filter(i=>el[i].f.length<2),o=i=>el[i].a==v?el[i].b:el[i].a;if(bd.length){VB[v]=1;for(const i of bd)VL.push(o(i),0)}else vf[v].forEach((f,i)=>VL.push(f,o(ve[v][i])));VO[v+1]=VL.length}const VA=Int32Array.from(VL);
  const apply=(P,dim=3,O=new Float32Array(N*dim))=>{
    for(let i=0;i<nf;i++){const a=FA[i*4]*dim,b=FA[i*4+1]*dim,c=FA[i*4+2]*dim,e=FA[i*4+3]*dim,o=(nv+i)*dim;for(let d=0;d<dim;d++)O[o+d]=(P[a+d]+P[b+d]+P[c+d]+P[e+d])*.25}
    for(let i=0;i<ne;i++){const a=EA[i*4]*dim,b=EA[i*4+1]*dim,f=(nv+EA[i*4+2])*dim,g=EA[i*4+3],h=(nv+g)*dim,o=(nv+nf+i)*dim;for(let d=0;d<dim;d++){const m=P[a+d]+P[b+d];O[o+d]=g<0?m*.5:(m+O[f+d]+O[h+d])*.25}}
    for(let v=0;v<nv;v++){const s=VO[v],t=VO[v+1],n=(t-s)>>1;for(let d=0;d<dim;d++){const p=P[v*dim+d];let r=0;
      if(VB[v]){for(let i=s;i<t;i+=2)r+=P[VA[i]*dim+d];r=p*.75+r*.25/n}
      else{let a=0,b=0;for(let i=s;i<t;i+=2){a+=O[(nv+VA[i])*dim+d];b+=P[VA[i+1]*dim+d]}r=(a+b+n*p+(n-3)*n*p)/(n*n)}O[v*dim+d]=r}}
    return O};
  return{N,G,apply};
}

// ---------- body ----------
export class Body{
  constructor(data,colors){
    this.bones=data.bones;this.ix={};data.bones.forEach((b,i)=>{b.h=V(...b.head);b.t=V(...b.tail);this.ix[b.name]=i});
    this.rest=new Float32Array(data.v);this.nv=this.rest.length/3;this.w=data.w;
    this.faces=data.f;this.sub=subdiv(this.nv,data.f);
    const idx=[];this.sub.G.forEach(([a,b,c,d])=>idx.push(a,b,c,a,c,d));
    const g=this.geo=new THREE.BufferGeometry();g.setIndex(idx);
    const rp=this.sub.apply(this.rest);g.setAttribute('position',new THREE.BufferAttribute(rp.slice(),3));g.computeVertexNormals();
    this.colors=colors;this.paint(rp,g.attributes.normal.array);
    this.mat=this.makeMat();
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;
    const hg=new THREE.BufferGeometry(),hi=[];data.hf.forEach(([a,b,c,d])=>hi.push(a,b,c,a,c,d));hg.setIndex(hi);
    const hv=new Float32Array(data.hv),hh=this.R('head');for(let i=0;i<hv.length;i+=3){hv[i]-=hh.x;hv[i+1]-=hh.y;hv[i+2]-=hh.z}
    hg.setAttribute('position',new THREE.BufferAttribute(hv,3));hg.computeVertexNormals();
    this.head=new THREE.Mesh(hg,new THREE.MeshLambertMaterial({color:colors.skin}));this.head.castShadow=this.head.receiveShadow=true;this.head.scale.setScalar(.95);
    this.group=new THREE.Group();this.group.add(this.mesh,this.head);
    this.restInfo();this.reset();
  }
  // depth of the body surface at a height, measured on the rest pose
  depth(y,front,x=0){let r=front?-9:9;const P=this.rest;for(let i=0;i<P.length;i+=3)if(Math.abs(P[i+1]-y)<.014&&Math.abs(Math.abs(P[i])-x)<.025)r=front?Math.max(r,P[i+2]):Math.min(r,P[i+2]);return r}
  R(n){return this.bones[this.ix[n]].h}
  restInfo(){this.arm={};this.leg={};
    for(const s of['L','R']){const S=this.R('upperarm01.'+s),E=this.R('lowerarm01.'+s),W=this.R('wrist.'+s),sg=s=='L'?1:-1;
      const u=E.clone().sub(S),f=W.clone().sub(E);
      const k=i=>this.R(`finger${i}-1.${s}`);const mid=k(3).clone().add(k(4)).multiplyScalar(.5);
      const hd=mid.clone().sub(W).normalize();let pn=k(2).clone().sub(W).cross(k(5).clone().sub(W)).normalize();
      const tip=this.bones[this.ix['finger3-3.'+s]].t.clone().sub(k(3));if(pn.dot(tip)<0)pn.negate();pn.addScaledVector(hd,-pn.dot(hd)).normalize();
      this.arm[s]={S,E,W,u,f,a:u.length(),b:f.length(),hinge:u.clone().cross(f).normalize(),hd,pn,
        grip:mid.clone().addScaledVector(pn,.028).addScaledVector(hd,-.008),palm:mid.clone().addScaledVector(pn,.016)};
      const H=this.R('upperleg01.'+s),K=this.R('lowerleg01.'+s),A=this.R('foot.'+s),t=K.clone().sub(H),c=A.clone().sub(K);
      this.leg[s]={H,K,A,u:t,f:c,a:t.length(),b:c.length(),hinge:X.clone()};}
  }
  reset(){this.q=this.bones.map(()=>Q());this.p=this.bones.map(b=>b.h.clone())}
  set(n,q,pr,pw){const i=this.ix[n];this.q[i].copy(q);this.p[i].copy(this.bones[i].h).sub(pr).applyQuaternion(q).add(pw)}
  world(n,r){const i=this.ix[n];return r.clone().sub(this.bones[i].h).applyQuaternion(this.q[i]).add(this.p[i])}
  // child follows parent, plus an extra world-space rotation
  fk(n,extra){const i=this.ix[n],b=this.bones[i],j=this.ix[b.parent];this.q[i].copy(this.q[j]);if(extra)this.q[i].premultiply(extra);this.p[i].copy(this.world(b.parent,b.h))}
  torso({pos,lean=0,spine=0,neck=0,headq=0,shrug=0,scap=0,armLift=0,twist=0,upper=0,spin=0,side=0}){this.gird={shrug,scap};
    this.reset();const i=0;this.q[i]=rot(X,lean).multiply(rot(Y,spin));this.p[i]=pos.clone();
    const ax=X;for(const b of['spine05','spine04','spine03','spine02','spine01']){const up=/0[123]$/.test(b)?upper/3:0,yy=Y.clone().applyQuaternion(this.q[this.ix[this.bones[this.ix[b]].parent]]),xx=X.clone().applyQuaternion(this.q[this.ix[this.bones[this.ix[b]].parent]]);const e=rot(yy,twist/5).multiply(rot(twist||side?xx:ax,spine/5+up));if(side)e.premultiply(rot(Z.clone().applyQuaternion(this.q[this.ix[this.bones[this.ix[b]].parent]]),side/5));this.fk(b,e)}
    for(const b of['neck01','neck02','neck03'])this.fk(b,rot(ax,neck/3));this.fk('head',rot(ax,headq));
    for(const s of['L','R']){const sg=s=='L'?1:-1,q=this.q[this.ix.spine01];this.fk('pelvis.'+s);
      const up=Z.clone().applyQuaternion(q),yy=Y.clone().applyQuaternion(q);
      this.fk('clavicle.'+s,rot(up,sg*shrug).multiply(rot(yy,sg*scap)));this.fk('shoulder01.'+s,rot(up,sg*armLift));this.fk('upperarm01.'+s);this.fk('upperleg01.'+s)}
  }
  // shoulder blade and deltoid follow the upper arm
  girdle(s,u){const g=s=='L'?1:-1,q=this.q[this.ix.spine01],up=Z.clone().applyQuaternion(q),yy=Y.clone().applyQuaternion(q),G=this.gird;
    const u0=this.arm[s].u.clone().normalize().applyQuaternion(q),sw=Q().setFromUnitVectors(u0,u.clone().normalize()),k=a=>Q().slerp(sw,a);
    const el=u.clone().normalize().dot(yy);// -1 hanging, 1 overhead
    this.fk('clavicle.'+s,k(clamp((el+.6)*.12,0,.17)).multiply(rot(up,g*G.shrug)).multiply(rot(yy,g*G.scap)));this.fk('shoulder01.'+s,k(.24))}
  ik(S,T,a,b,pole){const d=T.clone().sub(S);let L=d.length();const m=(a+b)*.9995;d.normalize();if(L>m)L=m;
    const x=(a*a-b*b+L*L)/(2*L),y=Math.sqrt(Math.max(0,a*a-x*x));const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
    return{h:p.clone().cross(d).normalize(),J:S.clone().addScaledVector(d,x).addScaledVector(p,y),E:S.clone().addScaledVector(d,L),short:T.distanceTo(S)-m}}
  swingTwist(parentQ,d0,d,full,k){const cur=d0.clone().applyQuaternion(parentQ).normalize();
    const sw=Q().setFromUnitVectors(cur,d.clone().normalize()).multiply(parentQ);return sw.slerp(full,k)}
  solveLeg(s,ankle,footQ,pole){const L=this.leg[s];this.fk('upperleg01.'+s);const S=this.p[this.ix['upperleg01.'+s]].clone();
    const r=this.ik(S,ankle,L.a,L.b,pole),t=r.J.clone().sub(S),c=r.E.clone().sub(r.J);
    const h=r.h;
    const q1=frame(L.u,L.hinge,t,h),q2=frame(L.f,L.hinge,c,h),pq=this.q[this.ix['pelvis.'+s]];
    this.set('upperleg01.'+s,this.swingTwist(pq,L.u,t,q1,.5),L.H,S);this.set('upperleg02.'+s,q1,L.H,S);
    this.set('lowerleg01.'+s,q2,L.K,r.J);this.set('lowerleg02.'+s,q2,L.K,r.J);this.set('foot.'+s,footQ,L.A,r.E);
    return{knee:r.J,hip:S,ankle:r.E,flex:t.angleTo(c)*180/Math.PI,short:r.short}}
  toes(s,q){for(let i=1;i<=5;i++){this.fk(`toe${i}-1.${s}`,q);for(let j=2;j<=(i==1?2:3);j++)this.fk(`toe${i}-${j}.${s}`)}}
  // hand described by knuckle direction + palm normal, placed so the grip point lands on target
  handQ(s,dir,palm){const A=this.arm[s];return frame(A.hd,A.pn,dir,palm)}
  solveArm(s,target,handQ,pole,{flat=false,curl=1}={}){const A=this.arm[s],g=flat?A.palm:A.grip;
    const W=target.clone().sub(g.clone().sub(A.W).applyQuaternion(handQ));
    this.fk('upperarm01.'+s);const S=this.p[this.ix['upperarm01.'+s]].clone();
    const r=this.ik(S,W,A.a,A.b,pole),u=r.J.clone().sub(S),f=r.E.clone().sub(r.J);
    const hh=r.h;
    const q1=frame(A.u,A.hinge,u,hh),q2=frame(A.f,A.hinge,f,hh),pq=this.q[this.ix['shoulder01.'+s]];
    this.set('upperarm01.'+s,this.swingTwist(pq,A.u,u,q1,.45),A.S,S);this.set('upperarm02.'+s,q1,A.S,S);
    const tw=k=>this.swingTwist(q2,A.f,f,this.swingTwist(handQ,A.f,f,q2,0),k);
    this.set('lowerarm01.'+s,tw(.3),A.E,r.J);this.set('lowerarm02.'+s,tw(.75),A.E,r.J);this.set('wrist.'+s,handQ,A.W,r.E);
    this.fingers(s,handQ,flat?0:curl);
    return{elbow:r.J,sh:S,wrist:r.E,flex:u.angleTo(f)*180/Math.PI,short:r.short}}
  fingers(s,hq,c){const A=this.arm[s];const pal=A.pn.clone().applyQuaternion(hq),dir=A.hd.clone().applyQuaternion(hq);
    const ax=dir.clone().cross(pal).normalize();
    for(let i=1;i<=4;i++)this.fk(`metacarpal${i}.${s}`);
    for(let i=2;i<=5;i++){const a=c?[50,80,55]:[-4,-12,-10];for(let j=1;j<=3;j++)this.fk(`finger${i}-${j}.${s}`,rot(ax,a[j-1]*(c||1)))}
    const g=s=='L'?1:-1,T=this.thumb??[42,-6,32,38];
    if(!c){for(let j=1;j<=3;j++)this.fk(`finger1-${j}.${s}`);return}
    this.fk('finger1-1.'+s,rot(dir,g*T[0]).multiply(rot(pal,g*T[1])));
    // remaining thumb joints bend across the fingers
    const i1=this.ix['finger1-1.'+s],td=this.bones[i1].t.clone().sub(this.bones[i1].h).applyQuaternion(this.q[i1]).normalize();
    const tx=td.clone().cross(dir.clone().multiplyScalar(T[4]??.3).sub(pal.clone().multiplyScalar(T[5]??-.2)).add(dir.clone().cross(pal).multiplyScalar(g*(T[6]??1)))).normalize();
    this.fk('finger1-2.'+s,rot(tx,T[2]));this.fk('finger1-3.'+s,rot(tx,T[3]))}
  // ---------- shoulder correction (linear blend + delta mush around the joint, grows as the arm rises) ----------
  initShoulders(){const n=this.nv,R=this.rest,nb=Array.from({length:n},()=>new Set());
    for(const f of this.faces)for(let i=0;i<4;i++){nb[f[i]].add(f[(i+1)%4]);nb[f[(i+1)%4]].add(f[i])}
    this.sh={};for(const s of['L','R']){const S=this.arm[s].S,u=this.arm[s].u.clone().normalize(),g=s=='L'?1:-1,ids=[],m=[];
      for(let v=0;v<n;v++){const x=R[v*3],y=R[v*3+1],z=R[v*3+2];if(x*g<.03||y<1.0)continue;
        const al=(x-S.x)*u.x+(y-S.y)*u.y+(z-S.z)*u.z;            // along the upper arm
        const d=Math.hypot(x-S.x,(y-S.y)*(y<S.y?.62:1),(z-S.z)*.8);
        let k=1-clamp((d-.13)/.10);if(al>.10&&this.w[v].reduce((a,[i,w])=>a+(/upperarm|lowerarm/.test(this.bones[i].name)?w:0),0)>.6)k*=1-clamp((al-.10)/.08);
        k=k*k*(3-2*k);if(k>.01){ids.push(v);m.push(k)}}
      this.sh[s]={ids,m}}
    this.nb=nb.map(x=>[...x]);for(const s of['L','R']){const H=this.sh[s];const sm=this.mush(this.rest,H);H.delta=this.frames(sm,H.ids,(v,F)=>{const d=[R[v*3]-sm[v*3],R[v*3+1]-sm[v*3+1],R[v*3+2]-sm[v*3+2]];return[0,1,2].map(i=>d[0]*F[i][0]+d[1]*F[i][1]+d[2]*F[i][2])})}}
  mush(P,H,it=24){let A=Float32Array.from(P),B=Float32Array.from(P);for(let k=0;k<it;k++){for(const v of H.ids){const N=this.nb[v];let x=0,y=0,z=0;for(const j of N){x+=A[j*3];y+=A[j*3+1];z+=A[j*3+2]}const c=1/N.length;B[v*3]=A[v*3]*.4+.6*x*c;B[v*3+1]=A[v*3+1]*.4+.6*y*c;B[v*3+2]=A[v*3+2]*.4+.6*z*c}for(const v of H.ids)for(let i=0;i<3;i++)A[v*3+i]=B[v*3+i]}return A}
  frames(P,ids,fn){const g=v=>[P[v*3],P[v*3+1],P[v*3+2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
    this.vn??=(()=>{const r=Array.from({length:this.nv},()=>[]);for(const f of this.faces)for(let i=0;i<4;i++)r[f[i]].push([f[(i+1)%4],f[(i+3)%4]]);return r})();
    return ids.map(v=>{const p=g(v);let n=[0,0,0];for(const[a,b]of this.vn[v]){const c=cr(sub(g(a),p),sub(g(b),p));n=[n[0]+c[0],n[1]+c[1],n[2]+c[2]]}n=nm(n);let t=sub(g(this.vn[v][0][0]),p);const d=t[0]*n[0]+t[1]*n[1]+t[2]*n[2];t=nm([t[0]-d*n[0],t[1]-d*n[1],t[2]-d*n[2]]);return fn(v,[n,t,cr(n,t)],p)})}
  shoulders(P,dq){if(!this.sh)this.initShoulders();const R=this.rest,q=this.q[this.ix.spine01],yy=Y.clone().applyQuaternion(q),p=V(),t=V();
    for(const s of['L','R']){const H=this.sh[s],A=this.arm[s],u=A.u.clone().normalize().applyQuaternion(this.q[this.ix['upperarm02.'+s]]),e=clamp((u.dot(yy)+.75)/.95),str=e*e*(3-2*e);if(str<.001)continue;
      const L=Float32Array.from(P);for(const v of H.ids){t.set(0,0,0);for(const[i,w]of this.w[v]){p.set(R[v*3],R[v*3+1],R[v*3+2]).sub(this.bones[i].h).applyQuaternion(this.q[i]).add(this.p[i]);t.addScaledVector(p,w)}const k=this.lbs??.7;L[v*3]+=(t.x-L[v*3])*k;L[v*3+1]+=(t.y-L[v*3+1])*k;L[v*3+2]+=(t.z-L[v*3+2])*k}
      const M=this.mush(L,H);let j=0;const out=this.frames(M,H.ids,(v,F,pt)=>{const d=H.delta[j++];return[0,1,2].map(i=>pt[i]+d[0]*F[0][i]+d[1]*F[1][i]+d[2]*F[2][i])});
      H.ids.forEach((v,i)=>{const k=H.m[i]*str;for(let c=0;c<3;c++)P[v*3+c]+=(out[i][c]-P[v*3+c])*k})}}
  // dual-quaternion skinning keeps volume in deep bends
  update(){const n=this.bones.length,dq=new Float64Array(n*8);const t=V();
    for(let i=0;i<n;i++){const q=this.q[i];t.copy(this.bones[i].h).applyQuaternion(q).negate().add(this.p[i]);const o=i*8;
      dq[o]=q.x;dq[o+1]=q.y;dq[o+2]=q.z;dq[o+3]=q.w;
      dq[o+4]=.5*(t.x*q.w+t.y*q.z-t.z*q.y);dq[o+5]=.5*(-t.x*q.z+t.y*q.w+t.z*q.x);dq[o+6]=.5*(t.x*q.y-t.y*q.x+t.z*q.w);dq[o+7]=-.5*(t.x*q.x+t.y*q.y+t.z*q.z)}
    const P=this.P??=new Float32Array(this.rest.length),R=this.rest;
    if(!this.wo){const o=[0],i=[],x=[];for(const w of this.w){for(const[a,b]of w){i.push(a*8);x.push(b)}o.push(i.length)}this.wo=Int32Array.from(o);this.wi=Int32Array.from(i);this.wx=Float64Array.from(x)}const{wo,wi,wx}=this;
    for(let v=0;v<this.nv;v++){let x=0,y=0,z=0,w0=0,dx=0,dy=0,dz=0,dw=0;const s0=wo[v],e0=wo[v+1],r=wi[s0],rx=dq[r],ry=dq[r+1],rz=dq[r+2],rw=dq[r+3];
      for(let i=s0;i<e0;i++){const o=wi[i],s=dq[o]*rx+dq[o+1]*ry+dq[o+2]*rz+dq[o+3]*rw<0?-wx[i]:wx[i];x+=s*dq[o];y+=s*dq[o+1];z+=s*dq[o+2];w0+=s*dq[o+3];dx+=s*dq[o+4];dy+=s*dq[o+5];dz+=s*dq[o+6];dw+=s*dq[o+7]}
      const l=1/Math.sqrt(x*x+y*y+z*z+w0*w0);x*=l;y*=l;z*=l;w0*=l;dx*=l;dy*=l;dz*=l;dw*=l;const px=R[v*3],py=R[v*3+1],pz=R[v*3+2];
      const ux=y*pz-z*py+w0*px,uy=z*px-x*pz+w0*py,uz=x*py-y*px+w0*pz;
      P[v*3]=px+2*(y*uz-z*uy)+2*(w0*dx-dw*x+y*dz-z*dy);P[v*3+1]=py+2*(z*ux-x*uz)+2*(w0*dy-dw*y+z*dx-x*dz);P[v*3+2]=pz+2*(x*uy-y*ux)+2*(w0*dz-dw*z+x*dy-y*dx)}
    this.shoulders(P,dq);
    if(this.floor!=null)for(let i=1;i<P.length;i+=3)if(P[i]<this.floor+.003)P[i]=this.floor+.003;
    for(const c of this.pads||[]){const{o,n,u,l0,l1,hw}=c;for(let i=0;i<P.length;i+=3){const x=P[i]-o.x,y=P[i+1]-o.y,z=P[i+2]-o.z,d=x*n.x+y*n.y+z*n.z;if(d>-.10&&d<.002){const l=x*u.x+y*u.y+z*u.z,w=Math.abs(x*c.w.x+y*c.w.y+z*c.w.z);if(l>l0&&l<l1&&w<hw){const e=clamp(Math.min(l-l0,l1-l,hw-w)/.05)*clamp((d+.10)/.04),k=(.002-d)*e*e*(3-2*e);P[i]+=n.x*k;P[i+1]+=n.y*k;P[i+2]+=n.z*k}}}}
    this.sub.apply(P,3,this.geo.attributes.position.array);this.normals();this.flex();this.geo.attributes.position.needsUpdate=true;this.normals();
    const h=this.ix.head;this.head.position.copy(this.p[h]);this.head.quaternion.copy(this.q[h]);
    }
  // 근육의 두께와 골을 표면 바깥쪽으로 더한다
  flex(){const p=this.geo.attributes.position.array,n=this.geo.attributes.normal.array,d=this.relief;for(let v=0,i=0;v<d.length;v++,i+=3){const h=d[v];p[i]+=n[i]*h;p[i+1]+=n[i+1]*h;p[i+2]+=n[i+2]*h}}
  normals(){const p=this.geo.attributes.position.array,N=this.geo.attributes.normal,n=N.array,I=this.geo.index.array;n.fill(0);
    for(let i=0;i<I.length;i+=6){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,d=I[i+5]*3,x1=p[c]-p[a],y1=p[c+1]-p[a+1],z1=p[c+2]-p[a+2],x2=p[d]-p[b],y2=p[d+1]-p[b+1],z2=p[d+2]-p[b+2],x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2;
      n[a]+=x;n[a+1]+=y;n[a+2]+=z;n[b]+=x;n[b+1]+=y;n[b+2]+=z;n[c]+=x;n[c+1]+=y;n[c+2]+=z;n[d]+=x;n[d+1]+=y;n[d+2]+=z}
    for(let i=0;i<n.length;i+=3){const l=1/(Math.sqrt(n[i]*n[i]+n[i+1]*n[i+1]+n[i+2]*n[i+2])||1);n[i]*=l;n[i+1]*=l;n[i+2]*=l}N.needsUpdate=true}
  // ---------- muscles: fields painted on the rest pose ----------
  paint(P,N){const n=P.length/3,names=Object.keys(MUSCLES);this.fields={};names.forEach(k=>this.fields[k]=new Float32Array(n).fill(-1));
    const fib=new Float32Array(n),edge=new Float32Array(n).fill(-1);
    const wb=this.sub.apply(Float32Array.from({length:this.nv*4},(_,i)=>{const v=i>>2,k=i&3;let s=0;for(const[b,x]of this.w[v]){const m=this.bones[b].name;
      if((k==0&&m.startsWith('upperleg'))||(k==1&&m.startsWith('lowerleg'))||(k==2&&m.startsWith('upperarm'))||(k==3&&m.startsWith('lowerarm')))s+=x}return s}),4);
    const seg={};for(const s of['L','R']){const g=m=>this.R(m+'.'+s),sg=s=='L'?1:-1;
      const mk=(a,b,front)=>{const d=b.clone().sub(a),l=d.length();d.normalize();const f=front.clone().addScaledVector(d,-front.dot(d)).normalize(),o=f.clone().cross(d).normalize();if(o.x*sg<0)o.negate();return{a,d,l,f,o}};
      const fa=g('wrist').clone().sub(g('lowerarm01')),ua=g('lowerarm01').clone().sub(g('upperarm01'));
      seg[s]={thigh:mk(g('upperleg01'),g('lowerleg01'),Z),shin:mk(g('lowerleg01'),g('foot'),Z),arm:mk(g('upperarm01'),g('lowerarm01'),fa),fore:mk(g('lowerarm01'),g('wrist'),ua.clone().negate())}}
    const kI={thigh:0,shin:1,arm:2,fore:3},p=V();
    const relief=this.relief=new Float32Array(n);
    for(let i=0;i<n;i++){p.fromArray(P,i*3);const s=p.x>=0?'L':'R',ax=Math.abs(p.x),nz=N[i*3+2];let best=-1;
      // 근육 윤곽(다각형)까지의 거리. 안쪽이 +, 단위 3cm
      const at=r=>{let u,v,q=r.pts,e;
        if(r.seg){const S=seg[s][r.seg],d=p.clone().sub(S.a),R=RAD[r.seg];let A=Math.atan2(d.dot(S.o),d.dot(S.f))*180/Math.PI-r.mid;A=((A+540)%360)-180;u=A*Math.PI/180*R;v=d.dot(S.d);const l=S.l,k=Math.PI/180*R;q=r.met??=r.pts.map(([a,t])=>[(a-r.mid)*k,t*l]);e=/arm|fore/.test(r.seg)?wb[i*4+2]+wb[i*4+3]:wb[i*4]+wb[i*4+1];e=(e-.18)*4}
        else{if(r.side&&r.side*nz<(r.nz??0))return -1;u=ax;v=p.y;e=r.side?(r.side*nz-(r.nz??0))*5+.12:1}
        return clamp(Math.min(inside(q,u,v)/.03,e),-1,1.5)};
      for(const k of names){let f=-1;for(const r of MUSCLES[k])f=Math.max(f,at(r));this.fields[k][i]=f;if(f>best&&!HIDDEN.has(k))best=f}
      let h=0;for(const r of RELIEF){const f=at(r)*.03;if(f>0){const g=1-Math.min(1,f/(r.w??.024));let up=r.up*Math.pow(1-g*g,.6);if(r.chest)up*=1-.85*clamp((p.y-1.385)/.075);h=Math.max(h,up)}}
      // 가슴과 배의 가운데 선, 등뼈 골
      const trunk=clamp((.35-wb[i*4+2]-wb[i*4])*4),line=(w,y0,y1)=>Math.exp(-((ax/w)**2))*clamp((p.y-y0)/.05)*clamp((y1-p.y)/.05)*trunk;
      if(nz>.2)h-=.0045*line(.011,1.03,1.42);if(nz<-.2)h-=.006*line(.016,1.0,1.46);
      relief[i]=h;edge[i]=best}
    this.soft(relief,1);const wide=relief.slice();this.soft(wide,5);for(let i=0;i<n;i++)fib[i]=(wide[i]-relief[i])*1000;
    this.geo.setAttribute('aFib',new THREE.BufferAttribute(fib,1));this.geo.setAttribute('aEdge',new THREE.BufferAttribute(edge,1));
    this.geo.setAttribute('aPri',new THREE.BufferAttribute(new Float32Array(n).fill(-1),1));this.geo.setAttribute('aSec',new THREE.BufferAttribute(new Float32Array(n).fill(-1),1))}
  highlight(pri,sec){for(const[a,l]of[['aPri',pri],['aSec',sec]]){const o=this.geo.attributes[a].array.fill(-1);for(const k of l){const f=this.fields[k];if(!f)throw Error(k);for(let i=0;i<o.length;i++)o[i]=Math.max(o[i],f[i])}this.soft(o,1);this.geo.attributes[a].needsUpdate=true}}
  // 근육 칸의 경계가 톱니로 보이지 않게 표면을 따라 고른다
  soft(o,it=7){if(!this.ring){const n=o.length,c=new Int32Array(n+1),I=this.geo.index.array,e=[];for(let i=0;i<I.length;i+=6){const q=[I[i],I[i+1],I[i+2],I[i+5]];for(let k=0;k<4;k++)e.push(q[k],q[(k+1)%4])}for(let i=0;i<e.length;i+=2)c[e[i]+1]++;for(let i=0;i<n;i++)c[i+1]+=c[i];const f=c.slice(),l=new Int32Array(e.length/2);for(let i=0;i<e.length;i+=2)l[f[e[i]]++]=e[i+1];this.ring=[c,l]}
    const[c,l]=this.ring;let a=o,b=new Float32Array(o.length);for(let k=0;k<it*2;k++){for(let v=0;v<a.length;v++){let s=0;for(let i=c[v];i<c[v+1];i++)s+=a[l[i]];b[v]=c[v+1]>c[v]?a[v]*.4+.6*s/(c[v+1]-c[v]):a[v]}[a,b]=[b,a]}}
  makeMat(){const c=this.colors,m=new THREE.MeshLambertMaterial({color:c.skin});
    m.onBeforeCompile=s=>{s.uniforms.uP={value:new THREE.Color(c.primary)};s.uniforms.uS={value:new THREE.Color(c.secondary)};this.u=s.uniforms;
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aFib,aEdge,aPri,aSec;varying float vF,vE,vP,vS;').replace('#include <begin_vertex>','#include <begin_vertex>\nvF=aFib;vE=aEdge;vP=aPri;vS=aSec;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vF,vE,vP,vS;uniform vec3 uP,uS;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float w_=max(fwidth(vP),.02),x_=max(fwidth(vS),.02),p_=smoothstep(-w_,w_,vP+.05),s_=smoothstep(-x_,x_,vS+.05)*(1.-p_);
        diffuseColor.rgb=mix(diffuseColor.rgb,uS,s_);diffuseColor.rgb=mix(diffuseColor.rgb,uP,p_);
        float gr=1.-smoothstep(.0,.16,abs(vE-.02));diffuseColor.rgb*=1.-.05*gr*(1.-max(p_,s_));diffuseColor.rgb*=1.-clamp(vF*.16,-.05,.34);`)};
    return m}
}
// 근육 윤곽. 몸통은 정면이나 뒤에서 본 [가운데에서의 거리, 높이](m), 팔다리는 [둘레 각도, 뼈를 따라간 위치 0~1].
// 각도 0 앞, 90 바깥, 180 뒤, 270 안쪽
const RAD={thigh:.082,shin:.052,arm:.052,fore:.038};
function inside(P,x,y){let d=1e9,s=-1;for(let i=0,j=P.length-1;i<P.length;j=i++){const[ax,ay]=P[i],[bx,by]=P[j],ex=bx-ax,ey=by-ay,wx=x-ax,wy=y-ay,t=clamp((wx*ex+wy*ey)/(ex*ex+ey*ey)),dx=wx-ex*t,dy=wy-ey*t;d=Math.min(d,dx*dx+dy*dy);const a=y>=ay,b=y<by,c=ex*wy>ey*wx;if((a&&b&&c)||(!a&&!b&&!c))s=-s}return s*Math.sqrt(d)}
const F=(...pts)=>({side:1,nz:-.15,pts}),K=(...pts)=>({side:-1,nz:-.15,pts}),L=seg=>(...pts)=>({seg,pts,mid:(Math.min(...pts.map(q=>q[0]))+Math.max(...pts.map(q=>q[0])))/2});
const arm=L('arm'),fore=L('fore'),thigh=L('thigh'),shin=L('shin');
const pec=F([.005,1.432],[.03,1.452],[.08,1.464],[.13,1.468],[.172,1.452],[.212,1.422],[.248,1.402],[.250,1.385],[.212,1.366],[.178,1.336],[.140,1.300],[.100,1.281],[.060,1.277],[.022,1.287],[.005,1.306]);
const row=(a,b,w=.069)=>F([.008,a],[w-.008,a],[w,a-.01],[w,b+.01],[w-.008,b],[.008,b]);
const abs=[row(1.268,1.226,.064),row(1.220,1.172),row(1.166,1.106),F([.008,1.099],[.058,1.099],[.069,1.085],[.064,1.02],[.045,.965],[.014,.918],[.008,.918])];
const oblique={...F([.077,1.232],[.108,1.246],[.140,1.225],[.150,1.15],[.150,1.07],[.166,.995],[.128,.985],[.090,1.012],[.077,1.06]),nz:-.45};
const trap={...K([0,1.575],[.048,1.565],[.072,1.518],[.125,1.500],[.195,1.488],[.192,1.466],[.130,1.452],[.078,1.425],[.046,1.355],[.020,1.26],[0,1.2]),nz:-.35};
const lat={...K([.222,1.352],[.180,1.366],[.125,1.350],[.060,1.318],[.026,1.27],[.018,1.15],[.022,1.055],[.062,1.045],[.100,1.085],[.132,1.165],[.160,1.24],[.200,1.31]),nz:-.45};
const erect=K([.006,1.205],[.024,1.2],[.044,1.13],[.053,1.04],[.040,.995],[.006,.985]);
const glute={...K([.010,.985],[.048,1.012],[.100,1.022],[.146,.99],[.172,.93],[.172,.87],[.135,.838],[.080,.826],[.030,.836],[.010,.87]),nz:-.55};
const fdelt=F([.150,1.468],[.200,1.492],[.245,1.488],[.285,1.455],[.324,1.398],[.336,1.362],[.300,1.374],[.256,1.402],[.216,1.427],[.176,1.456]);
const sdelt={side:0,pts:[[.205,1.51],[.260,1.52],[.320,1.47],[.360,1.40],[.372,1.35],[.338,1.350],[.327,1.396],[.288,1.457],[.248,1.490],[.205,1.494]]};
const rdelt=K([.138,1.455],[.200,1.490],[.245,1.488],[.285,1.455],[.324,1.398],[.336,1.362],[.300,1.364],[.250,1.384],[.200,1.408],[.160,1.434]);
const infra=K([.062,1.418],[.110,1.436],[.150,1.442],[.200,1.402],[.215,1.375],[.165,1.372],[.118,1.356],[.058,1.330]);
const bi=arm([-8,.24],[20,.33],[38,.5],[40,.7],[25,.88],[4,1.02],[-20,1],[-42,.8],[-50,.55],[-34,.34]);
const triL=arm([98,.46],[116,.28],[150,.2],[177,.26],[177,.64],[152,.76],[112,.82],[96,.66]),triM=arm([183,.2],[215,.12],[245,.25],[262,.45],[258,.72],[226,.86],[183,.7]),tri=arm([95,.48],[116,.27],[150,.18],[200,.12],[236,.2],[260,.4],[262,.66],[240,.88],[205,1],[160,1],[118,.9],[97,.7]);
const brach=fore([14,-.1],[42,-.18],[66,-.05],[66,.25],[46,.55],[30,.62],[17,.4]),flex=fore([-95,0],[-55,-.03],[-5,.04],[8,.3],[0,.6],[-35,.78],[-75,.6],[-98,.3]),ext=fore([78,0],[120,-.03],[170,.02],[200,.1],[205,.4],[180,.7],[130,.78],[90,.55],[74,.25]);
const rf=thigh([-2,.03],[13,.14],[24,.4],[20,.7],[6,.87],[-10,.87],[-20,.68],[-21,.4],[-14,.14]),vl=thigh([18,.14],[42,.14],[78,.2],[96,.4],[90,.7],[68,.9],[40,.97],[20,.88],[24,.7],[28,.4]),vm=thigh([-25,.44],[-38,.5],[-60,.68],[-68,.86],[-54,1],[-28,1.02],[-11,.91],[-24,.7]);
const add=thigh([-32,.05],[-62,-.01],[-100,.0],[-135,.1],[-128,.45],[-98,.68],[-68,.6],[-42,.36]);
const hamL=thigh([106,.24],[140,.18],[177,.2],[177,.62],[160,.86],[136,1.01],[114,.99],[103,.7],[100,.42]),hamM=thigh([183,.2],[214,.18],[230,.32],[236,.6],[240,.9],[226,1.03],[200,.9],[183,.66]);
const gasL=shin([178,.02],[150,-.03],[115,.04],[97,.2],[104,.38],[135,.47],[165,.46],[178,.36]),gasM=shin([182,.02],[215,-.04],[250,.04],[269,.22],[263,.42],[236,.54],[200,.53],[182,.39]),sol=shin([102,.42],[134,.51],[166,.5],[180,.45],[198,.57],[238,.59],[262,.48],[258,.62],[222,.78],[180,.83],[140,.78],[108,.62]);
const tib=shin([6,.05],[34,.07],[50,.25],[45,.55],[25,.8],[6,.86],[2,.5]);
// 강조할 때만 보이는 부위
export const HIDDEN=new Set(['hipflexors']);
export const MUSCLES={abs,obliques:[oblique],hipflexors:[thigh([-30,-.1],[10,-.1],[16,.02],[4,.2],[-16,.24],[-30,.1])],quads:[rf,vl,vm],adductors:[add],hamstrings:[hamL,hamM],calves:[gasL,gasM,sol],tibialis:[tib],glutes:[glute],lowerback:[erect],lats:[lat],traps:[trap],chest:[pec],frontdelt:[fdelt],sidedelt:[sdelt],reardelt:[rdelt],biceps:[bi],triceps:[tri],brachioradialis:[brach],forearm:[flex,ext]};
// 표면에 새길 두께. up = 솟는 높이(m), w = 가장자리에서 꼭대기까지의 폭
const RELIEF=[[{...pec,chest:1},.0095,.036],...abs.map((r,i)=>[r,i<3?.0075:.005,.018]),[oblique,.0035,.03],[lat,.007,.04],[trap,.0055,.035],[erect,.006,.02],[infra,.005,.025],[glute,.007,.05],[fdelt,.007],[sdelt,.007,.018],[rdelt,.007],
  [bi,.0085,.026],[triL,.007],[triM,.007],[brach,.005,.016],[flex,.0045,.02],[ext,.0045,.02],[rf,.008,.026],[vl,.008,.034],[vm,.0095,.026],[add,.003,.04],[hamL,.007,.03],[hamM,.007,.03],[gasL,.007,.026],[gasM,.008,.028],[sol,.003,.02],[tib,.0035,.018],
  ...[0,1,2,3].map(i=>{const y=1.285-.034*i,x=.128+.004*i;return[{side:1,nz:-.55,pts:[[x-.022,y-.004],[x+.004,y+.012],[x+.026,y+.012],[x+.026,y],[x,y-.008],[x-.014,y-.014]]},.0035,.009]})].map(([r,up,w])=>({...r,up,w}));
