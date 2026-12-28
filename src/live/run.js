// 장면을 실제로 돌리는 곳. 보통은 워커 안에서 돌아 화면 조작을 막지 않고, 안 되는 기기에서는 본 화면에서 돈다.
import {make} from './scene.js';import data from './body.json';import views from './views.json';
export function run(canvas,tell){
  const S=make(canvas,data);let v=null,dur=1,t=0,last=0,on=false,theme='',size=0,seq=0,fresh=false,half=false,odd=false,id='';
  const next=typeof requestAnimationFrame==='function'?requestAnimationFrame:f=>setTimeout(()=>f(performance.now()),16);
  const tick=now=>{if(!on)return;next(tick);odd=!odd;if(half&&odd&&!fresh)return;const dt=Math.min(.05,(now-last)/1000);last=now;if(!fresh)t=(t+dt)%dur;S.pose(t);S.draw();if(fresh){S.look(theme);S.draw();fresh=false;tell({seq})}};
  return m=>{
    if(m.id){const q=views[m.id];if(!q)return tell({seq:m.seq,none:true});if(m.id!==id){id=m.id;v=q;dur=S.load(q[0]);S.view(q.slice(1,4));t=q[4]}else t=q[4];
      if(m.theme!==theme){theme=m.theme;S.look(theme)}if(m.size!==size){size=m.size;S.size(size)}seq=m.seq;half=m.half;fresh=true}
    if(m.on!==undefined&&m.on!==on){on=m.on;if(on){last=performance.now();next(tick)}}};
}
