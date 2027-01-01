// Giảm nhẹ mô hình người, xe, thú cưng cho phố 3D: bớt tam giác, chỉ giữ ảnh màu WebP nhỏ, lượng tử hóa tọa độ.
// Cài công cụ một lần: npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp three-mesh-bvh
// Chạy: node tools/optimize_street_models.mjs <thư mục có nv/, xe/, oto/> public/models/pho
import fs from 'node:fs';import path from 'node:path';
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTTextureWebP} from '@gltf-transform/extensions';
import {dequantize,prune,dedup,quantize,resample} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';
import {BufferGeometry,BufferAttribute,Vector3,Triangle,Ray,DoubleSide} from 'three';import {MeshBVH} from 'three-mesh-bvh';
const [src,out]=process.argv.slice(2);await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
// Ảnh của Meshy gồm nhiều mảnh nhỏ trên nền đen: tô lan màu ra nền để khi thu nhỏ không lem đốm đen
async function bleed(d){
  for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const T=p.getMaterial()?.getBaseColorTexture();if(!T)continue;
    const {data,info:{width:w,height:h}}=await sharp(Buffer.from(T.getImage())).removeAlpha().raw().toBuffer({resolveWithObject:true}),uv=p.getAttribute('TEXCOORD_0'),I=p.getIndices(),on=new Uint8Array(w*h);
    for(let t=0;t<I.getCount();t+=3){const[a,b,c]=[0,1,2].map(k=>{const q=uv.getElement(I.getScalar(t+k),[]);return[q[0]*w-.5,q[1]*h-.5]}),D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(!D)continue;
      for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));y<=Math.min(h-1,Math.max(a[1],b[1],c[1]));y++)for(let x=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));x<=Math.min(w-1,Math.max(a[0],b[0],c[0]));x++){
        const u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/D,v=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/D;if(u>=0&&v>=0&&u+v<=1)on[y*w+x]=1}}
    let q=[];for(let i=0;i<w*h;i++)if(on[i])q.push(i);
    while(q.length){const n=[];for(const i of q){const x=i%w;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<w*h&&!on[j]){on[j]=1;data.copy(data,j*3,i*3,i*3+3);n.push(j)}}q=n}
    T.setImage(await sharp(data,{raw:{width:w,height:h,channels:3}}).png().toBuffer()).setMimeType('image/png')}
}
// Người, xe: gộp đỉnh theo vị trí rồi giảm lưới, sau đó nướng lại ảnh màu từ bề mặt gốc (mỗi tam giác một ô trong ảnh mới)
// vo: vật có vỏ hai lớp (ô tô) thì chiếu tia từ ngoài vào để không lấy nhầm màu mặt trong
async function run(from,to,goal,vo){
  const d=await io.read(from),PX=1024;for(const a of d.getRoot().listAnimations())if(a.getName()==='chay')a.dispose(); // phố không có người chạy bộ
  await d.transform(dequantize());await bleed(d);const p=d.getRoot().listMeshes()[0].listPrimitives()[0],mt=p.getMaterial(),T=mt.getBaseColorTexture();
  const {data,info:{width:w,height:h}}=await sharp(Buffer.from(T.getImage())).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const pos=p.getAttribute('POSITION'),uv=p.getAttribute('TEXCOORD_0').getArray(),ix=Uint32Array.from(p.getIndices().getArray()),P0=Float32Array.from(pos.getArray()),m=new Map,rep=[],I=new Uint32Array(ix.length);
  const g=new BufferGeometry;g.setAttribute('position',new BufferAttribute(P0,3));g.setIndex(new BufferAttribute(ix.slice(),1));g.computeBoundingBox();const e=g.boundingBox.getSize(new Vector3).length()*1e-5;
  ix.forEach((v,i)=>{const k=[0,1,2].map(c=>Math.round(P0[v*3+c]/e)).join();let j=m.get(k);if(j===undefined){j=rep.length;m.set(k,j);rep.push(v)}I[i]=j});
  const P=new Float32Array(rep.flatMap(v=>[P0[v*3],P0[v*3+1],P0[v*3+2]])),[S]=MeshoptSimplifier.simplify(I,P,3,goal*3,.05),n=S.length/3;
  const bvh=new MeshBVH(g),nc=Math.ceil(Math.sqrt(n/2)),c=Math.floor(PX/nc),img=Buffer.alloc(PX*PX*3),UV=new Float32Array(S.length*2),hit={},q=new Vector3,A=[0,1,2].map(()=>new Vector3),B=[0,1,2].map(()=>new Vector3),bc=new Vector3,N=new Vector3,ray=new Ray,far=e*1e5*.012;
  for(let t=0;t<n;t++){const cell=t>>1,up=t&1,ox=cell%nc*c,oy=Math.floor(cell/nc)*c,L=c-5,K=up?[[c-1.5,c-1.5],[c-1.5-L,c-1.5],[c-1.5,c-1.5-L]]:[[1.5,1.5],[1.5+L,1.5],[1.5,1.5+L]];
    K.forEach((k,i)=>{UV[(t*3+i)*2]=(ox+k[0])/PX;UV[(t*3+i)*2+1]=(oy+k[1])/PX;A[i].fromArray(P,S[t*3+i]*3)});Triangle.getNormal(A[0],A[1],A[2],N);
    for(let y=0;y<c;y++)for(let x=0;x<c;x++){if((x+y>=c-1)!==!!up)continue;let u=(x+.5-K[0][0])/L*(up?-1:1),v=(y+.5-K[0][1])/L*(up?-1:1);u=Math.max(0,u);v=Math.max(0,v);const s=u+v;if(s>1){u/=s;v/=s}
      q.set(0,0,0).addScaledVector(A[0],1-u-v).addScaledVector(A[1],u).addScaledVector(A[2],v);let H=null;if(vo){ray.origin.copy(q).addScaledVector(N,far);ray.direction.copy(N).negate();H=bvh.raycastFirst(ray,DoubleSide);if(H&&H.distance>far*2)H=null}if(H){hit.point=H.point;hit.faceIndex=H.faceIndex}else bvh.closestPointToPoint(q,hit);const V=[0,1,2].map(k=>g.index.array[hit.faceIndex*3+k]);V.forEach((v,k)=>B[k].fromArray(P0,v*3));
      Triangle.getBarycoord(hit.point,B[0],B[1],B[2],bc)??bc.set(1,0,0);const W=bc.toArray(),U=[0,1].map(k=>W[0]*uv[V[0]*2+k]+W[1]*uv[V[1]*2+k]+W[2]*uv[V[2]*2+k]),sx=Math.min(w-1,Math.max(0,Math.floor(U[0]*w))),sy=Math.min(h-1,Math.max(0,Math.floor(U[1]*h)));data.copy(img,((oy+y)*PX+ox+x)*3,(sy*w+sx)*3,(sy*w+sx)*3+3)}}
  const buf=d.getRoot().listBuffers()[0],acc=(type,arr)=>d.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  for(const s of p.listSemantics()){const a=p.getAttribute(s);if(!/^(POSITION|JOINTS_0|WEIGHTS_0)$/.test(s)){p.setAttribute(s,null);continue}const k=a.getElementSize(),src=a.getArray(),o=new src.constructor(S.length*k);S.forEach((v,i)=>{for(let j=0;j<k;j++)o[i*k+j]=src[rep[v]*k+j]});p.setAttribute(s,acc(a.getType(),o).setNormalized(a.getNormalized()))}
  p.setAttribute('TEXCOORD_0',acc('VEC2',UV)).setIndices(acc('SCALAR',Uint16Array.from({length:S.length},(_,i)=>i)));
  T.setImage(await sharp(img,{raw:{width:PX,height:PX,channels:3}}).webp({quality:82}).toBuffer()).setMimeType('image/webp');d.createExtension(EXTTextureWebP).setRequired(true);
  mt.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
  await d.transform(resample(),prune(),dedup(),quantize());for(const x of d.getRoot().listExtensionsUsed())if(x.extensionName==='EXT_meshopt_compression')x.dispose();
  fs.mkdirSync(path.dirname(to),{recursive:true});await io.write(to,d);console.log(path.relative(out,to),n,'tam giác',Math.round(fs.statSync(to).size/1024)+' KB');
}
// Thú cưng rất nhỏ trên màn hình: bỏ ảnh, lấy màu ngay tại đỉnh để gộp được đỉnh và giảm sâu
async function pet(from,to,goal){
  const d=await io.read(from),p=d.getRoot().listMeshes()[0].listPrimitives()[0],T=p.getMaterial().getBaseColorTexture();
  const {data,info}=await sharp(Buffer.from(T.getImage())).resize(512,512).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const pos=p.getAttribute('POSITION'),uv=p.getAttribute('TEXCOORD_0'),ix=p.getIndices(),id=new Map,P=[],C=[],K=[],I=[];
  for(let i=0;i<ix.getCount();i++){const v=ix.getScalar(i),a=pos.getElement(v,[]),t=uv.getElement(v,[]),k=a.map(x=>x.toFixed(4)).join();
    let j=id.get(k);if(j===undefined){j=id.size;id.set(k,j);P.push(...a);C.push(0,0,0);K.push(0)}
    const w=x=>Math.min(511,Math.max(0,Math.floor((x-Math.floor(x))*512))),q=(w(t[1])*512+w(t[0]))*info.channels;for(let c=0;c<3;c++)C[j*3+c]+=data[q+c]/255;K[j]++;I.push(j)}
  K.forEach((n,j)=>{for(let c=0;c<3;c++)C[j*3+c]/=n});
  const [ni]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I),new Float32Array(P),3,new Float32Array(C),3,[.6,.6,.6],null,goal*3,.1);
  const m=new Map,oP=[],oC=[],oI=[];for(const v of ni){let j=m.get(v);if(j===undefined){j=m.size;m.set(v,j);oP.push(...P.slice(v*3,v*3+3));oC.push(...C.slice(v*3,v*3+3).map(x=>Math.round(x*255)),255)}oI.push(j)}
  const o=new Document,b=o.createBuffer(),A=(t,a)=>o.createAccessor().setType(t).setArray(a).setBuffer(b),pr=o.createPrimitive().setAttribute('POSITION',A('VEC3',new Float32Array(oP))).setAttribute('COLOR_0',A('VEC4',new Uint8Array(oC)).setNormalized(true)).setIndices(A('SCALAR',new Uint16Array(oI)));
  o.createScene().addChild(o.createNode().setMesh(o.createMesh().addPrimitive(pr)));fs.mkdirSync(path.dirname(to),{recursive:true});await io.write(to,o);
  console.log(path.relative(out,to),oI.length/3,'tam giác',m.size,'đỉnh',Math.round(fs.statSync(to).size/1024)+' KB');
}
const ls=d=>!fs.existsSync(path.join(src,d))?[]:fs.readdirSync(path.join(src,d)).filter(f=>f.endsWith('.glb')).sort();
for(const f of ls('nv'))f.startsWith('pet-')?await pet(path.join(src,'nv',f),path.join(out,'thu',f.slice(4)),5000):await run(path.join(src,'nv',f),path.join(out,'nguoi',f),3500);
for(const f of ls('xe'))if(f!=='xe-scooter-dien.glb')await run(path.join(src,'xe',f),path.join(out,'xe',f.slice(3)),5000);
for(const f of ls('oto'))await run(path.join(src,'oto',f),path.join(out,'oto',f),6000,true);
