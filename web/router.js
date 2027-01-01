// Tìm đường ngay trong trình duyệt trên mạng đường mở (A*), có xét đường một chiều.
import {metres,I} from './common.js';
const SPEED={ // km/h theo loại đường
 car:{motorway:80,trunk:52,primary:42,secondary:36,tertiary:30,unclassified:24,residential:18,living_street:12,service:12,unknown:15},
 moto:{trunk:42,primary:38,secondary:34,tertiary:30,unclassified:26,residential:22,living_street:15,service:15,track:12,path:9,unknown:15},
 foot:{}};
const BIT={car:1,moto:2,foot:4},CELL=.002;
let G;
export async function loadGraph(base=''){
  if(G)return G;
  const r=await fetch(base+'/data/graph.json?v='+__V__);if(!r.ok)throw Error('Không tải được mạng đường.');
  const d=await r.json(),t=await fetch(base+'/data/pho_that.json?v='+__V__).then(r=>r.ok?r.json():null).catch(()=>null);
  if(t){for(const k in t.n)[d.nodes[k*2],d.nodes[k*2+1]]=t.n[k];for(const k in t.e)d.edges[k]=[...d.edges[k].slice(0,6),...t.e[k].slice(3)]}
  const n=d.nodes.length/2,X=new Float64Array(n),Y=new Float64Array(n);
  for(let i=0;i<n;i++){X[i]=106+d.nodes[2*i]/1e6;Y[i]=10+d.nodes[2*i+1]/1e6}
  const adj=Array.from({length:n},()=>[]),grid=new Map();
  const names=d.names.map(n=>/^(ngã|vòng xoay)/i.test(n)?'':n.replace(/^Đường (?=\p{Lu}|\d)/u,''));
  const E=d.edges.map((e,i)=>{
    const pts=[[X[e[0]],Y[e[0]]]];for(let j=6;j<e.length;j+=2)pts.push([106+e[j]/1e6,10+e[j+1]/1e6]);pts.push([X[e[1]],Y[e[1]]]);
    adj[e[0]].push(i);if(e[1]!==e[0])adj[e[1]].push(i);
    for(let k=1;k<pts.length;k++){const[a,b]=[pts[k-1],pts[k]];
      for(let x=Math.floor(Math.min(a[0],b[0])/CELL);x<=Math.floor(Math.max(a[0],b[0])/CELL);x++)for(let y=Math.floor(Math.min(a[1],b[1])/CELL);y<=Math.floor(Math.max(a[1],b[1])/CELL);y++){
        const key=x*1e6+y;let c=grid.get(key);if(!c)grid.set(key,c=new Set());c.add(i)}}
    return{a:e[0],b:e[1],len:e[2],cls:d.classes[e[3]],fl:e[4],name:names[e[5]],pts}});
  return G={X,Y,adj,E,grid,n};
}
const ways=(e,mode)=>{if(!(e.fl&BIT[mode]))return[0,0];return mode==='foot'?[1,1]:[e.fl&8,e.fl&16]};
// Phần mạng đường vừa đi tới được vừa quay ra được với phương tiện này (loại các đoạn bị cô lập)
const okEdges={};
function usable(mode){
  if(okEdges[mode])return okEdges[mode];
  const reach=(s,dir)=>{const seen=new Uint8Array(G.n),st=[s];seen[s]=1;let c=1;while(st.length){const v=st.pop();for(const i of G.adj[v]){const e=G.E[i],w=ways(e,mode),fw=e.a===v;if(!((fw?dir:!dir)?w[0]:w[1]))continue;const u=fw?e.b:e.a;if(!seen[u]){seen[u]=1;c++;st.push(u)}}}return{seen,c}};
  const near=(x,y)=>{let b=-1,d=1/0;for(let v=0;v<G.n;v++){const k=(G.X[v]-x)**2+(G.Y[v]-y)**2;if(k<d&&G.adj[v].some(i=>['primary','secondary','tertiary'].includes(G.E[i].cls)&&ways(G.E[i],mode)[0])){d=k;b=v}}return b};
  let best=null;for(const[x,y]of[[106.36,10.355],[106.345,10.362],[106.37,10.36]]){const s=near(x,y),f=reach(s,true),r=reach(s,false);if(!best||Math.min(f.c,r.c)>best.c)best={c:Math.min(f.c,r.c),f:f.seen,r:r.seen}}
  return okEdges[mode]=G.E.map(e=>{const w=ways(e,mode),k=v=>best.f[v]&&best.r[v];return!!((w[0]||w[1])&&k(e.a)&&k(e.b))});
}
function snap(p,mode){
  const ok=usable(mode);
  const cx=Math.floor(p[0]/CELL),cy=Math.floor(p[1]/CELL),kx=Math.cos(p[1]*Math.PI/180);let best=null;
  for(let r=0;r<12;r++){
    for(let x=cx-r;x<=cx+r;x++)for(let y=cy-r;y<=cy+r;y++){
      if(Math.max(Math.abs(x-cx),Math.abs(y-cy))!==r)continue;
      for(const i of G.grid.get(x*1e6+y)||[]){if(!ok[i])continue;const e=G.E[i];let run=0;
        for(let k=1;k<e.pts.length;k++){const a=e.pts[k-1],b=e.pts[k],dx=(b[0]-a[0])*kx,dy=b[1]-a[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((p[0]-a[0])*kx*dx+(p[1]-a[1])*dy)/L)):0,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],s=metres(a,b),d=metres(p,q);
          if(!best||d<best.d)best={d,i,at:run+s*t,q,k};run+=s}
        if(best?.i===i)best.total=e.pts.slice(1).reduce((s,q,j)=>s+metres(e.pts[j],q),0)}}
    if(best&&r>0)break}
  if(!best)throw Error('Không có đường nào gần điểm này.');
  return best;
}
class Heap{constructor(){this.a=[]}push(k,v){const a=this.a;let i=a.length;a.push([k,v]);while(i){const p=(i-1)>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}}
 pop(){const a=this.a,t=a[0],l=a.pop();if(a.length){a[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[i][0]<=a[c][0])break;[a[i],a[c]]=[a[c],a[i]];i=c}}return t}get size(){return this.a.length}}
function cut(e,from,to){ // đoạn hình học của cạnh giữa hai vị trí (mét), đảo chiều nếu from>to
  const rev=from>to,[s,t]=rev?[to,from]:[from,to],out=[];let run=0;
  for(let k=1;k<e.pts.length;k++){const a=e.pts[k-1],b=e.pts[k],L=metres(a,b),at=d=>L?[a[0]+(b[0]-a[0])*d/L,a[1]+(b[1]-a[1])*d/L]:a;
    if(run+L>=s&&run<=t){if(!out.length)out.push(at(Math.max(0,s-run)));out.push(at(Math.min(L,t-run)))}run+=L}
  return rev?out.reverse():out;
}
function solve(S,T,mode,pen){
  const V=mode==='foot'?()=>4.6/3.6:e=>(SPEED[mode][e.cls]||10)/3.6,vmax=mode==='foot'?4.6/3.6:Math.max(...Object.values(SPEED[mode]))/3.6;
  const es=G.E[S.i],et=G.E[T.i],ws=ways(es,mode),wt=ways(et,mode),c=(i,l)=>l/V(G.E[i])*(pen?.get(i)||1);
  if(S.i===T.i&&(T.at>=S.at?ws[0]:ws[1]))return[{i:S.i,from:S.at,to:T.at}];
  const g=new Float64Array(G.n).fill(Infinity),prev=new Int32Array(G.n).fill(-1),pe=new Int32Array(G.n).fill(-1),done=new Uint8Array(G.n),H=new Heap;
  const hh=v=>metres([G.X[v],G.Y[v]],T.q)/vmax;
  const seed=(v,l)=>{const k=c(S.i,l);if(k<g[v]){g[v]=k;prev[v]=-1;pe[v]=-1;H.push(k+hh(v),v)}};
  if(ws[0])seed(es.b,S.total-S.at);if(ws[1])seed(es.a,S.at);
  let best=Infinity,end=-1,side=0;
  while(H.size){const[f,v]=H.pop();if(f>=best)break;if(done[v])continue;done[v]=1;
    if(v===et.a&&wt[0]){const k=g[v]+c(T.i,T.at);if(k<best){best=k;end=v;side=0}}
    if(v===et.b&&wt[1]){const k=g[v]+c(T.i,T.total-T.at);if(k<best){best=k;end=v;side=1}}
    for(const i of G.adj[v]){const e=G.E[i],w=ways(e,mode),fw=e.a===v;if(!(fw?w[0]:w[1]))continue;const u=fw?e.b:e.a,k=g[v]+c(i,e.len)+(mode==='foot'?0:1.5);if(k<g[u]){g[u]=k;prev[u]=v;pe[u]=i;H.push(k+hh(u),u)}}}
  if(end<0)return null;
  const out=[{i:T.i,from:side?T.total:0,to:T.at}];let v=end;
  while(pe[v]>=0){const i=pe[v],e=G.E[i],fw=e.b===v&&e.a===prev[v];out.push({i,from:fw?0:1e9,to:fw?1e9:0});v=prev[v]}
  out.push({i:S.i,from:S.at,to:v===es.b&&ws[0]?S.total:0});return out.reverse();
}
const bear=(a,b)=>Math.atan2((b[0]-a[0])*Math.cos(a[1]*Math.PI/180),b[1]-a[1])*180/Math.PI;
const COMPASS=['bắc','đông bắc','đông','đông nam','nam','tây nam','tây','tây bắc'];
function build(legs,mode,S,T){
  const path=[],steps=[];let total=0,time=0,last=null;
  for(const l of legs){const e=G.E[l.i],pts=cut(e,l.from,l.to);if(pts.length<2)continue;
    let d=0;for(let k=1;k<pts.length;k++)d+=metres(pts[k-1],pts[k]);if(d<.5)continue;
    const inB=bear(pts[0],pts.find((p,k)=>k&&metres(pts[0],p)>6)||pts.at(-1)),v=mode==='foot'?4.6/3.6:(SPEED[mode][e.cls]||10)/3.6,rb=!!(e.fl&32);
    const t=last?((inB-last.b+540)%360)-180:0,cur=steps.at(-1),turn=Math.abs(t)>42,changed=e.name&&e.name!==cur?.name;
    if(!cur||(rb!==cur.rb)||(!rb&&((turn&&(e.name!==cur.name||!e.name||Math.abs(t)>70))||(changed&&(cur.name||cur.d>60))))){
      const on=e.name?` ${/^(đường|quốc lộ|cầu|hẻm|tỉnh lộ|phố|đại lộ|tuyến|lộ)/i.test(e.name)?e.name[0].toLowerCase()+e.name.slice(1):'đường '+e.name}`:'';let text,icon;
      if(!cur){text=`Đi về hướng ${COMPASS[Math.round(((inB+360)%360)/45)%8]}${on?` trên${on}`:''}`;icon='straight'}
      else if(rb){text='Đi vào vòng xoay';icon='round'}
      else if(cur.rb){text=`Ra khỏi vòng xoay${on?`, vào${on}`:''}`;icon='straight'}
      else if(Math.abs(t)>155){text=`Quay đầu${on?` vào${on}`:''}`;icon='uturn'}
      else if(turn){icon=t>0?'right':'left';text=`Rẽ ${t>0?'phải':'trái'}${on?` vào${on}`:''}`}
      else{text=on?`Đi tiếp vào${on}`:'Đi thẳng';icon='straight'}
      steps.push({text,icon:I[icon],d:0,name:e.name,rb,at:pts[0]})}
    const s=steps.at(-1);s.d+=d;if(!s.name&&e.name&&!s.rb)s.name=e.name;total+=d;time+=d/v;path.push(...(path.length?pts.slice(1):pts));
    last={b:bear(pts.findLast((p,k)=>k<pts.length-1&&metres(pts.at(-1),p)>6)||pts[0],pts.at(-1))}}
  if(path.length<2)path.push(S.q,T.q);
  steps.push({text:'Đến nơi',icon:I.end,d:0,at:T.q});
  const by={};for(const s of steps)if(s.name)by[s.name]=(by[s.name]||0)+s.d;
  return{path,steps,d:total,t:time*(mode==='foot'?1:1.12),via:Object.entries(by).sort((a,b)=>b[1]-a[1])[0]?.[0]||''};
}
export async function route(from,to,mode,base){
  await loadGraph(base);const S=snap(from,mode),T=snap(to,mode),one=solve(S,T,mode);
  if(!one)throw Error('Không tìm được đường đi giữa hai điểm này. Hãy thử phương tiện khác.');
  const routes=[build(one,mode,S,T)],pen=new Map(one.slice(1,-1).map(l=>[l.i,2.2])),two=solve(S,T,mode,pen);
  if(two){const r=build(two,mode,S,T),same=two.filter(l=>pen.has(l.i)).length/two.length;if(r.t<routes[0].t*1.4&&same<.6)routes.push(r)}
  return routes.sort((a,b)=>a.t-b.t);
}
