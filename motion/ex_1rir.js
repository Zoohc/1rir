// 1RIR 이 더한 동작: 원 세트에 없는 것만
import {V,rot,lerp,X,Y,Z,R,SIDES,sg,rep,T,TD,n3,mix,jp,body,dirs,stand,hipFrom,feet,legDir,legTo,ballFoot,grip,flatHand,arc,overhead,dumb,benchLegs} from './lib.js';
import {rod,box,M} from './gear.js';
import {pulldown} from './ex_pull.js';
import {leg_ext} from './ex_legs.js';
import {chest_tbar} from './ex_eighth.js';
import {rev_pec} from './ex_ninth.js';
const up=V(0,1,0),fw=V(0,0,1),dn=V(0,-1,0),G=.012;
const crossed=(b,s,g)=>flatHand(b,s,b.world('spine01',V(-g*.10,1.36+(g>0?.02:0),.165+(g>0?.02:0))),n3(-g*.9,.42,.12),dirs(b).fw.clone().negate(),n3(g*.7,-.8,.35));
const thighHand=(b,s)=>{const g=sg(s),H=jp(b,'upperleg01.'+s),K=jp(b,'lowerleg01.'+s),at=mix(H,K,.62).add(V(g*.01,.085,0));return flatHand(b,s,at,n3(-g*.12,-.05,1),dn,n3(g*.9,-.2,-.4))};
export const m_one_pulldown={...pulldown,name:'one_arm_pulldown',primary:['lats'],secondary:['biceps'],gear:['handle','tower','cable'],camera:{az:150,el:6,d:5.7,at:[0,1.06,.16]},
  pose(b,t,P){const p=rep(t,this.tempo),i={};body(b,V(0,.555,0),-14,{spine:0,neck:6,headq:4,side:lerp(-13,11,p),shrug:lerp(7,-6,p),scap:lerp(0,12,p)});benchLegs(b,i,{z:.40,x:.17});
    const hi=V(-.30,overhead(b,'R',-.30,.12)-.01,.12),lo=b.world('spine01',V(-.26,1.33,.17)),at=mix(hi,lo,p);grip(b,'R',at,Z,V(1,0,0),n3(-.75,-.75,.05));thighHand(b,'L');dumb(P.handle,at,Z);P.cable.set(at.clone().add(V(0,.03,0)),P.tower.pulley);return{p,...i}}};
export const m_kelso={...chest_tbar,name:'kelso_shrug',primary:['traps'],secondary:['reardelt'],da:3.6};
export const m_reverse_nordic={name:'reverse_nordic',tempo:[2.2,.3,1.5,.4],duration:4.4,primary:['quads'],secondary:[],gear:['mat'],camera:{az:74,el:6,d:5.0,at:[0,.62,-.12]},
  pose(b,t){b.floor=G;const p=rep(t,this.tempo),i={},a=lerp(0,-56,p),u=Y.clone().applyQuaternion(rot(X,a)),f=Z.clone().applyQuaternion(rot(X,a)),L=b.leg.L,knee=V(0,.062,.20),hip=knee.clone().addScaledVector(u,L.a*.998);
    body(b,hip,a,{spine:0,neck:lerp(0,8,p),headq:lerp(0,8,p),scap:-2,shrug:-2});for(const s of SIDES){const g=sg(s),H=jp(b,'upperleg01.'+s),K=V(g*.12,.062,.20);legDir(b,s,K.sub(H).normalize(),n3(0,.02,-1),60,{pole:f})}for(const s of SIDES)crossed(b,s,sg(s));return{p,...i}}};
export const m_sissy={name:'sissy_squat',tempo:[2.1,.3,1.5,.4],duration:4.3,primary:['quads'],secondary:[],camera:{az:70,el:6,d:5.2,at:[0,.86,.02]},
  extra(){return[rod(V(-.42,.02,.10),V(-.42,1.85,.10),.024,M.frame),box(.30,.04,.30,M.frame,-.42,.02,.10)]},
  pose(b,t){b.floor=.001;const p=rep(t,this.tempo),i={},L=b.leg.L,pitch=lerp(2,42,p),sh=lerp(3,60,p)*R,back=lerp(0,-42,p),ball=V(0,.028,.10),q=rot(X,pitch),br=V(L.A.x,.028,L.A.z+.125),A=ball.clone().add(L.A.clone().sub(br).applyQuaternion(q));A.x=0;
    const K=A.clone().add(V(0,Math.cos(sh)*L.b,Math.sin(sh)*L.b)),u=Y.clone().applyQuaternion(rot(X,back)),hip=K.clone().addScaledVector(u,L.a*.997);body(b,hip,back,{spine:0,neck:lerp(0,8,p),headq:lerp(0,8,p),shrug:-3,scap:2});
    for(const s of SIDES){const g=sg(s);ballFoot(b,s,V(g*.10,.028,.10),pitch,n3(g*.05,.1,1))}crossed(b,'L',1);grip(b,'R',V(-.42,1.05,.10),up,V(1,0,0),n3(-.8,-.6,-.4));return{p,...i}}};
export const m_spanish={name:'spanish_squat',tempo:TD,duration:4,primary:['quads'],secondary:['glutes'],gear:['dumbbell'],camera:{az:62,el:7,d:5.4,at:[0,.82,.20]},
  extra(){this.bd=[0,1,2].map(()=>rod(V(),V(0,1,0),.013,M.rub));return[rod(V(0,.02,1.05),V(0,1.55,1.05),.035,M.frame),box(.5,.04,.4,M.frame,0,.02,1.05),...this.bd]},
  pose(b,t,P){const p=rep(t,this.tempo),i={};body(b,hipFrom(b,{shin:lerp(0,-3,p),knee:lerp(4,88,p),az:.02}),lerp(1,9,p),{spine:-2,neck:lerp(1,-2,p),headq:0,scap:8,shrug:-3});feet(b,{ax:.13,z:.02,yaw:8,info:i});
    const k=s=>jp(b,'lowerleg01.'+s).add(V(sg(s)*.055,-.03,-.045));this.bd[0].set(k('L'),k('R'));this.bd[1].set(k('L'),V(.03,.47,1.03));this.bd[2].set(k('R'),V(-.03,.47,1.03));
    const c=b.world('spine01',V(0,1.22,.25)),U=dirs(b).up,F=dirs(b).fw;dumb(P.dumbbell,c,U);for(const s of SIDES){const g=sg(s);flatHand(b,s,c.clone().addScaledVector(U,.035).addScaledVector(X,g*.045).addScaledVector(F,-.01),n3(-g*.75,.15,.6).addScaledVector(U,.2),U,n3(g,-.8,-.2))}return{p,...i}}};
export const m_cable_leg={name:'cable_leg_ext',tempo:[1.2,.4,1.9,.3],duration:3.8,primary:['quads'],secondary:[],gear:['tower','cable'],opts:{tower:{z:1.30,y:.16,reach:.22,h:2.0}},camera:{az:58,el:8,d:5.6,at:[0,.80,-.20]},
  pads:[{o:V(0,.555,.0),u:Z,n:up,len:.62,w:.38,legs:[-.34,.30],clampTo:.24}],extra(){this.cuff=rod(V(),V(0,1,0),.058,M.rub);return[this.cuff]},
  pose(b,t,P){const p=rep(t,this.tempo),i={},fl=lerp(100,8,p);body(b,V(0,.645,0),-6,{spine:0,neck:3,headq:3});P.tower.rotation.y=Math.PI;const a=fl*R;let r=legDir(b,'R',n3(-.03,-.02,1),V(0,-Math.sin(a),Math.cos(a)),6,{pole:up});const c=r.ankle.clone().sub(r.knee).normalize(),q=r.ankle.clone().addScaledVector(c,-.05);this.cuff.set(q.clone().addScaledVector(c,-.03),q.clone().addScaledVector(c,.03));P.cable.set(q,V(0,P.tower.pulley.y,-P.tower.pulley.z));P.tower.position.x=0;
    const s='L';legDir(b,s,n3(.05,-.03,1),V(0,-Math.sin(100*R),Math.cos(100*R)),6,{pole:up});for(const s of SIDES){const g=sg(s);flatHand(b,s,V(g*.17,.575,-.16),n3(g*.35,-.1,1),dn,n3(g*.6,0,-1))}return{p,...i}}};
export const m_one_rev={...rev_pec,name:'reverse_pec_deck',secondary:[],pose(b,t){const p=rep(t,this.tempo),r=rev_pec.pose.call(this,b,t);const s='L',f=(b1,a)=>{const g=1,fa=a-15*R;return arc(b1,s,V(g*Math.sin(a),-.05,Math.cos(a)),V(g*Math.sin(fa),-.02,Math.cos(fa)),up,V(-g*Math.cos(fa),0,Math.sin(fa)),{pole:V(1,-.4,-.3)})};
    const h=f(b,10*R),l=this.lv[0],A=V(.21,1.68,.10),O=V(h.at.x,1.68,h.at.z),e=O.clone().sub(A).normalize().multiplyScalar(.05);l.o.set(A,O.clone().add(e));l.d.set(O.clone().add(e),h.at.clone().add(e).add(V(0,.09,0)));l.h.set(h.at.clone().add(V(0,.10,0)),h.at.clone().add(V(0,-.07,0)));return r}};
export const m_wrist={name:'wrist_curl',tempo:T,duration:4,primary:['forearm'],secondary:[],gear:['bar_small'],pads:[{o:V(0,.455,-.02),u:Z,n:up,len:.40,w:.34,legs:[-.3,.3]}],camera:{az:52,el:12,d:4.0,at:[0,.66,.18]},
  pose(b,t,P){const p=rep(t,this.tempo),i={};body(b,V(0,.545,-.02),36,{spine:6,neck:-6,headq:-4,scap:-8,shrug:-2});benchLegs(b,i,{z:.38,x:.17,yaw:4});const c=V(),phi=lerp(-52,48,p)*R,A=b.arm;for(const s of SIDES){const g=sg(s),K=jp(b,'lowerleg01.'+s),W=V(g*.155,K.y+.10,K.z+.05),d=V(0,Math.sin(phi),Math.cos(phi)),hq=b.handQ(s,d,V(0,Math.cos(phi),-Math.sin(phi))),at=W.clone().add(A[s].grip.clone().sub(A[s].W).applyQuaternion(hq));for(let k=0;k<3;k++){const r=b.solveArm(s,at,hq,n3(g*.35,-.6,-1));b.girdle(s,r.elbow.clone().sub(r.sh))}b.solveArm(s,at,hq,n3(g*.35,-.6,-1));c.add(at)}c.multiplyScalar(.5);P.bar_small.position.copy(c);return{p,...i}}};
export const m_one_ext={name:'overhead_db_ext',tempo:TD,duration:4,primary:['triceps'],secondary:[],gear:['dumbbell'],camera:{az:-52,el:6,d:5,at:[0,1.05,0]},
  pose(b,t,P){const p=rep(t,this.tempo),i={};stand(b,{info:i,t:{shrug:2,scap:6}});const ph=lerp(6,128,p)*R,u=n3(-.16,1,.10),r=arc(b,'R',u,n3(-.10+.16*p,Math.cos(ph),-Math.sin(ph)),n3(.35,.2*p,1),V(1,0,0),{pole:n3(-.2,.3,1)});dumb(P.dumbbell,r.at,n3(.35,.2*p,1));const g=1;flatHand(b,'L',b.world('root',V(.172,1.035,.015)),V(-.25,-.62,.74),V(-1,0,-.25),n3(1,.1,-.55));return{p,...i}}};
