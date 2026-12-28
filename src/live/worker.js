import {run} from './run.js';let go;
onmessage=e=>{const m=e.data;try{if(m.canvas)go=run(m.canvas,x=>postMessage(x));else go?.(m)}catch(x){postMessage({fail:String(x)})}};
