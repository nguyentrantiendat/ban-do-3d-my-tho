// Dựng vạch kẻ đường chuẩn QCVN 41:2019 từ đồ thị đường:
// - Vạch tim vàng đôi/đơn (đoạn liền gần giao lộ, đứt đoạn ở giữa)
// - Vạch chia làn trắng đứt & vạch biên làn xe máy
// - Cắt gọn trước nút giao và bỏ qua đoạn nằm trên mặt cầu Rạch Miễu
// node tools/build_roads.mjs   (đọc public/data/graph.json, bridges.json, medians.json → ghi public/data/roadmarks.json)
import fs from 'node:fs';
const g=JSON.parse(fs.readFileSync('public/data/graph.json','utf8'));
const br=JSON.parse(fs.readFileSync('public/data/bridges.json','utf8'));
const md=JSON.parse(fs.readFileSync('public/data/medians.json','utf8'));
const ownMed=new Set(md.e||[]);
// Bề rộng mặt nhựa theo cấp đường, trùng với life-worker.js & engine-open.js
const W=[12,10,9,7.5,6.5,4.8,4.6,4.4,3.8,5,3.6,2.4,2.4,2,2.6,4];
const KX=111320*Math.cos(10.36*Math.PI/180),KY=110600;
const n=g.nodes.length/2,NX=new Float64Array(n),NY=new Float64Array(n);
for(let i=0;i<n;i++){NX[i]=106+g.nodes[i*2]/1e6;NY[i]=10+g.nodes[i*2+1]/1e6}
const mx=l=>(l-106.35)*KX,my=l=>(l-10.36)*KY;

// Mặt cầu Rạch Miễu nằm trên cao: không vẽ vạch dưới đất ở đó
const deck=[];
for(const f of br.features)if(f.properties.k==='deck'){
  const c=f.geometry.coordinates[0];
  deck.push([mx((c[0][0]+c[2][0])/2),my((c[0][1]+c[2][1])/2)]);
}
const onDeck=(x,y)=>deck.some(d=>Math.abs(d[0]-x)<14&&Math.abs(d[1]-y)<14&&Math.hypot(d[0]-x,d[1]-y)<12);

// Bậc nút: tính các cạnh cho xe (bỏ hẻm nội bộ nhỏ/đi bộ) để lối vào nhà không cắt vạch
const adj=Array.from({length:n},()=>[]);
g.edges.forEach((e,i)=>{if(e[3]<=7&&(e[4]&3)){adj[e[0]].push(i);if(e[0]!==e[1])adj[e[1]].push(i)}});
const isJunc=(node,self)=>{
  const o=adj[node].filter(i=>i!==self);
  if(o.length<2)return 0;
  // Nút giao thực sự: có ít nhất 1 nhánh lớn hoặc >=3 nhánh tổng
  return Math.max(...o.map(i=>W[g.edges[i][3]]))/2+1.6;
};

const sliceLine=(pts,cum,s0,s1)=>{
  const at=s=>{
    let k=1;while(k<cum.length-1&&cum[k]<s)k++;
    const t=(s-cum[k-1])/((cum[k]-cum[k-1])||1);
    return[pts[k-1][0]+(pts[k][0]-pts[k-1][0])*t,pts[k-1][1]+(pts[k][1]-pts[k-1][1])*t];
  };
  const line=[at(s0)];
  for(let k=1;k<pts.length-1;k++)if(cum[k]>s0&&cum[k]<s1)line.push(pts[k]);
  line.push(at(s1));
  return line.map(p=>[+p[0].toFixed(6),+p[1].toFixed(6)]);
};

const out=[];let drop=0;
g.edges.forEach((e,i)=>{
  const c=e[3];
  if(c>4||!(e[4]&3))return;
  const two=(e[4]&24)===24?1:0;
  const hasMed=ownMed.has(i)?1:0;
  const pts=[[NX[e[0]],NY[e[0]]]];
  for(let j=6;j<e.length;j+=2)pts.push([106+e[j]/1e6,10+e[j+1]/1e6]);
  pts.push([NX[e[1]],NY[e[1]]]);
  const m=pts.map(p=>[mx(p[0]),my(p[1])]);
  // Bỏ cạnh nằm trên mặt cầu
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
  if(L-a-b<4)return;
  const mainCoords=sliceLine(pts,cum,a,L-b);
  out.push({
    type:'Feature',
    properties:{c,w:W[c],t:two,m:hasMed,k:'main'},
    geometry:{type:'LineString',coordinates:mainCoords}
  });
  // Đoạn vạch vàng liền dài 10 m trước giao lộ trên đường thương mại 2 chiều (QCVN 41:2019)
  if(two&&c===3&&L-a-b>26){
    if(a>0)out.push({type:'Feature',properties:{c,w:W[c],t:1,m:0,k:'app'},geometry:{type:'LineString',coordinates:sliceLine(pts,cum,a,a+10)}});
    if(b>0)out.push({type:'Feature',properties:{c,w:W[c],t:1,m:0,k:'app'},geometry:{type:'LineString',coordinates:sliceLine(pts,cum,L-b-10,L-b)}});
  }
});

const s=JSON.stringify({type:'FeatureCollection',features:out});
fs.writeFileSync('public/data/roadmarks.json',s);
console.log('roadmarks',out.length,'đoạn,',drop,'đoạn trên cầu bỏ qua,',Math.round(s.length/1024),'KB');
