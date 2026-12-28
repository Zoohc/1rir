// 공유 이미지에 세우는 몸. 그날 쓴 근육을 한꺼번에 켜고 앞과 뒤를 투명한 바탕에 그린다.
import {make,EX} from './scene.js';import data from './body.json';import views from './views.json';
let S=null,cv=null;
/** 운동 그림 이름들 → [앞, 뒤] 캔버스 */
export function figure(motions,look,w,h){
  if(!S){cv=document.createElement('canvas');S=make(cv,data,true)}
  const pri=new Set,sec=new Set;for(const m of motions){const e=EX[views[m]?.[0]];if(!e)continue;e.primary.forEach(k=>pri.add(k));e.secondary.forEach(k=>sec.add(k))}pri.forEach(k=>sec.delete(k));
  S.load('rest');S.view(null);S.r.setSize(w,h,false);S.cam.aspect=w/h;
  const shot=az=>{EX.rest.camera={az,el:9,d:4.75,at:[0,.9,0]};S.look(look);S.pose(0);S.body.highlight([...pri],[...sec]);S.draw();S.look(look);S.draw();const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(cv,0,0);return c};
  return[shot(22),shot(202)];
}
