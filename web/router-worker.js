import {route,loadGraph} from './router.js';
onmessage=async({data:{id,a,b,mode,base}})=>{try{const r=a?await route(a,b,mode,base):(await loadGraph(base),null);postMessage({id,r})}catch(e){postMessage({id,error:e.message})}};
