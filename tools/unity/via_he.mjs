// Vỉa hè nhô cao có bó vỉa: lấy dải hai bên đường trừ đi lòng mọi con đường khác, kéo lưng hè tới sát tường nhà.
// Đường không có vỉa hè trong ảnh thật (he = 0) thì để phẳng.
export const CAO=.15;const G=12;
const phia=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const dt=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const nguoc=p=>dt(p)<0?p.slice().reverse():p;
// cắt đa giác lồi p theo nửa mặt phẳng bên trái (giu=1) hoặc bên phải (giu=-1) của a->b
const nua=(p,a,b,giu)=>{const r=[],n=p.length,l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let i=0;i<n;i++){const u=p[i],v=p[(i+1)%n],s=phia(a,b,u)/l*giu,t=phia(a,b,v)/l*giu;if(s>=-1e-6)r.push(u);if(s>1e-6&&t<-1e-6||s<-1e-6&&t>1e-6){const k=s/(s-t);r.push([u[0]+(v[0]-u[0])*k,u[1]+(v[1]-u[1])*k])}}return r.length>2&&Math.abs(dt(r))>.004?r:null};
const tru=(A,B)=>{const ra=[];let c=A;for(let i=0;i<B.length&&c;i++){const a=B[i],b=B[(i+1)%B.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-4)continue;const n=nua(c,a,b,-1);if(n)ra.push(n);c=nua(c,a,b,1)}return c?ra:[A]};
const trongLoi=(p,x,y)=>{for(let i=0;i<p.length;i++)if(phia(p[i],p[(i+1)%p.length],[x,y])<0)return false;return true};
const luoi=()=>{const L=new Map,hop=p=>{const X=p.map(q=>q[0]),Y=p.map(q=>q[1]);return[Math.min(...X),Math.max(...X),Math.min(...Y),Math.max(...Y)]};
  return{them(o){const[a,b,c,d]=o.h=hop(o.p);for(let i=Math.floor(a/G);i<=Math.floor(b/G);i++)for(let j=Math.floor(c/G);j<=Math.floor(d/G);j++){const k=i+'_'+j;(L.get(k)??L.set(k,[]).get(k)).push(o)}},
    gan(p){const[a,b,c,d]=hop(p),s=new Set;for(let i=Math.floor(a/G);i<=Math.floor(b/G);i++)for(let j=Math.floor(c/G);j<=Math.floor(d/G);j++)for(const o of L.get(i+'_'+j)||[])if(o.h[0]<b&&o.h[1]>a&&o.h[2]<d&&o.h[3]>c)s.add(o);return s},
    co(x,y){for(const o of L.get(Math.floor(x/G)+'_'+Math.floor(y/G))||[])if(trongLoi(o.p,x,y))return o;return null}}};
export function dungHe({M,that,g,RW,RH,trong,CHOI,laNuoc}){
  const{C,chan,phap}=that,{E,P,N,own}=g,duong=luoi(),he=luoi(),tho=[],div=new Set(own),ne=E.length/7,wid=new Map,hn=new Map;
  const tron=(x,y,r)=>Array.from({length:16},(_,k)=>[x+Math.cos(k/16*6.28319)*r,y+Math.sin(k/16*6.28319)*r]);
  for(let e=0;e<ne;e++){const c=E[e*7+2],st=E[e*7+4],ct=E[e*7+5],h=RW(e)/2;if(ct<2||c>8)continue;const q=[];for(let k=0;k<ct;k++)q.push(P.slice((st+k)*4,(st+k)*4+4));if(!q.some(a=>trong(a[0],a[1])))continue;
    const r=RH(e),K=C[e].K,cao=q.some(a=>a[2]>.3);for(const[v,a]of[[E[e*7],q[0]],[E[e*7+1],q[ct-1]]])if(a[2]<.05){wid.set(v,Math.max(wid.get(v)||0,h));const t=hn.get(v)??hn.set(v,{r:9,m:0,w:0}).get(v);if(r>0&&!cao){t.r=Math.min(t.r,r);t.m=K.mat;t.w=Math.max(t.w,h)}else if(c<7)t.r=Math.min(t.r,0)}
    const n=q.map((_,k)=>{const d=phap(q,k);if(!k||k===ct-1)return d;const b=q[k+1],a=q[k],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,m=Math.min(1.6,1/Math.max(.5,(-(b[1]-a[1])*d[0]+(b[0]-a[0])*d[1])/l));return[d[0]*m,d[1]*m]}),D=(k,o)=>[q[k][0]+n[k][0]*o,q[k][1]+n[k][1]*o];
    for(let k=0;k+1<ct;k++)duong.them({p:nguoc([D(k,h),D(k,-h),D(k+1,-h),D(k+1,h)])});
    if(!r||cao)continue;const half=(E[e*7+3]&24)!==24&&c<6&&div.has(e),out=E[e*7+3]&8?1:-1;
    for(const s of[-1,1]){const R=half&&s===out?[...q].map(()=>.3):q.map((_,k)=>{for(let t=Math.max(.6,r-.6);t<r+2.6;t+=.2){const a=D(k,(h+t)*s);if(chan(a[0],a[1]))return laNuoc(a[0],a[1])?Math.max(.4,t-.3):t+.25}return r});
      for(let k=0;k+1<ct;k++){const A=q[k],B=q[k+1],l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(l<.02)continue;const ux=(B[0]-A[0])/l,uy=(B[1]-A[1])/l;tho.push({p:nguoc([D(k,h*s),D(k+1,h*s),D(k+1,(h+R[k+1])*s),D(k,(h+R[k])*s)]),m:K.mat,uv:(x,y)=>[h+Math.max(0,Math.abs((x-A[0])*-uy+(y-A[1])*ux)-h)+.25,A[3]+(x-A[0])*ux+(y-A[1])*uy,h]})}}}
  for(const[v,w]of wid){const x=N[v*2],y=N[v*2+1];duong.them({p:tron(x,y,w)});const t=hn.get(v);if(t.r>.1&&t.r<9)tho.push({p:tron(x,y,t.w+t.r),m:t.m,uv:(a,b)=>[50+a-x,b-y+50,1]})}
  for(const p of g.pave)for(let i=0;i+7<p.length;i+=4){const Q=(i,o)=>[p[i]+p[i+2]*o,p[i+1]+p[i+3]*o],a=Q(i,-.4),l=i/2;tho.push({p:nguoc([a,Q(i,9),Q(i+4,9),Q(i+4,-.4)]),m:1,uv:(x,y)=>[(x-a[0])*p[i+2]+(y-a[1])*p[i+3]+1,l+(x-a[0])*-p[i+3]+(y-a[1])*p[i+2],0]})}
  const xong=[];for(const o of tho){if(!o.p.some(a=>trong(a[0],a[1]))||Math.abs(dt(o.p))<.01)continue;let ds=[o.p];for(const L of[duong,he])for(const b of L.gan(o.p)){ds=ds.flatMap(p=>tru(p,b.p));if(!ds.length)break}for(const p of ds){const m={p,m:o.m,uv:o.uv};he.them(m);xong.push(m)}}
  // mặt đứng bó vỉa và nẹp đá rộng 20 cm
  const k=M.kit(),da=[.70,.69,.655],lung=[.6,.59,.56];let so=0;
  for(const{p}of xong)for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.02)continue;const ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,nx=uy,ny=-ux,n=Math.max(1,Math.ceil(l/.5)),loai=[];
    for(let j=0;j<n;j++){const t=(j+.5)/n*l,x=a[0]+ux*t+nx*.05,y=a[1]+uy*t+ny*.05;loai.push(he.co(x,y)?0:duong.co(x,y)?2:chan(x,y)?0:1)}
    for(let j=0;j<n;){let z=j;while(z<n&&loai[z]===loai[j])z++;const t=loai[j];if(t){const A=j/n*l,B=z/n*l,q=(s,o,h)=>[a[0]+ux*s+nx*o,a[1]+uy*s+ny*o,h];k.quad(q(A,0,0),q(B,0,0),q(B,0,CAO+.004),q(A,0,CAO+.004),t===2?da:lung);if(t===2)k.quad(q(A,0,CAO+.004),q(B,0,CAO+.004),q(B,-.2,CAO+.004),q(A,-.2,CAO+.004),da);so++}j=z}}
  const cao=(x,y)=>he.co(x,y)?CAO:0,w=(CHOI[1]-CHOI[0])*2,h=(CHOI[3]-CHOI[2])*2,b=Buffer.alloc(Math.ceil(w*h/8));for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(he.co(CHOI[0]+(i+.5)/2,CHOI[2]+(j+.5)/2)){const n=j*w+i;b[n>>3]|=1<<(n&7)}
  return{cao,da:k.done(),bit:b.toString('base64'),so:[tho.length,xong.length,so],
    mat(l){for(const{p,m,uv}of xong){const v=p.map(a=>{const u=uv(a[0],a[1]);return[a[0],a[1],CAO,u[0],u[1],u[2],0,0,m,0,0,1,1,1,1]});for(let i=1;i+1<p.length;i++){const t=[v[0],v[i],v[i+1]];l.them(t,t)}}l.xong()}}}
