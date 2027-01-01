// Dựng vạch kẻ đường chuẩn QCVN 41:2019 đã tính sẵn offset (không cần line-offset lúc chạy -> cực nhẹ GPU!)
// node tools/build_roads.mjs   (đọc public/data/graph.json, bridges.json → ghi public/data/roadmarks.json)
import fs from 'node:fs';
const g=JSON.parse(fs.readFileSync('public/data/graph.json','utf8'));
const br=JSON.parse(fs.readFileSync('public/data/bridges.json','utf8'));
// Bề rộng mặt nhựa (m) khớp 100% với 5 nhóm lớp đường trong engine-open.js & life-worker.js
const W=[9.6,9.6,9.6,8.2,6.4,4.0,4.0,4.0,3.2,2.4,2.4,2.4,2.4,2.4,2.4,3.2];
const KX=111320*Math.cos(10.36*Math.PI/180),KY=110600;
const n=g.nodes.length/2,NX=new Float64Array(n),NY=new Float64Array(n);
for(let i=0;i<n;i++){NX[i]=106+g.nodes[i*2]/1e6;NY[i]=10+g.nodes[i*2+1]/1e6}
const mx=l=>(l-106.35)*KX,my=l=>(l-10.36)*KY;
const toLL=(x,y)=>[+(x/KX+106.35).toFixed(6),+(y/KY+10.36).toFixed(6)];

// Mặt cầu Rạch Miễu nằm trên cao: bỏ vạch mặt đất ở đó
const deck=[];
for(const f of br.features)if(f.properties.k==='deck'){
  const c=f.geometry.coordinates[0];
  deck.push([mx((c[0][0]+c[2][0])/2),my((c[0][1]+c[2][1])/2)]);
}
const onDeck=(x,y)=>deck.some(d=>Math.abs(d[0]-x)<14&&Math.abs(d[1]-y)<14&&Math.hypot(d[0]-x,d[1]-y)<12);

// Bậc nút cho các đường xe chạy chính (bỏ hẻm nội bộ nhỏ để lối vào nhà không cắt vạch)
const adj=Array.from({length:n},()=>[]);
g.edges.forEach((e,i)=>{if(e[3]<=7&&(e[4]&3)){adj[e[0]].push(i);if(e[0]!==e[1])adj[e[1]].push(i)}});
const isJunc=(node,self)=>{
  const o=adj[node].filter(i=>i!==self);
  if(o.length<2)return 0;
  return Math.max(...o.map(i=>W[g.edges[i][3]]))/2+1.4;
};

// Cắt đoạn theo chiều dài (tọa độ mét)
const sliceM=(m,cum,s0,s1)=>{
  const at=s=>{
    let k=1;while(k<cum.length-1&&cum[k]<s)k++;
    const t=(s-cum[k-1])/((cum[k]-cum[k-1])||1);
    return[m[k-1][0]+(m[k][0]-m[k-1][0])*t,m[k-1][1]+(m[k][1]-m[k-1][1])*t];
  };
  const r=[at(s0)];
  for(let k=1;k<m.length-1;k++)if(cum[k]>s0&&cum[k]<s1)r.push(m[k]);
  r.push(at(s1));
  return r;
};

// Dịch song song đoạn tuyến theo mét (giới hạn miter tránh gai góc nhọn)
const offsetLine=(pts,off)=>{
  if(!off)return pts.map(p=>toLL(p[0],p[1]));
  const res=[];
  for(let i=0;i<pts.length;i++){
    let nx=0,ny=0;
    if(i>0){
      const dx=pts[i][0]-pts[i-1][0],dy=pts[i][1]-pts[i-1][1],l=Math.hypot(dx,dy)||1;
      nx+=-dy/l;ny+=dx/l;
    }
    if(i<pts.length-1){
      const dx=pts[i+1][0]-pts[i][0],dy=pts[i+1][1]-pts[i][1],l=Math.hypot(dx,dy)||1;
      nx+=-dy/l;ny+=dx/l;
    }
    const l=Math.hypot(nx,ny)||1;
    // Chia theo cos(theta/2) có chặn tối đa 1.6 lần để góc bo mịn
    const scale=i>0&&i<pts.length-1?Math.min(1.6,2/Math.max(l,1.25)):1;
    res.push(toLL(pts[i][0]+nx/l*off*scale,pts[i][1]+ny/l*off*scale));
  }
  return res;
};

const out=[];let drop=0;
const pushF=(k,coords)=>{if(coords.length>=2)out.push({type:'Feature',properties:{k},geometry:{type:'LineString',coordinates:coords}})};

g.edges.forEach((e,i)=>{
  const c=e[3];
  if(c>4||!(e[4]&3))return;
  const two=(e[4]&24)===24?1:0;
  const pts=[[NX[e[0]],NY[e[0]]]];
  for(let j=6;j<e.length;j+=2)pts.push([106+e[j]/1e6,10+e[j+1]/1e6]);
  pts.push([NX[e[1]],NY[e[1]]]);
  // Chỉ giữ đường trong phạm vi đô thị 5 phường Mỹ Tho (giảm dung lượng & tải CPU)
  const midP=pts[pts.length>>1];
  if(midP[0]<106.28||midP[0]>106.425||midP[1]<10.315||midP[1]>10.41)return;
  const m=pts.map(p=>[mx(p[0]),my(p[1])]);
  for(let k=1;k<m.length;k++){
    const l=Math.hypot(m[k][0]-m[k-1][0],m[k][1]-m[k-1][1]),s=Math.max(1,Math.ceil(l/5));
    for(let q=0;q<=s;q++){
      const t=q/s;
      if(onDeck(m[k-1][0]+(m[k][0]-m[k-1][0])*t,m[k-1][1]+(m[k][1]-m[k-1][1])*t)){drop++;return}
    }
  }
  const cum=[0];
  for(let k=1;k<m.length;k++)cum.push(cum[k-1]+Math.hypot(m[k][0]-m[k-1][0],m[k][1]-m[k-1][1]));
  const L=cum.at(-1),a=isJunc(e[0],i),b=isJunc(e[1],i);
  if(L-a-b<4.5)return;
  const seg=sliceM(m,cum,a,L-b),w=W[c];
  // 1. Vạch biên làn xe máy trắng liền trên đường chính & thương mại (c <= 3)
  if(c<=3){
    const eo=w/2-0.48;
    pushF('wht',offsetLine(seg,eo));
    pushF('wht',offsetLine(seg,-eo));
  }
  // 2. Vạch tim vàng & vạch chia làn trắng đứt
  if(two){
    if(c<=2){
      // Đại lộ / quốc lộ 2 chiều: vạch vàng đôi liền + 2 vạch chia làn trắng đứt
      pushF('yel',offsetLine(seg,0.16));
      pushF('yel',offsetLine(seg,-0.16));
      if(w>=9){
        pushF('wht-d',offsetLine(seg,w/4));
        pushF('wht-d',offsetLine(seg,-w/4));
      }
    }else{
      // Đường thương mại / phố 2 chiều: vạch vàng đứt ở giữa + vàng liền 9 m trước giao lộ
      if(c===3&&L-a-b>24){
        const sA=a>0?a+9:a,sB=b>0?L-b-9:L-b;
        if(a>0)pushF('yel',offsetLine(sliceM(m,cum,a,sA),0));
        if(b>0)pushF('yel',offsetLine(sliceM(m,cum,sB,L-b),0));
        if(sB-sA>4)pushF('yel-d',offsetLine(sliceM(m,cum,sA,sB),0));
      }else{
        pushF('yel-d',offsetLine(seg,0));
      }
    }
  }else{
    // Nhánh đường 1 chiều (Hùng Vương, 30/4...): vạch chia làn trắng đứt ở giữa
    pushF('wht-d',offsetLine(seg,0));
  }
});

const s=JSON.stringify({type:'FeatureCollection',features:out});
fs.writeFileSync('public/data/roadmarks.json',s);
console.log('roadmarks',out.length,'nét (0 line-offset),',drop,'đoạn cầu bỏ qua,',Math.round(s.length/1024),'KB');
