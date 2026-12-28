import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {gear,pad} from './gear.js';
import {Body,V} from './body.js';
import {EX as E0} from './exercises.js';import * as mine from './ex_1rir.js';
const EX={...E0,...mine};
// 매트한 흑백. 그림자·반사 없음. 배경은 앱 화면 색 그대로.
const LOOK={black:{bg:'#000000',skin:'#8b8c92',primary:'#ffffff',secondary:'#c2c3c8',steel:'#96979c',frame:'#48484d',rub:'#5a5a60',pad:'#36363b',mat:'#1d1d20',cable:'#6a6a6f'},white:{bg:'#ffffff',skin:'#cfd0d5',primary:'#0b0b0c',secondary:'#86878d',steel:'#a9aab0',frame:'#d9dade',rub:'#b4b5bb',pad:'#e4e5e9',mat:'#f0f0f3',cable:'#a0a1a7'}};
const COL={...LOOK.black,glow:0};const {M}=await import('./gear.js');for(const m of Object.values(M)){m.metalness=0;m.roughness=1}
const W=540,H=540;
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(W,H);document.body.style.margin=0;document.body.append(r.domElement);
r.toneMapping=THREE.NoToneMapping;
const sc=new THREE.Scene();sc.background=new THREE.Color(COL.bg);
sc.add(new THREE.HemisphereLight(0xffffff,0x8a8a8a,2.1));const key=new THREE.DirectionalLight(0xffffff,1.25);key.position.set(2.2,4.2,3);sc.add(key);
const cam=new THREE.PerspectiveCamera(26,W/H,.1,50);
const body=new Body(await(await fetch("/src/body.json")).json(),COL);sc.add(body.group);
let cur=null,stage=new THREE.Group();sc.add(stage);
window.load=n=>{stage.clear();body.floor=null;body.pads=null;cur=EX[n];cur.props={};for(const k of cur.gear||[]){const g=gear[k.split(':')[0]](cur.opts?.[k]);cur.props[k]=g;stage.add(g)}
  const ps=(typeof cur.pads=='function'?cur.pads(body):cur.pads||[]).map(pad);ps.forEach(g=>stage.add(g));if(cur.extra)stage.add(...cur.extra(body));
  body.pads=ps.filter((g,i)=>1).map(g=>g.clamp);body.highlight(cur.primary,cur.secondary);return cur.duration};
window.look=n=>{const c=LOOK[n];sc.background.set(c.bg);for(const k in M)M[k].color.set(c[k]);for(const m of[body.mat,body.head.material]){m.color.set(c.skin);m.roughness=1;m.clearcoat=0;m.metalness=0;m.specularIntensity=0}if(body.u){body.u.uP.value.set(c.primary);body.u.uS.value.set(c.secondary)}else{body.colors.primary=c.primary;body.colors.secondary=c.secondary}};
window.again=()=>r.render(sc,cam);
window.list=()=>Object.entries(EX).filter(([k])=>k!='rest').map(([k,e])=>({key:k,slug:e.name,fedb:e.fedb,es:e.es,en:e.en,primary:e.primary,secondary:e.secondary,duration:e.duration,still:e.still}));
window.draw=(t,view)=>{const info=cur.pose(body,t,cur.props);body.update();const c=view?{...cur.camera,...view}:cur.camera;cam.fov=c.fov||26;cam.updateProjectionMatrix();const a=c.az*Math.PI/180,e=c.el*Math.PI/180,g=V(...c.at);cam.position.set(g.x+c.d*Math.sin(a)*Math.cos(e),g.y+c.d*Math.sin(e),g.z+c.d*Math.cos(a)*Math.cos(e));cam.lookAt(g);r.render(sc,cam);
  return JSON.parse(JSON.stringify({...info,minY:body.bbox.min.y,minZ:body.bbox.min.z,maxZ:body.bbox.max.z},(k,v)=>typeof v=='number'?+v.toFixed(3):v))};
window.K={body,THREE,cam,sc,cur:()=>cur};window.ready=true;
