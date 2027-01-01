// Lan can bờ sông: đi theo đường bờ nước thật, chỉ dựng nơi có đường chạy gần, chừa chỗ cầu và đường băng qua.
// rails() chạy ở luồng riêng, trả về [x,y,...] theo dm (cùng kiểu với hàng rào), rail() dựng hình một đoạn.
const STEP=2,OFF=.55;
export function rails(water,{E,P,RW}){
  const C=20,H=new Map;
  for(let e=0;e<E.length/7;e++){const c=E[e*7+2],st=E[e*7+4];if(c>12)continue;for(let k=0;k<E[e*7+5]-1;k++){const a=(st+k)*4,b=a+4;for(let i=Math.floor((Math.min(P[a],P[b])-18)/C);i<=Math.floor((Math.max(P[a],P[b])+18)/C);i++)for(let j=Math.floor((Math.min(P[a+1],P[b+1])-18)/C);j<=Math.floor((Math.max(P[a+1],P[b+1])+18)/C);j++){const q=i*1e5+j;(H.get(q)??H.set(q,[]).get(q)).push(a,c,RW[e]/2)}}}
  // cách mép đường gần nhất; đường phố tính trong 16 m, lối nhỏ trong 7 m
  const need=(x,y)=>{let near=0;const l=H.get(Math.floor(x/C)*1e5+Math.floor(y/C));if(!l)return 0;for(let i=0;i<l.length;i+=3){const a=l[i],c=l[i+1],ax=P[a],ay=P[a+1],vx=P[a+4]-ax,vy=P[a+5]-ay,t=Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy||1))),d=Math.hypot(ax+vx*t-x,ay+vy*t-y)-l[i+2];if(d<.45)return 0;if(P[a+2]<1.5){if(c<6&&d<9)near=2;else if(d<(c<8?16:7))near=near||1}}return near};
  const out=[],pave=[];
  for(const poly of water)poly.forEach((r,ri)=>{const n=r.length/2,p=[];for(let i=0;i<n;i++)p.push([r[i*2]/10,r[i*2+1]/10]);
    if(Math.hypot(p[0][0]-p[n-1][0],p[0][1]-p[n-1][1])>.05)p.push(p[0]);
    let A=0;for(let i=1;i<p.length;i++)A+=p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1];
    const sd=(A>0?1:-1)*(ri?-1:1); // phía đất: bên phải chiều đi nếu là vòng ngoài ngược chiều kim đồng hồ
    let run=[],pv=[];const endP=()=>{if(pv.length>3)pave.push(pv.flat());pv=[]},end=()=>{if(run.length>3)out.push(run);run=[];endP()};
    for(let i=1;i<p.length;i++){const[ax,ay]=p[i-1],[bx,by]=p[i],l=Math.hypot(bx-ax,by-ay);if(l<.05)continue;const u=(bx-ax)/l,v=(by-ay)/l,m=Math.max(1,Math.round(l/STEP));
      for(let k=0;k<m;k++){const t=(k+.5)/m*l,x=ax+u*t+v*OFF*sd,y=ay+v*t-u*OFF*sd;const w=need(x,y);if(w)run.push([x,y]);else end();if(w>1)pv.push([x,y,v*sd,-u*sd]);else endP()}}
    end()});
  // bỏ điểm thẳng hàng cho gọn
  // pave: [x,y,hướng vào đất] mỗi 2 m, để lát gạch từ lan can tới đường
  return{pave,rail:out.map(q=>{const o=[q[0]];for(let i=1;i<q.length-1;i++){const a=o[o.length-1],b=q[i],c=q[i+1],d=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/(Math.hypot(c[0]-a[0],c[1]-a[1])||1);if(d>.12||Math.hypot(c[0]-a[0],c[1]-a[1])>40)o.push(b)}o.push(q[q.length-1]);return o.flatMap(([x,y])=>[Math.round(x*10),Math.round(y*10)])})};
}
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255),BE='#5fa9a6',STEEL=hex('#74bcb8'),CURB=hex('#b9b4a9');
// bệ bê tông thấp, trụ thép cách 3,2 m, hai ống ngang, sơn xanh ngọc như bờ kè đường Trưng Trắc (tối ưu nhẹ 55% đa giác)
export function rail(k,q){for(let i=0;i+3<q.length;i+=2){
  const x=q[i]/10,y=q[i+1]/10,X=q[i+2]/10-x,Y=q[i+3]/10-y,l=Math.hypot(X,Y);if(l<.2)continue;const u=X/l,v=Y/l,at=(s,z,o)=>[x+u*s-v*o,y+v*s+u*o,z];
  for(const o of[-.14,.14])k.quad(at(0,0,o),at(l,0,o),at(l,.24,o),at(0,.24,o),CURB);
  k.quad(at(0,.24,-.14),at(l,.24,-.14),at(l,.24,.14),at(0,.24,.14),CURB);
  const n=Math.max(1,Math.round(l/3.2));for(let j=0;j<=(i+5<q.length?n-1:n);j++){const[a,b]=at(j*l/n,0,0);k.box(a,b,.64,.10,.10,.88,BE)}
  for(const z of[.62,1.05]){for(const o of[-.03,.03])k.quad(at(0,z-.03,o),at(l,z-.03,o),at(l,z+.03,o),at(0,z+.03,o),STEEL);k.quad(at(0,z+.03,-.03),at(l,z+.03,-.03),at(l,z+.03,.03),at(0,z+.03,.03),STEEL)}
}}
