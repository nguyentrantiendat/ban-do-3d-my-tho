// Người, xe tay ga, thú cưng dạng mô hình .glb cho phần phố cận cảnh; đã tối ưu tải chọn lọc, VAT 12 khung hình & FrontSide chống giật/lag GPU.
import {InstancedBufferGeometry,InstancedBufferAttribute,BufferAttribute,DataTexture,DynamicDrawUsage,FrontSide,HalfFloatType,DataUtils,Mesh,NearestFilter,NoColorSpace,Quaternion,RGBAFormat,ShaderMaterial,Vector3,AnimationMixer} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

// Bộ chọn lọc gọn nhẹ & đa dạng (giảm từ 37 xuống 16 mô hình -> tiết kiệm ~60% VRAM, băng thông và lệnh vẽ)
const NGUOI={'co-bui-toc':1.68,'trai-hoodie':1.76,'co-la':1.68,'co-cargo':1.68,'trai-phao':1.76,'ao-hong':1.5},HOC='ao-hong-dongphuc';
const XE=['sh','vision','click'],THU={cun:.55,meo:.4};
const OTO={car:[['corolla',4.6],['hatchback-xanh',3.7]],suv:[['hrv',4.4]],truck:[['tai-ngan',5.6]],bus:[['buyt-xanh',9.4]]};
const DAI=Object.fromEntries(Object.values(OTO).flat());
const PEOPLE=Object.keys(NGUOI),PETS=Object.keys(THU);
// Nướng 12 khung hình (giảm một nửa so với 25 -> nướng nhanh gấp đôi, giảm 50% VRAM, vẫn mượt nhờ nội suy GPU)
const DI=6,VAY=3,F_VAY=DI,F_DUNG=DI+VAY,F_NGOI=F_DUNG+1,F_LAI=F_DUNG+2,FRAMES=F_DUNG+3,TW=2048;

const V=`attribute vec4 iA,iB,iC;varying vec3 vW,vN,vC;varying vec2 vUv;varying float vX;
#ifdef PERSON
attribute float aId;uniform sampler2D uVat;uniform float uIds;
vec3 vat(float f,float o){int i=int(aId+.5)+int(f+.5)*int(uIds)*2+int(o)*int(uIds);return texelFetch(uVat,ivec2(i%${TW},i/${TW}),0).xyz;}
#else
attribute vec3 aCol;
#endif
void main(){
#ifdef PERSON
 vec3 p=mix(vat(iB.y,0.),vat(iB.z,0.),iB.w),n=mix(vat(iB.y,1.),vat(iB.z,1.),iB.w);vC=vec3(1.);vX=vat(${F_DUNG}.,0.).z;
#else
 vec3 p=position,n=normal;vC=aCol;vX=0.;
#endif
 p.x+=iC.x;p.z+=iC.y;p.y+=iC.z*p.z;p*=iB.x*iC.w;
 float c=cos(iA.w),s=sin(iA.w);mat2 r=mat2(c,s,-s,c);p.xy=r*p.xy;n.xy=r*n.xy;
 vN=n;vUv=uv;vW=p+iA.xyz;gl_Position=projectionMatrix*vec4(vW,1.);
}`;
// Không đặt discard trong fragment shader để giữ nguyên Early-Z; dùng uniform uRough để dùng chung ĐÚNG 2 chương trình WebGL (không biên dịch lại 16 shader!)
const F=`uniform sampler2D uMap;uniform float uRough,uXanh;varying vec3 vW,vN,vC;varying vec2 vUv;varying float vX;
// uXanh: 1 sơn thân xe, 2 áo và nón tài xế, màu xanh ngọc của hãng xe điện
void main(){vec3 c=texture2D(uMap,vUv).rgb*vC;if(uXanh>.5){float l=dot(c,vec3(.3,.59,.11)),k=uXanh<1.5?smoothstep(.3,.55,l):max(smoothstep(.86,.9,vX)*(1.-smoothstep(1.40,1.43,vX)),smoothstep(1.60,1.63,vX));c=mix(c,vec3(.0,.72,.69)*(.72+.34*l),k);}vec3 m=normalize(vN),o=litPBR(c,m,vW,uRough,1.);
#ifdef PERSON
 o+=sss(c,m,vW,vec3(1.,.42,.26),.6);
#else
 {vec3 V=normalize(vW-uCam);o+=env(reflect(V,m),2.)*uEnvOn*(.03+.35*pow(1.-max(dot(-V,m),0.),4.));}
#endif
 o=tone(o);gl_FragColor=vec4(mix(o,uHor,fogv(distance(vW,uCam))),1.);}`;

function weld(pos){const m=new Map,id=new Float32Array(pos.count),rep=[];for(let i=0;i<pos.count;i++){const k=`${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;let j=m.get(k);if(j===undefined){j=rep.length;m.set(k,j);rep.push(i)}id[i]=j}return{id,rep}}
function normals(P,I,id,n){const N=new Float32Array(n*3);for(let t=0;t<I.length;t+=3){const a=id[I[t]]*3,b=id[I[t+1]]*3,c=id[I[t+2]]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of[a,b,c]){N[k]+=x;N[k+1]+=y;N[k+2]+=z}}
  for(let i=0;i<n*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N}

export function createStreet(scene,vHead,fHead,uniforms,small,blank,redraw,compileObj){
  const loader=new GLTFLoader,sets=new Map,wait=[];let busy=false,q=2,people=0,bikes=0,rP=95,rB=95,nextAt=0,active=false;
  let son=0;const cap=()=>q>1?[42,28]:q?[18,12]:[0,0];

  function make(geo,defs,uni,rough){
    const g=new InstancedBufferGeometry;g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);
    for(const k of['iA','iB','iC']){const a=new InstancedBufferAttribute(new Float32Array(64*4),4);a.setUsage(DynamicDrawUsage);g.setAttribute(k,a)}g.instanceCount=0;
    const m=new Mesh(g,new ShaderMaterial({vertexShader:vHead+V,fragmentShader:fHead+F,uniforms:{...uniforms,...uni,uRough:{value:Number(rough)},uXanh:{value:son}},defines:defs,side:FrontSide}));m.frustumCulled=false;m.visible=false;
    const s={m,g,n:0,ok:!compileObj,a:g.attributes.iA.array,b:g.attributes.iB.array,c:g.attributes.iC.array};
    if(compileObj)compileObj(m).then(()=>{s.ok=true;scene.add(m);redraw()},()=>{s.ok=true;scene.add(m)});
    else scene.add(m);
    return s;
  }
  const put=(s,x,y,z,h,sc,f0,f1,mix,ox,oz,ln,vis)=>{const i=s.n;if(i>=64)return;s.n++;s.a.set([x,y,z,h],i*4);s.b.set([sc,f0,f1,mix],i*4);s.c.set([ox,oz,ln,vis],i*4)};
  const image=m=>{const t=m.material.map;if(t){t.colorSpace=NoColorSpace;t.anisotropy=2;t.needsUpdate=true}return{uMap:{value:t||blank}}};

  function person(gltf,key){
    const root=gltf.scene;let sk;root.traverse(n=>{if(n.isSkinnedMesh)sk=n});const B=n=>sk.skeleton.bones.find(b=>b.name===n);
    const geo=sk.geometry,{id,rep}=weld(geo.attributes.position),n=rep.length,I=geo.index.array,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight;
    const src=rep.map(i=>new Vector3().fromBufferAttribute(geo.attributes.position,i).applyMatrix4(sk.bindMatrix));
    const raw=()=>{root.updateMatrixWorld(true);sk.skeleton.update();const M=sk.skeleton.boneMatrices,P=new Float32Array(n*3);
      for(let j=0;j<n;j++){const v=src[j],i=rep[j];let x=0,y=0,z=0,W=0;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(!w)continue;const o=si.getComponent(i,k)*16;W+=w;x+=w*(M[o]*v.x+M[o+4]*v.y+M[o+8]*v.z+M[o+12]);y+=w*(M[o+1]*v.x+M[o+5]*v.y+M[o+9]*v.z+M[o+13]);z+=w*(M[o+2]*v.x+M[o+6]*v.y+M[o+10]*v.z+M[o+14])}
        P[j*3]=z/W;P[j*3+1]=x/W;P[j*3+2]=y/W}return P};
    const hip=B('Hips'),at=b=>b.getWorldPosition(new Vector3),mixer=new AnimationMixer(root),clip=k=>gltf.animations.find(a=>a.name===k),frames=[];
    const pose=(k,t)=>{mixer.stopAllAction();const c=clip(k),a=mixer.clipAction(c);a.reset().play();mixer.setTime(c.duration*t);return raw()};
    const aim=(b,c,x,y,z)=>{root.updateMatrixWorld(true);const d=at(c).sub(at(b)).normalize(),w=new Quaternion().setFromUnitVectors(d,new Vector3(x,y,z).normalize()).multiply(b.getWorldQuaternion(new Quaternion));b.quaternion.copy(b.parent.getWorldQuaternion(new Quaternion).invert().multiply(w))};
    const stand=pose('dung',0);let lo=1e9,hi=-1e9;for(let i=2;i<stand.length;i+=3){lo=Math.min(lo,stand[i]);hi=Math.max(hi,stand[i])}const s=(NGUOI[key]||1.42)/(hi-lo);
    const add=(P,seat)=>{const h=at(hip);let z0=seat?h.y:1e9;if(!seat)for(let i=2;i<P.length;i+=3)z0=Math.min(z0,P[i]);for(let i=0;i<P.length;i+=3){P[i]=(P[i]-h.z)*s;P[i+1]=(P[i+1]-h.x)*s;P[i+2]=(P[i+2]-z0)*s}frames.push(P)};
    for(let i=0;i<DI;i++)add(pose('di',i/DI));for(let i=0;i<VAY;i++)add(pose('vay',i/VAY));add(pose('dung',0));
    for(const ride of[false,true]){pose('dung',0);for(const[S,k]of[['Left',1],['Right',-1]]){
        aim(B(S+'UpLeg'),B(S+'Leg'),k*(ride?.3:.12),ride?-.3:-.05,1);aim(B(S+'Leg'),B(S+'Foot'),0,-1,ride?-.05:.02);aim(B(S+'Foot'),B(S+'ToeBase'),k*.1,-.15,1);
        if(ride){aim(B(S+'Arm'),B(S+'ForeArm'),k*.35,-1,.55);aim(B(S+'ForeArm'),B(S+'Hand'),k*.02,-.12,1)}else{aim(B(S+'Arm'),B(S+'ForeArm'),k*.2,-1,.2);aim(B(S+'ForeArm'),B(S+'Hand'),-k*.1,-.35,1)}}add(raw(),true)}
    const T=new Uint16Array(TW*Math.ceil(n*2*FRAMES/TW)*4),half=DataUtils.toHalfFloat;
    frames.forEach((P,f)=>{const N=normals(P,I,id,n);for(let j=0;j<n;j++)for(let k=0;k<3;k++){T[(f*2*n+j)*4+k]=half(P[j*3+k]);T[((f*2+1)*n+j)*4+k]=half(N[j*3+k])}});
    const tex=new DataTexture(T,TW,T.length/4/TW,RGBAFormat,HalfFloatType);tex.minFilter=tex.magFilter=NearestFilter;tex.needsUpdate=true;
    const o=make({index:geo.index,attributes:{position:geo.attributes.position,uv:geo.attributes.uv,aId:new BufferAttribute(id,1)}},{PERSON:1},{...image(sk),uVat:{value:tex},uIds:{value:n}},'.82');
    let b=0;const S=frames[F_LAI];for(let i=0;i<S.length;i+=3)if(Math.abs(S[i])<.1&&Math.abs(S[i+1])<.14)b=Math.min(b,S[i+2]);o.sit=Math.min(.2,-b*.75);return o;
  }
  function solid(gltf,kind,key){
    let ms;gltf.scene.updateMatrixWorld(true);gltf.scene.traverse(n=>{if(n.isMesh)ms=n});const g=ms.geometry,p=g.attributes.position,n=p.count,P=new Float32Array(n*3),v=new Vector3;let lo=1e9,hi=-1e9,len=1;
    for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(ms.matrixWorld);kind==='xe'?P.set([v.x,-v.z,v.y],i*3):P.set([v.z,v.x,v.y],i*3);lo=Math.min(lo,v.y);hi=Math.max(hi,v.y)}
    if(kind==='xe'){let a=0;for(let i=0;i<n*3;i+=3)if(P[i+2]>hi-(hi-lo)*.12)a+=P[i];if(a<0)for(let i=0;i<n*3;i+=3){P[i]*=-1;P[i+1]*=-1}}
    if(kind==='oto'){let ax=1e9,bx=-1e9,ay=1e9,by=-1e9;for(let i=0;i<n*3;i+=3){ax=Math.min(ax,P[i]);bx=Math.max(bx,P[i]);ay=Math.min(ay,P[i+1]);by=Math.max(by,P[i+1])}
      if(by-ay>bx-ax)for(let i=0;i<n*3;i+=3){const x=P[i];P[i]=(ay+by)/2-P[i+1];P[i+1]=x-(ax+bx)/2}else for(let i=0;i<n*3;i+=3){P[i]=(ax+bx)/2-P[i];P[i+1]=(ay+by)/2-P[i+1]}len=Math.max(bx-ax,by-ay)}
    const s=kind==='xe'?1:kind==='oto'?DAI[key]/len:THU[key]/(hi-lo);let seat=0;for(let i=0;i<n*3;i+=3){P[i]*=s;P[i+1]*=s;P[i+2]=(P[i+2]-lo)*s;if(P[i]>-.45&&P[i]<-.12&&Math.abs(P[i+1])<.1)seat=Math.max(seat,P[i+2])}
    const pos=new BufferAttribute(P,3),{id,rep}=weld(pos),Q=new Float32Array(rep.length*3);rep.forEach((i,j)=>{for(let k=0;k<3;k++)Q[j*3+k]=P[i*3+k]});const W=normals(Q,g.index.array,id,rep.length),N=new Float32Array(n*3),C=new Float32Array(n*3).fill(1);
    for(let i=0;i<n;i++)for(let k=0;k<3;k++){N[i*3+k]=W[id[i]*3+k];if(g.attributes.color)C[i*3+k]=g.attributes.color.getComponent(i,k)}
    const o=make({index:g.index,attributes:{position:pos,normal:new BufferAttribute(N,3),aCol:new BufferAttribute(C,3),uv:g.attributes.uv||new BufferAttribute(new Float32Array(n*2),2)}},{},image(ms),kind==='thu'?'.9':'.42');o.seat=seat;return o;
  }
  function next(paused){
    const now=performance.now();
    if(busy||!wait.length||paused||now<nextAt)return;
    busy=true;const k=wait.shift(),[kind,key]=k.split('/');
    loader.load(`/models/pho/${k.replace('+x','')}.glb?v=${__V__}`,g=>{busy=false;nextAt=performance.now()+380;son=k.endsWith('+x')?kind==='nguoi'?2:1:0;try{sets.set(k,kind==='nguoi'?person(g,key.replace('+x','')):solid(g,kind,key.replace('+x','')))}catch(e){console.warn('Mô hình phố:',k,e)}redraw()},undefined,()=>{busy=false})
  }
  const get=(k,first)=>{if(!sets.has(k)){sets.set(k,null);first?wait.unshift(k):wait.push(k)}else if(first&&wait.includes(k)){wait.splice(wait.indexOf(k),1);wait.unshift(k)}return sets.get(k)};
  const cam=uniforms.uCam.value,dist=(x,y,z)=>Math.hypot(x-cam.x,y-cam.y,z-cam.z);
  const gan=(o,r)=>o.xanh?Math.max(45,r):r; // xe điện xanh ngọc luôn ưu tiên bản chi tiết
  const who=(r,kid)=>'nguoi/'+(kid?HOC:PEOPLE[r*(q>1?PEOPLE.length:4)|0]),fr=(r,k)=>(r*k)%1;
  const rider=(r,b,x,y,z,h,sc,ln,vis,back)=>{const s=get(r);if(!s)return false;put(s,x,y,z,h,sc,F_LAI,F_LAI,0,-.24-back,b.seat+s.sit,ln,vis);return true};
  const pet=(k,x,y,z,h,sc,ph,vis)=>{const s=get('thu/'+k);if(s)put(s,x,y,z+Math.abs(Math.sin(ph))*.05*sc,h,sc,0,0,0,0,0,0,vis);return!!s};

  return{
    // Chỉ bật mô hình .glb cận cảnh khi zoom >= 17.8 hoặc đang ở chế độ Dạo phố (me); tránh nướng khi đang kéo map (paused)
    begin(level,zoom=18,isMe=false,paused=false){
      q=level;active=isMe||(q>0&&zoom>=17.8);
      const[a,b]=cap(),lim=small?65:95;
      rP=people>a?rP*.95:Math.min(lim,rP*1.01+.1);rB=bikes>b?rB*.95:Math.min(lim,rB*1.01+.1);
      people=bikes=0;for(const s of sets.values())if(s)s.n=0;
      if(active)next(paused&&!isMe);
    },
    person(o,sc,kid){if(!o.me&&(!active||dist(o.x,o.y,o.z)/sc>gan(o,rP)))return false;const r=o.mk??=Math.random(),s=get(o.xanh?'nguoi/trai-hoodie+x':o.me?'nguoi/trai-hoodie':who(r,kid),o.me||o.xanh);if(!s)return false;people++;
      let a=F_DUNG,b=F_DUNG,m=0,up=0;if(o.pose===5){a=b=F_NGOI;up=.47+s.sit}else if(o.pose===2){const t=(uniforms.uT.value/5.4+o.ph)%1*VAY;a=t|0;m=t-a;b=F_VAY+(a+1)%VAY;a+=F_VAY}
      else if(!o.pose&&o.ph!==o.ph0){const t=((o.ph/6.2832)%1+1)%1*DI;a=t|0;m=t-a;b=(a+1)%DI}o.ph0=o.ph;
      put(s,o.x,o.y,o.z,o.h,sc,a,b,m,0,up,0,o.vis);
      if(!kid&&!o.me&&q>1&&fr(r,97)<.10&&o.pose!==5&&!o.onr)pet(PETS[fr(r,31)*PETS.length|0],o.x-Math.cos(o.h)*.95*sc,o.y-Math.sin(o.h)*.95*sc,o.z,o.h,sc,o.ph,o.vis);return true},
    moto(o,sc,two){const me=o.me;if(!me&&(!active||dist(o.x,o.y,o.z)/sc>gan(o,rB)))return false;const r=o.mk??=Math.random(),b=get(o.xanh?'xe/click+x':'xe/'+XE[r*(q>1?XE.length:2)|0],me||o.xanh),k=o.xanh?'nguoi/trai-hoodie+x':me?'nguoi/trai-hoodie':who(fr(r,57)),k2=who(o.khach??fr(r,113));
      if(!b||!o.empty&&!get(k,me)||two&&!get(k2)&&!me)return false;bikes++;const v=me?1:o.vis;put(b,o.x,o.y,o.z,o.h,sc,0,0,0,0,0,o.ln,v);if(!o.empty)rider(k,b,o.x,o.y,o.z,o.h,sc,o.ln,v,0);if(two)rider(k2,b,o.x,o.y,o.z,o.h,sc,o.ln,v,.36);return true},
    car(o,sc){const l=OTO[o.t];if(!l?.length||!active||dist(o.x,o.y,o.z)/sc>gan(o,rB*1.3))return false;const s=get(o.xanh?'oto/hrv+x':'oto/'+l[(o.mk??=Math.random())*l.length|0][0],o.xanh);if(!s)return false;bikes++;put(s,o.x,o.y,o.z,o.h,sc,0,0,0,0,0,0,o.vis);return true},
    park(list,sc){if(!active||q<2)return;for(let i=0;i<list.length;i++){const p=list[i];if(!p.b||(p.x|0)%4||dist(p.x,p.y,0)/sc>rP)continue;pet(PETS[Math.abs(p.y|0)%PETS.length],p.x+Math.cos(p.a)*.9,p.y+Math.sin(p.a)*.9,0,p.a+1,sc,0,1)}},
    end(){for(const s of sets.values()){if(!s)continue;s.m.visible=s.ok&&s.n>0;s.g.instanceCount=s.n;if(s.n&&s.ok)for(const k of['iA','iB','iC']){const a=s.g.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,s.n*4);a.needsUpdate=true}}},
    info:()=>({nguoi:people,xe:bikes,taiXong:[...sets.values()].filter(Boolean).length,rP:Math.round(rP)})
  };
}
