// Kiểm tra bộ tìm đường: node tools/test_router.mjs
import fs from 'node:fs';import * as esbuild from 'esbuild';
globalThis.fetch=async u=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('public'+u.split('?')[0]))});
const o=await esbuild.build({entryPoints:['web/router.js'],bundle:true,format:'esm',write:false,define:{__V__:'"t"'}});
const{route}=await import('data:text/javascript;base64,'+Buffer.from(o.outputFiles[0].text).toString('base64'));
const P=JSON.parse(fs.readFileSync('public/data/places.json')),f=n=>{const p=P.find(p=>p[1]===n);return[p[2],p[3]]};
for(const m of['moto','car','foot']){let bad=0,ms=0,mx=0,det=[];const N=200;
  for(let i=0;i<N;i++){const a=P[(i*7919)%P.length],b=P[(i*104729+31)%P.length],t=performance.now();
    try{const r=(await route([a[2],a[3]],[b[2],b[3]],m))[0],s=111000*Math.hypot(a[3]-b[3],(a[2]-b[2])*.984);let j=0;for(let k=1;k<r.path.length;k++)j=Math.max(j,111000*Math.hypot(r.path[k][0]-r.path[k-1][0],r.path[k][1]-r.path[k-1][1]));if(s>300)det.push(r.d/s);if(!(r.d>=0)||j>1500)bad++}catch(e){bad++;if(bad<3)console.log(m,a[1],'→',b[1],e.message)}
    const d=performance.now()-t;ms+=d;mx=Math.max(mx,d)}
  det.sort((a,b)=>a-b);console.log(m,'lỗi',bad+'/'+N,'tb',Math.round(ms/N)+'ms','max',Math.round(mx)+'ms','độ vòng trung vị',det[det.length>>1].toFixed(2),'p95',det[Math.floor(det.length*.95)].toFixed(2))}
for(const m of['moto','car']){const r=await route(f('Bến xe Tiền Giang'),f('Chùa Vĩnh Tràng'),m);console.log(m,r.map(x=>[Math.round(x.d),Math.round(x.t/60),x.via]));console.log(r[0].steps.map(s=>`${s.text} (${Math.round(s.d)} m)`).join('\n'))}
const x=(await route(f('Bến xe Tiền Giang'),f('Khu du lịch Thới Sơn'),'moto'))[0];console.log('Thới Sơn',Math.round(x.d),x.steps.map(s=>s.text).join(' | '));
