// Dựng chi tiết đường phố và hẻm theo Street View: mái che, biển hiệu, dù sạp, cột và dây điện, xe dựng lề, hàng cây, chậu kiểng, cục nóng máy lạnh,
// cùng dãy nhà và nhà lồng bờ kênh Bảo Định còn thiếu trong dữ liệu nhà.
const BAT=[['#2f8a6a','#e9ece6'],['#2d62a8','#eef0ee'],['#c23b34','#efe9df'],['#d8b23c','#f0e6c8'],['#8a9096','#c9cbc8'],['#3f9a86','#3f9a86'],['#dcdcd4','#c8c8c0'],['#2f5f9e','#2f5f9e']],DU=['#2f62c4','#3a72cf','#c9382f','#e8e4da','#d9a53a','#2f8f74','#7a3fa0'],THUNG=['#d23a2e','#e0b02c','#2f6fc0','#3b9a55','#e8e6df','#c9824a'],HANG=['#5f9a3c','#d8582e','#e2b84a','#8c2f4a','#d9cfae','#77a83f'];
const bac=(m,t=.34,d=.84)=>{const c=[1,3,5].map(i=>parseInt(m.slice(i,i+2),16)/255),l=c[0]*.3+c[1]*.59+c[2]*.11;return c.map((v,i)=>(v+(l*[1.04,1,.94][i]-v)*t)*d)};
export function dungPho({M,caoHe,that,nhaDs,boNha,g,laNuoc,trong,CHOI,nha,bien,dat,vat,day}){
  let sd=7;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647},chon=a=>a[Math.floor(R()*a.length)];
  const k=M.kit(),kd=M.kit(),thanh=[],va=[],xe=[],{C,chan,phap}=that,nut=[];for(let i=0;i<g.N.length;i+=2)if(trong(g.N[i],g.N[i+1]))nut.push([g.N[i],g.N[i+1],0]);
  for(const d of C)if(d.K&&d.c<8)for(const[v]of[[d.a],[d.b]]){const n=nut.find(q=>q[0]===g.N[v*2]&&q[1]===g.N[v*2+1]);if(n)n[2]=Math.max(n[2],d.w/2)}
  const nga=(x,y,l)=>nut.some(n=>n[2]&&Math.hypot(n[0]-x,n[1]-y)<n[2]+l);
  // lưới tìm đường gần nhất
  const O=25,L=new Map;for(const d of C)if(d.p.length)for(let i=0;i<d.p.length;i++){const q=d.p[i];if(!trong(q[0],q[1]))continue;const a=Math.floor(q[0]/O)+'_'+Math.floor(q[1]/O);(L.get(a)??L.set(a,[]).get(a)).push([d,i])}
  const gan=(x,y,bo)=>{let m=null;const a=Math.floor(x/O),b=Math.floor(y/O);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(const[d,n]of L.get(i+'_'+j)||[]){if(d===bo||d.c>8)continue;for(const z of[n-1,n]){if(z<0||z+1>=d.p.length)continue;const A=d.p[z],B=d.p[z+1],vx=B[0]-A[0],vy=B[1]-A[1],t=Math.max(0,Math.min(1,((x-A[0])*vx+(y-A[1])*vy)/(vx*vx+vy*vy||1))),X=A[0]+vx*t,Y=A[1]+vy*t,q=Math.hypot(X-x,Y-y)-d.w/2;if(!m||q<m.q)m={q,d,x:X,y:Y}}}return m};
  const trenDuong=(x,y,l=0,bo)=>{const m=gan(x,y,bo);return!!m&&m.q<l};

  // ---- dãy nhà phố bờ kênh phía đông Trưng Trắc (Street View: nhà 1–2 tầng cũ, cửa hàng ở dưới)
  const TT=C.filter(d=>d.ten==='Trưng Trắc'),mepDong=y=>{let m=null;for(const d of TT)for(let i=0;i+1<d.p.length;i++){const a=d.p[i],b=d.p[i+1];if((a[1]-y)*(b[1]-y)<=0&&a[1]!==b[1]){const t=(y-a[1])/(b[1]-a[1]);m=a[0]+(b[0]-a[0])*t+d.w/2}}return m},boKenh=(x,y)=>{while(!laNuoc(x,y)&&x<960)x+=.25;return x};
  const moi=[],hop=(p,h,ma,mau)=>{const c=mau,U=(a,u,v,kk)=>[a[0],a[1],a[2],u,v,kk,0,0,0,0,0,...c,1],tg=t=>nha.them(t,t);p.forEach((a,i)=>{const b=p[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]),kk=(i===3?32:0)+ma,v=[U([...a,0],0,0,kk),U([...b,0],l,0,kk),U([...b,h],l,h,kk),U([...a,h],0,h,kk)];tg([v[0],v[1],v[2]]);tg([v[0],v[2],v[3]])});const m=p.map(a=>U([...a,h],a[0],a[1],96+ma));tg([m[0],m[1],m[2]]);tg([m[0],m[2],m[3]])};
  for(let y=146;y<226;){const r=4+R()*1.4,a=mepDong(y)+1.9,b=mepDong(y+r)+1.9,s=Math.min(boKenh(a,y),boKenh(b,y+r))-1.4,sau=Math.min(s-Math.max(a,b),9);if(sau>2.6){const p=[[a,y+.04],[a+sau,y+.04],[b+sau,y+r-.04],[b,y+r-.04]],h=R()<.62?6.7:3.7;hop(p,h,Math.floor(R()*31),[.55+R()*.3,.55+R()*.3,.5+R()*.3]);moi.push({p,h});p.forEach((q,i)=>va.push([...q,...p[(i+1)%4],0]))}y+=r}
  // ---- nhà lồng bờ kênh: mái tôn xanh, cột thép, để trống bốn phía
  {const y0=240,y1=308,n=12,ho=(u,v)=>{const y=y0+(y1-y0)*v,a=mepDong(y)+1.6,b=boKenh(a,y)-1.2;return[a+(Math.min(b,a+17)-a)*u,y]};for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;for(const[u0,z0,u1,z1]of[[-.04,3.7,.5,5.3],[.5,5.3,1.04,3.7]])k.quad([...ho(u0,a),z0],[...ho(u1,a),z1],[...ho(u1,b),z1],[...ho(u0,b),z0],[.47,.66,.57],16)}
    for(let i=0;i<=n;i++)for(const u of[0,.5,1]){const q=ho(u,i/n);k.box(q[0],q[1],u===.5?2.6:1.85,.16,.16,u===.5?5.2:3.7,'#4f5b5a');thanh.push([...q,.15])}
    for(let i=0;i<n;i++)for(const u of[.15,.38,.62,.86]){if(R()<.18)continue;const q=ho(u,(i+.5)/n);sap(q[0],q[1],1.5708,false)}
    for(const v of[0,1])for(let j=0;j<8;j++)if(R()<.7){const a=ho(j/8,v),b=ho((j+1)/8,v),c=j%2?[.9,.9,.88]:[.18,.34,.66];k.quad([...a,2.1],[...b,2.1],[...b,3.9],[...a,3.9],c)}}
  // sạp: bàn, thùng hàng, ghế nhựa đỏ, có thể kèm dù
  function sap(x,y,a,du=true){const D=caoHe(x,y),c=Math.cos(a),s=Math.sin(a),T=(u,v)=>[x+c*u-s*v,y+s*u+c*v],hop1=(u,v,z,lx,ly,lz,m)=>{const e=Math.abs(c)>.7;const q=T(u,v);k.box(q[0],q[1],z+D,e?lx:ly,e?ly:lx,lz,typeof m==='string'?bac(m):m)};
    hop1(0,0,.62,1.5,.8,.06,'#9aa0a0');for(const u of[-.6,.6])hop1(u,0,.3,.06,.6,.6,'#6a6f70');for(let i=0;i<4;i++){const u=-.55+i*.37;hop1(u,0,.74,.33,.62,.2,chon(THUNG));const q=T(u,0);k.ball(q[0],q[1],.84+D,.16,.27,.07,bac(chon(HANG),.3,.8),0,1,.2)}
    if(R()<.6)hop1(-.5,.75,.2,.5,.4,.36,chon(THUNG));if(R()<.5)hop1(.5,.8,.22,.3,.3,.42,'#cf2f28');thanh.push([x,y,.62]);
    if(du){const q=T(0,.1),z=2.25+D,r=1.25+R()*.25,m=chon(DU),m2=R()<.4?'#ece8de':m;k.cone(q[0],q[1],D,.03,2.5,'#c9ccca',5,.03);for(let i=0;i<8;i++){const A=i/8*6.2832+.2,B=(i+1)/8*6.2832+.2,h=i%2?m2:m,cc=bac(h),p=t=>[q[0]+Math.cos(t)*r,q[1]+Math.sin(t)*r,z],e=t=>[q[0]+Math.cos(t)*r,q[1]+Math.sin(t)*r,z-.16];k.tri(p(A),p(B),[q[0],q[1],z+.5],cc);k.quad(e(A),e(B),p(B),p(A),cc)}}}

  // ---- mái che và biển hiệu trước từng căn nhìn ra đường
  const bc=m=>bac(m,.4,.82);let soChe=0,soBien=0;
  const mat=(p,h,i)=>{const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<2.6)return;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,r=gan(mx,my);if(!r||!r.d.K)return;const d=r.d,K=d.K;if(r.q>Math.max(d.he,1)+4||r.q<.2)return;
    let nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;if((r.x-mx)*nx+(r.y-my)*ny<0){nx=-nx;ny=-ny}const g0=((r.x-mx)*nx+(r.y-my)*ny)/Math.hypot(r.x-mx,r.y-my);if(g0<.8)return;if(chan(mx+nx*.8,my+ny*.8))return;
    const m=Math.max(1,Math.round(l/4.2));for(let j=0;j<m;j++){const Q=(t,o,z)=>[a[0]+(b[0]-a[0])*t+nx*o,a[1]+(b[1]-a[1])*t+ny*o,z],t0=(j+.03)/m,t1=(j+.97)/m,coChe=R()<K.che;
      if(coChe){const o=Math.min(K.hem?1:2.3,r.q+.5)*(.75+R()*.25),z=2.85+R()*.2,x=.35+R()*.2,c=chon(BAT),n=Math.max(4,Math.round(l/m/.45));for(let s=0;s<n;s++){const u=t0+(t1-t0)*s/n,v=t0+(t1-t0)*(s+1)/n,q=bc(c[s%2]);k.quad(Q(u,.05,z),Q(v,.05,z),Q(v,o,z-x),Q(u,o,z-x),q);k.quad(Q(u,o,z-x-.22),Q(v,o,z-x-.22),Q(v,o,z-x),Q(u,o,z-x),q)}soChe++}
      if(!K.hem&&h>4.2&&R()<(coChe?.72:.35)){const w=(t1-t0)*l,t=w>4.2?4.2/w:1,c=(t0+t1)/2,e=(t1-t0)/2*t,z=3.12,H=Math.min(1.05,w*t/4),i2=Math.floor(R()*32),U=(i2%4)/4,V=Math.floor(i2/4)/8,A=Q(c-e,.16,z),B=Q(c+e,.16,z),C1=Q(c+e,.22,z+H),D=Q(c-e,.22,z+H),f=(b[0]-a[0])*ny-(b[1]-a[1])*nx<0,u0=f?U+.002:U+.248,u1=f?U+.248:U+.002,v0=1-V-.123,v1=1-V-.002,tao=(q,u,v)=>[...q,u,v,0,0,nx,ny,0,0,1,1,1,1],s=[tao(A,u0,v0),tao(B,u1,v0),tao(C1,u1,v1),tao(D,u0,v1)];for(const z of[[s[0],s[1],s[2]],[s[0],s[2],s[3]]])bien.them(z,z);soBien++}}};
  nhaDs.forEach((p,n)=>{if(!boNha.has(n))p.forEach((_,i)=>mat(p,6,i))});for(const q of moi)mat(q.p,q.h+.6,3);

  // ---- dọc từng đường
  const dd=(d,b,f,le=6)=>{let t=le,i=1;const P=d.p,T=P[P.length-1][3];while(t<T-le+.01){while(i<P.length-1&&P[i][3]<t)i++;const a=P[i-1],c=P[i],u=(t-a[3])/(c[3]-a[3]||1);f(a[0]+(c[0]-a[0])*u,a[1]+(c[1]-a[1])*u,phap(P,i),t,T);t+=b}};
  const cot=[],dayNoi=(a,b,day)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=7,sx=-(b[1]-a[1])/l,sy=(b[0]-a[0])/l;for(const[o,z,w,sag]of day)for(let i=0;i<n;i++){const q=t=>[a[0]+(b[0]-a[0])*t+sx*o,a[1]+(b[1]-a[1])*t+sy*o,z-sag*4*t*(1-t)];const A=q(i/n),B=q((i+1)/n),c=[.1,.105,.11];kd.quad(A,B,[B[0],B[1],B[2]+w],[A[0],A[1],A[2]+w],c);kd.quad([A[0]-sx*w/2,A[1]-sy*w/2,A[2]],[B[0]-sx*w/2,B[1]-sy*w/2,B[2]],[B[0]+sx*w/2,B[1]+sy*w/2,B[2]],[A[0]+sx*w/2,A[1]+sy*w/2,A[2]],c)}};
  const DAY=[[-.55,8.35,.03,.5],[0,8.5,.03,.5],[.55,8.35,.03,.5],[.1,7.5,.045,.7],[-.1,7.2,.04,.8],[.12,6.55,.1,.75],[-.08,6.3,.08,1]];
  for(const d of C){const K=d.K;if(!K||K.giu||!d.p.some(q=>trong(q[0],q[1])))continue;
    if(K.day){const s=(d.ten.length+Math.round(d.p[0][0]))%2&&!PHAI.has(d.ten)?-1:1,ds=[],T=d.p[d.p.length-1][3];if(T>14)dd(d,Math.max(20,(T-16)/Math.max(1,Math.round((T-16)/30))-.01),(x,y,n)=>{const o=d.w/2+(d.he?.5:.15),X=x+n[0]*o*s,Y=y+n[1]*o*s;if(trenDuong(X,Y,.2,d)||chan(X,Y))return;ds.push([X,Y]);k.cone(X,Y,0,.17,8.7,'#a9a69c',8,.1);const c=Math.abs(n[0])>.7;k.box(X,Y,8.3,c?1.3:.09,c?.09:1.3,.1,'#8b8a82');if(R()<.35)k.box(X+n[0]*.25*s*-1,Y+n[1]*.25*s*-1,2.3,.34,.34,.6,'#c9ccca');thanh.push([X,Y,.2])},8);
      for(let i=1;i<ds.length;i++)dayNoi(ds[i-1],ds[i],DAY);if(ds.length){cot.push({q:ds[0],d},{q:ds[ds.length-1],d});
        for(const q of ds)for(let j=0;j<2;j++){const r=gan(q[0],q[1]);if(!r)continue;const ux=r.x-q[0],uy=r.y-q[1],l=Math.hypot(ux,uy)||1,t=(l+d.w/2+d.he+1.2),lech=(R()-.5)*16;dayNoi([q[0],q[1]],[q[0]+ux/l*t-uy/l*lech,q[1]+uy/l*t+ux/l*lech],[[0,5.9+R()*.8,.03,.35]])}}}
    if(K.hang)for(const s of[-1,1])dd(d,3.6,(x,y,n)=>{if(nga(x,y,3.5))return;const r=R(),o=d.w/2+(d.he?.35:-.55),X=x+n[0]*o*s,Y=y+n[1]*o*s;if(chan(X,Y)||trenDuong(X,Y,.1,d))return;const h=Math.atan2(n[1]*s,n[0]*s);if(r<K.hang*.62)sap(X,Y,Math.abs(n[0])>.7?1.5708:0,R()<.75);else if(r<K.hang*.62+.3)for(let i=0;i<2;i++)xe.push([X-n[1]*i*.85,Y+n[0]*i*.85,h+(R()-.5)*.5+(R()<.5?3.1416:0),Math.floor(R()*3)])},5);
    else if(K.che>.35)for(const s of[-1,1])dd(d,7,(x,y,n)=>{if(R()>.4||nga(x,y,4)||!d.he)return;const o=d.w/2+.9,X=x+n[0]*o*s,Y=y+n[1]*o*s;if(chan(X,Y))return;xe.push([X,Y,Math.atan2(n[1]*s,n[0]*s)+(R()-.5)*.4,Math.floor(R()*3)])},6);
  }
  for(let i=0;i<cot.length;i++)for(let j=i+1;j<cot.length;j++){const a=cot[i],b=cot[j],l=Math.hypot(a.q[0]-b.q[0],a.q[1]-b.q[1]);if(a.d!==b.d&&a.d.ten===b.d.ten&&a.d.ten&&l>4&&l<42)dayNoi(a.q,b.q,DAY)}

  // ---- cây: hàng me/sao dọc Lê Lợi, Thủ Khoa Huân; chậu kiểng, tường rào, cục nóng trong hẻm
  const bui=[];for(const d of C){const K=d.K;if(!K?.hem)continue;for(const s of[-1,1]){let truoc=null;dd(d,2.5,(x,y,n)=>{let t=d.w/2-.4;while(t<9&&!chan(x+n[0]*t*s,y+n[1]*t*s))t+=.2;const W=o=>[x+n[0]*o*s,y+n[1]*o*s],r=R();
      if(t<5){if(r<.3&&t>d.w/2){bui.push([...W(t-.3),.16+R()*.1]);const q=W(t-.3);k.cone(q[0],q[1],0,.16,.32,R()<.5?'#9c5a3c':'#6f7476',8,.21)}else if(r<.5){const q=W(t-.22),c=Math.abs(n[0])>.7;k.box(q[0],q[1],3+R()*1.6,c?.34:.85,c?.85:.34,.6,'#d9dad5')}else if(r<.56&&t>d.w/2+.5)xe.push([...W(t-.5),Math.atan2(n[0],-n[1]),Math.floor(R()*3)]);truoc=null}
      else{const q=W(d.w/2+.45);if(trenDuong(q[0],q[1],.6,d)){truoc=null;return}if(truoc){const c=R()<.5?[.78,.77,.71]:[.62,.7,.68],z=1+(d.p.length%3)*.35;for(const o of[-.07,.07])k.quad([truoc[0]+n[0]*o,truoc[1]+n[1]*o,0],[q[0]+n[0]*o,q[1]+n[1]*o,0],[q[0]+n[0]*o,q[1]+n[1]*o,z],[truoc[0]+n[0]*o,truoc[1]+n[1]*o,z],c,18);k.quad([truoc[0]-n[0]*.1,truoc[1]-n[1]*.1,z],[q[0]-n[0]*.1,q[1]-n[1]*.1,z],[q[0]+n[0]*.1,q[1]+n[1]*.1,z],[truoc[0]+n[0]*.1,truoc[1]+n[1]*.1,z],[.7,.69,.64],18);k.box(q[0],q[1],z/2+.05,.24,.24,z+.1,'#c9c6bb');va.push([...truoc,...q,0]);if(r<.4)bui.push([...W(d.w/2+1.3),(.2+R()*.1)])}truoc=q}},4)}}
  nha.xong();bien.xong();dat(vat,k.done(),0,0,0,0);dat(day,kd.done(),0,0,0,0);day.xong();console.log('mái che',soChe,'biển',soBien,'nhà thêm',moi.length,'xe dựng',xe.length,'bụi',bui.length);
  return{va:va.filter(v=>trong(v[0],v[1],CHOI)),thanh:thanh.filter(t=>!trenDuong(t[0],t[1],-1)),do:xe.filter(q=>trong(q[0],q[1],CHOI)),trenDuong,
    cay(l,th){const co=th.map(t=>[t[0],t[1]]);for(const d of C)if(d.K?.cay&&d.he>1)for(const s of[-1,1])dd(d,8.5,(x,y,n)=>{const o=d.w/2+1,X=x+n[0]*o*s,Y=y+n[1]*o*s;if(nga(x,y,7)||chan(X,Y)||co.some(q=>Math.hypot(q[0]-X,q[1]-Y)<5))return;co.push([X,Y]);dat(l,M.tree(0,!trong(X,Y,CHOI)),X,Y,0,R()*6,.62+R()*.16);th.push([X,Y,.2])},6);for(const[x,y,s]of bui)dat(l,M.tree(0,true),x,y,s<.2?.1:-.5*s,R()*6,s)}}}
const PHAI=new Set(['Trưng Trắc']);
