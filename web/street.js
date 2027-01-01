// Người, xe tay ga, thú cưng dạng mô hình .glb cho phần phố ở gần máy quay; ở xa vẫn dùng khối low-poly trong models.js.
// Dáng đi, vẫy tay, ngồi được nướng một lần vào texture đỉnh, nên mỗi mô hình chỉ tốn một lệnh vẽ cho mọi người dùng nó.
import {InstancedBufferGeometry,InstancedBufferAttribute,BufferAttribute,DataTexture,DynamicDrawUsage,DoubleSide,HalfFloatType,DataUtils,Mesh,NearestFilter,NoColorSpace,Quaternion,RGBAFormat,ShaderMaterial,Vector3,AnimationMixer} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

// tên: chiều cao thật (m)
const NGUOI={'co-bui-toc':1.68,'co-california':1.7,'co-cargo':1.68,'co-la':1.68,'co-newyork':1.68,'co-piano':1.68,'co-mu-len':1.6,'trai-hoodie':1.76,'trai-mu-len':1.7,'trai-phao':1.76,'ao-hong':1.5,'ao-khoac-den':1.42,'ca-si':1.5,'mu-len-kinh':1.45,'mu-tai-meo':1.5,'toc-ben':1.5,'toc-trang':1.5,'cuu-len':1.5,'tho-vo-hiep':1.5},HOC='ao-hong-dongphuc';
const XE=['click','co-xanh','mode','sh','tim','vision'],THU={cun:.55,meo:.4,capybara:.65};
// ô tô: loại trong mô phỏng -> danh sách [tên tệp trong oto/, chiều dài thật (m)]. Để trống thì vẽ khối low-poly như cũ.
const OTO={car:[['corolla',4.6],['hatchback-xanh',3.7]],suv:[['hrv',4.4],['suv-bac',4.6]],truck:[['tai-ngan',5.6],['tai-dai',7.2]],bus:[['buyt-trang',9.4],['buyt-xanh',9.4]]};
const DAI=Object.fromEntries(Object.values(OTO).flat());
const PEOPLE=Object.keys(NGUOI),PETS=Object.keys(THU);
const DI=12,VAY=10,F_VAY=DI,F_DUNG=DI+VAY,F_NGOI=F_DUNG+1,F_LAI=F_DUNG+2,FRAMES=F_DUNG+3,TW=2048;

const V=`attribute vec4 iA,iB,iC;varying vec3 vW,vN,vC;varying vec2 vUv;
#ifdef PERSON
attribute float aId;uniform sampler2D uVat;uniform float uIds;
vec3 vat(float f,float o){int i=int(aId+.5)+int(f+.5)*int(uIds)*2+int(o)*int(uIds);return texelFetch(uVat,ivec2(i%${TW},i/${TW}),0).xyz;}
#else
attribute vec3 aCol;
#endif
void main(){
#ifdef PERSON
 vec3 p=mix(vat(iB.y,0.),vat(iB.z,0.),iB.w),n=mix(vat(iB.y,1.),vat(iB.z,1.),iB.w);vC=vec3(1.);
#else
 vec3 p=position,n=normal;vC=aCol;
#endif
 p.x+=iC.x;p.z+=iC.y;p.y+=iC.z*p.z;p*=iB.x*iC.w;
 float c=cos(iA.w),s=sin(iA.w);mat2 r=mat2(c,s,-s,c);p.xy=r*p.xy;n.xy=r*n.xy;
 vN=n;vUv=uv;vW=p+iA.xyz;gl_Position=projectionMatrix*vec4(vW,1.);
}`;
const F=`uniform sampler2D uMap;varying vec3 vW,vN,vC;varying vec2 vUv;
void main(){if(cut(vW)>h2(floor(gl_FragCoord.xy)))discard;vec3 c=texture2D(uMap,vUv).rgb*vC;vec3 o=tone(litPBR(c,normalize(vN),vW,ROUGH,1.));gl_FragColor=vec4(mix(o,uHor,fogv(distance(vW,uCam))),1.);}`;

// Gộp đỉnh trùng vị trí để pháp tuyến mượt qua đường cắt ảnh
function weld(pos){const m=new Map,id=new Float32Array(pos.count),rep=[];for(let i=0;i<pos.count;i++){const k=`${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;let j=m.get(k);if(j===undefined){j=rep.length;m.set(k,j);rep.push(i)}id[i]=j}return{id,rep}}
function normals(P,I,id,n){const N=new Float32Array(n*3);for(let t=0;t<I.length;t+=3){const a=id[I[t]]*3,b=id[I[t+1]]*3,c=id[I[t+2]]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of[a,b,c]){N[k]+=x;N[k+1]+=y;N[k+2]+=z}}
  for(let i=0;i<n*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N}

export function createStreet(scene,head,uniforms,small,blank,redraw){
  const loader=new GLTFLoader,sets=new Map,wait=[];let busy=false,q=2,people=0,bikes=0,rP=130,rB=130;
  const cap=()=>q>1?[70,45]:q?[30,18]:[0,0];

  function make(geo,defs,uni,rough){
    const g=new InstancedBufferGeometry;g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);
    for(const k of['iA','iB','iC']){const a=new InstancedBufferAttribute(new Float32Array(80*4),4);a.setUsage(DynamicDrawUsage);g.setAttribute(k,a)}g.instanceCount=0;
    const m=new Mesh(g,new ShaderMaterial({vertexShader:head+V,fragmentShader:head+F.replace('ROUGH',rough),uniforms:{...uniforms,...uni},defines:defs,side:DoubleSide}));m.frustumCulled=false;m.visible=false;scene.add(m);
    return{m,g,n:0,a:g.attributes.iA.array,b:g.attributes.iB.array,c:g.attributes.iC.array};
  }
  const put=(s,x,y,z,h,sc,f0,f1,mix,ox,oz,ln,vis)=>{const i=s.n;if(i>=80)return;s.n++;s.a.set([x,y,z,h],i*4);s.b.set([sc,f0,f1,mix],i*4);s.c.set([ox,oz,ln,vis],i*4)};
  const image=m=>{const t=m.material.map;if(t){t.colorSpace=NoColorSpace;t.anisotropy=4;t.needsUpdate=true}return{uMap:{value:t||blank}}};

  // glTF: y lên, mặt hướng +z. Bản đồ: z lên, đi về +x.
  function person(gltf,key){
    const root=gltf.scene;let sk;root.traverse(n=>{if(n.isSkinnedMesh)sk=n});const B=n=>sk.skeleton.bones.find(b=>b.name===n);
    const geo=sk.geometry,{id,rep}=weld(geo.attributes.position),n=rep.length,I=geo.index.array,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight,bones=sk.skeleton.bones;
    const src=rep.map(i=>new Vector3().fromBufferAttribute(geo.attributes.position,i).applyMatrix4(sk.bindMatrix));
    const raw=()=>{root.updateMatrixWorld(true);sk.skeleton.update();const M=sk.skeleton.boneMatrices,P=new Float32Array(n*3);
      for(let j=0;j<n;j++){const v=src[j],i=rep[j];let x=0,y=0,z=0,W=0;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(!w)continue;const o=si.getComponent(i,k)*16;W+=w;x+=w*(M[o]*v.x+M[o+4]*v.y+M[o+8]*v.z+M[o+12]);y+=w*(M[o+1]*v.x+M[o+5]*v.y+M[o+9]*v.z+M[o+13]);z+=w*(M[o+2]*v.x+M[o+6]*v.y+M[o+10]*v.z+M[o+14])}
        P[j*3]=z/W;P[j*3+1]=x/W;P[j*3+2]=y/W}return P};
    const hip=B('Hips'),at=b=>b.getWorldPosition(new Vector3),mixer=new AnimationMixer(root),clip=k=>gltf.animations.find(a=>a.name===k),frames=[];
    const pose=(k,t)=>{mixer.stopAllAction();const c=clip(k),a=mixer.clipAction(c);a.reset().play();mixer.setTime(c.duration*t);return raw()};
    const aim=(b,c,x,y,z)=>{root.updateMatrixWorld(true);const d=at(c).sub(at(b)).normalize(),w=new Quaternion().setFromUnitVectors(d,new Vector3(x,y,z).normalize()).multiply(b.getWorldQuaternion(new Quaternion));b.quaternion.copy(b.parent.getWorldQuaternion(new Quaternion).invert().multiply(w))};
    // chuẩn hóa: chân chạm đất, đúng chiều cao, bỏ trôi theo hoạt ảnh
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
    // đùi dày bao nhiêu thì nâng hông bấy nhiêu khi ngồi
    let b=0;const S=frames[F_LAI];for(let i=0;i<S.length;i+=3)if(Math.abs(S[i])<.1&&Math.abs(S[i+1])<.14)b=Math.min(b,S[i+2]);o.sit=Math.min(.2,-b*.75);return o;
  }
  function solid(gltf,kind,key){
    let ms;gltf.scene.updateMatrixWorld(true);gltf.scene.traverse(n=>{if(n.isMesh)ms=n});const g=ms.geometry,p=g.attributes.position,n=p.count,P=new Float32Array(n*3),v=new Vector3;let lo=1e9,hi=-1e9,len=1;
    for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(ms.matrixWorld);kind==='xe'?P.set([v.x,-v.z,v.y],i*3):P.set([v.z,v.x,v.y],i*3);lo=Math.min(lo,v.y);hi=Math.max(hi,v.y)}
    if(kind==='xe'){let a=0,c=0;for(let i=0;i<n*3;i+=3)if(P[i+2]>hi-(hi-lo)*.12){a+=P[i];c++}if(a<0)for(let i=0;i<n*3;i+=3){P[i]*=-1;P[i+1]*=-1}} // tay lái ở phía trước
    if(kind==='oto'){let ax=1e9,bx=-1e9,ay=1e9,by=-1e9;for(let i=0;i<n*3;i+=3){ax=Math.min(ax,P[i]);bx=Math.max(bx,P[i]);ay=Math.min(ay,P[i+1]);by=Math.max(by,P[i+1])}
      if(by-ay>bx-ax)for(let i=0;i<n*3;i+=3){const x=P[i];P[i]=(ay+by)/2-P[i+1];P[i+1]=x-(ax+bx)/2}else for(let i=0;i<n*3;i+=3){P[i]=(ax+bx)/2-P[i];P[i+1]=(ay+by)/2-P[i+1]}len=Math.max(bx-ax,by-ay)} // thân xe nằm dọc trục x
    const s=kind==='xe'?1:kind==='oto'?DAI[key]/len:THU[key]/(hi-lo);let seat=0;for(let i=0;i<n*3;i+=3){P[i]*=s;P[i+1]*=s;P[i+2]=(P[i+2]-lo)*s;if(P[i]>-.45&&P[i]<-.12&&Math.abs(P[i+1])<.1)seat=Math.max(seat,P[i+2])}
    const pos=new BufferAttribute(P,3),{id,rep}=weld(pos),Q=new Float32Array(rep.length*3);rep.forEach((i,j)=>{for(let k=0;k<3;k++)Q[j*3+k]=P[i*3+k]});const W=normals(Q,g.index.array,id,rep.length),N=new Float32Array(n*3),C=new Float32Array(n*3).fill(1);
    for(let i=0;i<n;i++)for(let k=0;k<3;k++){N[i*3+k]=W[id[i]*3+k];if(g.attributes.color)C[i*3+k]=g.attributes.color.getComponent(i,k)}
    const o=make({index:g.index,attributes:{position:pos,normal:new BufferAttribute(N,3),aCol:new BufferAttribute(C,3),uv:g.attributes.uv||new BufferAttribute(new Float32Array(n*2),2)}},{},image(ms),kind==='thu'?'.9':'.42');o.seat=seat;return o;
  }
  function next(){if(busy||!wait.length)return;busy=true;const k=wait.shift(),[kind,key]=k.split('/');
    loader.load(`/models/pho/${k}.glb?v=${__V__}`,g=>{busy=false;try{sets.set(k,kind==='nguoi'?person(g,key):solid(g,kind,key))}catch(e){console.warn('Mô hình phố:',k,e)}redraw()},undefined,()=>{busy=false})}
  const get=(k,first)=>{if(!sets.has(k)){sets.set(k,null);first?wait.unshift(k):wait.push(k)}else if(first&&wait.includes(k)){wait.splice(wait.indexOf(k),1);wait.unshift(k)}return sets.get(k)};
  const cam=uniforms.uCam.value,dist=(x,y,z)=>Math.hypot(x-cam.x,y-cam.y,z-cam.z);
  const who=(r,kid)=>'nguoi/'+(kid?r<.75?HOC:'ao-khoac-den':PEOPLE[r*PEOPLE.length|0]),fr=(r,k)=>(r*k)%1;
  const rider=(r,b,x,y,z,h,sc,ln,vis,back)=>{const s=get(r);if(!s)return false;put(s,x,y,z,h,sc,F_LAI,F_LAI,0,-.24-back,b.seat+s.sit,ln,vis);return true};
  const pet=(k,x,y,z,h,sc,ph,vis)=>{const s=get('thu/'+k);if(s)put(s,x,y,z+Math.abs(Math.sin(ph))*.05*sc,h,sc,0,0,0,0,0,0,vis);return!!s};

  return{
    begin(level){q=level;const[a,b]=cap(),lim=small?90:130;rP=people>a?rP*.96:Math.min(lim,rP*1.01+.1);rB=bikes>b?rB*.96:Math.min(lim,rB*1.01+.1);people=bikes=0;for(const s of sets.values())if(s)s.n=0;next()},
    // trả về false khi ở xa hoặc mô hình chưa tải xong: nơi gọi vẽ khối low-poly như cũ
    person(o,sc,kid){if(!q||dist(o.x,o.y,o.z)/sc>rP)return false;const r=o.mk??=Math.random(),s=get(o.me?'nguoi/trai-hoodie':who(r,kid),o.me);if(!s)return false;people++;
      let a=F_DUNG,b=F_DUNG,m=0,up=0;if(o.pose===5){a=b=F_NGOI;up=.47+s.sit}else if(o.pose===2){const t=(uniforms.uT.value/5.4+o.ph)%1*VAY;a=t|0;m=t-a;b=F_VAY+(a+1)%VAY;a+=F_VAY}
      else if(!o.pose&&o.ph!==o.ph0){const t=((o.ph/6.2832)%1+1)%1*DI;a=t|0;m=t-a;b=(a+1)%DI}o.ph0=o.ph;
      put(s,o.x,o.y,o.z,o.h,sc,a,b,m,0,up,0,o.vis);
      if(!kid&&!o.me&&fr(r,97)<.14&&o.pose!==5&&!o.onr)pet(PETS[fr(r,31)*3|0],o.x-Math.cos(o.h)*.95*sc,o.y-Math.sin(o.h)*.95*sc,o.z,o.h,sc,o.ph,o.vis);return true},
    moto(o,sc,two){const me=o.me;if(!me&&(!q||dist(o.x,o.y,o.z)/sc>rB))return false;const r=o.mk??=Math.random(),b=get('xe/'+XE[r*XE.length|0],me),k=me?'nguoi/trai-hoodie':who(fr(r,57)),k2=who(fr(r,113));
      if(!b||!o.empty&&!get(k,me)||two&&!get(k2))return false;bikes++;const v=me?1:o.vis;put(b,o.x,o.y,o.z,o.h,sc,0,0,0,0,0,o.ln,v);if(!o.empty)rider(k,b,o.x,o.y,o.z,o.h,sc,o.ln,v,0);if(two)rider(k2,b,o.x,o.y,o.z,o.h,sc,o.ln,v,.36);return true},
    car(o,sc){const l=OTO[o.t];if(!l?.length||!q||dist(o.x,o.y,o.z)/sc>rB*1.4)return false;const s=get('oto/'+l[(o.mk??=Math.random())*l.length|0][0]);if(!s)return false;bikes++;put(s,o.x,o.y,o.z,o.h,sc,0,0,0,0,0,0,o.vis);return true},
    park(list,sc){if(!q)return;for(let i=0;i<list.length;i++){const p=list[i];if(!p.b||(p.x|0)%3||dist(p.x,p.y,0)/sc>rP)continue;pet(PETS[Math.abs(p.y|0)%3],p.x+Math.cos(p.a)*.9,p.y+Math.sin(p.a)*.9,0,p.a+1,sc,0,1)}},
    end(){for(const s of sets.values()){if(!s)continue;s.m.visible=s.n>0;s.g.instanceCount=s.n;if(s.n)for(const k of['iA','iB','iC']){const a=s.g.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,s.n*4);a.needsUpdate=true}}},
    info:()=>({nguoi:people,xe:bikes,taiXong:[...sets.values()].filter(Boolean).length,rP:Math.round(rP)})
  };
}
