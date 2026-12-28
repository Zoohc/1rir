// 사람 한 명과 기구를 그리는 장면. 앱(워커)과 정지 그림 굽기가 같은 코드를 쓴다.
import * as THREE from 'three';
import {gear,pad,M} from './gear.js';
import {Body,V} from './body.js';
import {EX as E0} from './exercises.js';import * as mine from './ex_1rir.js';
export const EX={...E0,...mine};
// 기구가 얼굴과 가슴을 가리던 각도만 고친다
EX.lever_press={...EX.lever_press,camera:{...EX.lever_press.camera,az:24,el:9}};
// 매트한 흑백. 반사 없이 큰 빛 하나와 옅은 그림자로 입체만 남긴다. 배경은 앱 화면 색 그대로.
const LOOK={black:{bg:'#000000',skin:'#96979d',primary:'#e4e4e8',secondary:'#bfc0c6',steel:'#a9aab0',frame:'#5b5c63',rub:'#66676d',pad:'#434349',mat:'#26262a',cable:'#77777d',sky:1.25,ground:'#3a3a3e',key:2.5,rim:.9},
  white:{bg:'#ffffff',skin:'#d3d4d9',primary:'#29292e',secondary:'#8b8c93',steel:'#b4b5bb',frame:'#d5d6db',rub:'#b4b5bb',pad:'#dfe0e5',mat:'#ececf0',cable:'#a0a1a7',sky:2.05,ground:'#a9a9b0',key:1.75,rim:.3}};
// 자극 부위만 색으로
LOOK['black-c']={...LOOK.black,primary:'#ff4d2a',secondary:'#d3907d'};LOOK['white-c']={...LOOK.white,primary:'#ff4d2a',secondary:'#f2b19f'};
for(const k in M)M[k]=new THREE.MeshLambertMaterial();
export function make(canvas,data,clear=false){
  const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:clear,preserveDrawingBuffer:clear,powerPreference:'low-power'});r.setPixelRatio(1);r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;
  const sc=new THREE.Scene();if(!clear)sc.background=new THREE.Color();const hemi=new THREE.HemisphereLight(0xffffff,0x444444,1),key=new THREE.DirectionalLight(0xffffff,2),rim=new THREE.DirectionalLight(0xffffff,1);
  key.castShadow=true;key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-1.5,right:1.5,top:1.6,bottom:-1.5,near:.5,far:9});key.shadow.radius=3;key.shadow.bias=-.0006;key.shadow.normalBias=.02;sc.add(hemi,key,key.target,rim,rim.target);
  const cam=new THREE.PerspectiveCamera(26,1,.1,50),stage=new THREE.Group(),body=new Body(data,{...LOOK.black,glow:0});sc.add(body.group,stage);let cur=null;
  const free=()=>stage.traverse(o=>o.geometry?.dispose());
  return{r,sc,cam,body,THREE,cur:()=>cur,
    size(n){r.setSize(n,n,false)},
    look(n){const c=LOOK[n];sc.background?.set(c.bg);for(const k in M)M[k].color.set(c[k]);for(const m of[body.mat,body.head.material])m.color.set(c.skin);if(body.u){body.u.uP.value.set(c.primary);body.u.uS.value.set(c.secondary)}body.colors.primary=c.primary;body.colors.secondary=c.secondary;hemi.intensity=c.sky;hemi.groundColor.set(c.ground);key.intensity=c.key;rim.intensity=c.rim},
    load(n){free();stage.clear();body.floor=null;body.pads=null;cur=EX[n];cur.props={};for(const k of cur.gear||[]){const g=gear[k.split(':')[0]](cur.opts?.[k]);cur.props[k]=g;stage.add(g)}
      const ps=(typeof cur.pads=='function'?cur.pads(body):cur.pads||[]).map(pad);ps.forEach(g=>stage.add(g));if(cur.extra)stage.add(...cur.extra(body));body.pads=ps.map(g=>g.clamp);body.highlight(cur.primary,cur.secondary);return cur.duration},
    view(v){if(v)cam.setViewOffset(540,540,v[0],v[1],v[2],v[2]);else cam.clearViewOffset()},
    pose(t){const info=cur.pose(body,t,cur.props);body.update();const c=cur.camera;cam.fov=c.fov||26;cam.updateProjectionMatrix();const a=c.az*Math.PI/180,e=c.el*Math.PI/180,g=V(...c.at);cam.position.set(g.x+c.d*Math.sin(a)*Math.cos(e),g.y+c.d*Math.sin(e),g.z+c.d*Math.cos(a)*Math.cos(e));cam.lookAt(g);
      // 빛은 늘 카메라 왼쪽 위에서. 어느 각도의 운동이든 같은 느낌으로 보인다
      const L=(k,az,el)=>{const A=a+az,E=el;k.position.set(g.x+4.5*Math.sin(A)*Math.cos(E),g.y+4.5*Math.sin(E),g.z+4.5*Math.cos(A)*Math.cos(E));k.target.position.copy(g)};L(key,-.75,.85);L(rim,2.5,.5);return info},
    draw(){r.render(sc,cam)}};
}
