// Mặt đường nhìn gần: nhựa có cốt liệu, vết vá, vệt bánh xe; hẻm đổ bê tông; vạch kẻ kiểu Việt Nam (tim vàng cho đường hai chiều, phân làn trắng nét đứt, mép trắng liền), bó vỉa và vỉa hè lát gạch.
// Hình dáng và bề rộng lấy từ mạng đường thật, trùng với phần va chạm và dòng xe.
import {BufferAttribute,BufferGeometry,FrontSide,Group,Mesh,Sphere,Vector3} from 'three';
const CAO=.15,RV=`attribute vec4 aR,aQ;varying vec3 vW;varying vec4 vR,vQ;void main(){vW=position;vR=aR;vQ=aQ;gl_Position=projectionMatrix*vec4(position,1.);}`;
// vR: lệch ngang (m), quãng dọc (m), nửa bề rộng, dài đoạn · vQ: cấp + ngẫu nhiên, một chiều, bán kính nút đầu, nút cuối
const COM=`varying vec3 vW;varying vec4 vR,vQ;
float ln(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}
void out4(vec3 c,float rough){vec3 o=tone(litPBR(c,vec3(0.,0.,1.),vW,rough,1.)+toLin(c)*vec3(.09,.10,.13)*(1.-uDay));gl_FragColor=vec4(mix(o,uHor,fogv(distance(vW,uCam))),1.);}`;
const ROAD=COM+`
void main(){
 float D=distance(vW,uCam),near=1.-smoothstep(18.,55.,D),mid=1.-smoothstep(55.,200.,D),aa=clamp(D*.0016,.012,.35);
 float cl=floor(vQ.x),rnd=fract(vQ.x),u=vR.x,s=vR.y,hw=vR.z,L=vR.w,e=hw-abs(u);vec2 p=vW.xy;
 bool con=cl>7.5||(cl>5.5&&cl<6.5&&rnd>.45);
 float big=ns(p*.09),gr=near>.01?h2(floor(p*38.)):.5,dust=smoothstep(.9,0.,e)*(.65+.35*big);
 vec3 c;float rough=.86;
 if(con){ // hẻm bê tông: tấm 4 m, khe co giãn
  c=mix(vec3(.60,.585,.55),vec3(.70,.685,.645),big)*(1.+(gr-.5)*.12*near);
  float n=max(1.,floor(L/4.+.5)),q=s/L*n,j=min(fract(q),1.-fract(q))*L/n;c*=1.-.30*ln(j,.018,aa)*mid*step(1.,L);
  c=mix(c,vec3(.40,.41,.36),smoothstep(.45,0.,e)*.42);
 }else{
  float old=cl>4.5?.07:0.;c=(mix(vec3(.365,.37,.375),vec3(.435,.435,.43),big)+old*.6)*(1.+(gr-.5)*mix(.03,.20,near));
  float lane=hw>3.?hw*.5:0.,lu=abs(abs(u)-lane);c*=1.+(.045*ln(lu-.78,.28,.3)-.04*ln(lu,.24,.35))*mid;
  c=mix(c,vec3(.56,.53,.47),dust*.30);
  // vạch sơn QCVN 41:2019, bỏ trống trong lòng nút giao
  float en=min(s-vQ.z,L-s-vQ.w),ok=step(0.,en),wear=mix(1.,.75+.25*big,mid),m=0.;vec3 paint=vec3(.90,.90,.87),yel=vec3(.93,.70,.16);
  float per=L/max(1.,floor(L/6.+.5)),da=smoothstep(0.,.06,fract(s/per))*step(fract(s/per),.42);
  if(cl<5.5&&L>3.){
   if(vQ.y<.5){float mm=ln(u,.075,aa)*(vQ.z+vQ.w>.5&&en<16.?1.:da)*ok*wear;c=mix(c,yel,mm*.92);
    if(hw>4.2&&vQ.y<.1)m=max(m,ln(abs(u)-hw*.52,.065,aa)*da);}
   else m=max(m,ln(u,.07,aa)*da);
   if(cl<3.5)m=max(m,ln(e-.32,.075,aa));
   c=mix(c,paint,m*ok*wear*.9);rough=mix(rough,.6,m*ok*.5);
  }
 }
 rough=clamp(rough-.34*smoothstep(.62,.86,ns(vW.xy*.23+7.)),.3,1.);
 out4(c,rough);
}`;
const WALK=COM+`
void main(){
 float D=distance(vW,uCam),near=1.-smoothstep(14.,55.,D),u=abs(vR.x),k=u-vR.z,s=vR.y;vec2 p=vW.xy;float big=ns(p*.18),mt=floor(vQ.y+.5);
 vec3 c;
 if(vQ.z>.5){c=vec3(.60,.55,.52)*(.86+.2*big)*(1.-.25*ln(fract(s)-.02,.02,.02)*near);}
 else if(k<.24){c=vec3(.66,.65,.62)*(.92+.12*big)*(1.-.40*ln(k-.02,.03,.03))*(1.-.22*ln(fract(s)-.02,.02,.02)*near);}
 else if(mt<.5){ // gạch đỏ 24 x 12 cm xếp so le
  vec2 q=vec2(s,k)/vec2(.24,.12);q.x+=.5*mod(floor(q.y),2.);vec2 i=floor(q),f=fract(q);c=mix(vec3(.60,.41,.365),mix(vec3(.55,.36,.325),vec3(.66,.46,.405),h2(i)),near);
  float j=min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y));c*=(1.-.28*(1.-smoothstep(.04,.12,j))*near)*(.86+.2*big);
 }else if(mt<1.5){ // gạch sáng 40 cm
  vec2 q=vec2(s,k)/.4,i=floor(q),f=fract(q);c=mix(vec3(.72,.68,.60),vec3(.72,.68,.60)*(.9+.2*h2(i)),near);float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y));c*=(1.-.24*(1.-smoothstep(.02,.07,j))*near)*(.86+.2*big);
 }else if(mt<2.5){ // bê tông láng, khe 2 m
  c=vec3(.63,.62,.58)*(.86+.2*big);float j=min(fract(s*.5),1.-fract(s*.5))*2.;c*=1.-.3*ln(j,.015,.02)*near;
 }
 else{ // gạch con sâu / terrazzo 40 cm đỏ hồng, lẫn viên nhạt
  vec2 q=vec2(s,k)/.4,i=floor(q),f=fract(q);float h=h2(i);
  vec3 a=mod(i.x+i.y,2.)<1.?vec3(.67,.47,.43):vec3(.71,.52,.475),avg=vec3(.69,.495,.4525);
  c=mix(avg,a*(.90+.2*h),near);
  float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y));c*=(1.-.28*(1.-smoothstep(.02,.07,j))*near)*(.88+.18*big);
 }
 out4(c,.84);
}`;
export function createRoads({front,sm,u,frustum}){
  const group=new Group;group.visible=false;front.add(group);const tiles=[],ball=new Sphere;
  const opt={polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,transparent:false,depthWrite:false,side:FrontSide},mR=sm(RV,ROAD,u,opt),mW=sm(RV,WALK,u,opt),mB=sm(RV,ROAD,u,{...opt,depthWrite:true});
  function build({E,P,N,own,pave,RW,RH,RM}){const div=new Set(own);
    const n=E.length/7,deg=new Uint8Array(N.length/2),wid=new Float32Array(N.length/2),wa=new Float32Array(N.length/2),zz=new Float32Array(N.length/2),hn=new Float32Array(N.length/2).fill(9),mn=new Uint8Array(N.length/2);
    for(let e=0;e<n;e++){const c=E[e*7+2],st=E[e*7+4],ct=E[e*7+5];for(const[v,z]of[[E[e*7],P[st*4+2]],[E[e*7+1],P[(st+ct-1)*4+2]]]){const w=RW[e]/2,r=RH[e];if(c<6||r)deg[v]++;if(w>wid[v]&&c<10)wid[v]=w;if(r){wa[v]=Math.max(wa[v],w);hn[v]=Math.min(hn[v],r);mn[v]=RM[e]&3}else if(c<7&&RM[e]&16)hn[v]=0;zz[v]=z}}
    const T=new Map,tile=(x,y)=>{const k=Math.floor(x/1e3)*1e4+Math.floor(y/1e3);return T.get(k)??T.set(k,{x:Math.floor(x/1e3),y:Math.floor(y/1e3),r:[],w:[],b:[],dr:[],dw:[]}).get(k)};
    for(let v=0;v<deg.length;v++){if(!wid[v]||zz[v]>.05)continue; // đĩa phẳng không hợp với chỗ dốc lên cầu
      const t=tile(N[v*2],N[v*2+1]);t.dr.push(v);if(wa[v]&&hn[v]>.1)t.dw.push(v)}
    for(let e=0;e<n;e++){if(E[e*7+5]<2)continue;const a=E[e*7+4]*4,t=tile(P[a],P[a+1]);let hi=false;for(let k=0;k<E[e*7+5];k++)if(P[a+k*4+2]>.3)hi=true;(hi?t.b:t.r).push(e);if(!hi&&RH[e])t.w.push(e)}
    const mesh=(t,edges,nodes,walk,br)=>{let nv=0,ni=0;const B=walk?4:1;for(const e of edges){const c=E[e*7+5];nv+=c*2*B;ni+=(c-1)*6*B}nv+=nodes.length*(walk?48:13);ni+=nodes.length*(walk?144:36);if(!nv)return null;
      const X=new Float32Array(nv*3),R=new Float32Array(nv*4),Q=new Float32Array(nv*4),I=new Uint32Array(ni);let v=0,i=0;const add=(x,y,z,r,q)=>{X.set([x,y,z+(z>.3?.09:walk?0:.04)],v*3);R.set(r,v*4);Q.set(q,v*4);return v++};
      // nút giao: đĩa tròn lấp khe giữa các đoạn
      const dai=(p,q)=>{for(let k=0;k+1<q;k++){const a=p+k*2;I[i++]=a;I[i++]=a+1;I[i++]=a+2;I[i++]=a+1;I[i++]=a+3;I[i++]=a+2}};
      if(walk)for(const d of nodes){const h=wa[d],o=h+hn[d],x=N[d*2],y=N[d*2+1];for(const[r0,z0,r1,z1,f]of[[h,CAO,o,CAO,0],[h,.03,h,CAO,1]]){const b=v;for(let k=0;k<12;k++){const a=k/11*6.2832,c=Math.cos(a),s=Math.sin(a);add(x+c*r0,y+s*r0,z0,[r0,a*o,h,0],[0,mn[d],f,0]);add(x+c*r1,y+s*r1,z1,[r1,a*o,h,0],[0,mn[d],f,0])}dai(b,12)}}
      else for(const d of nodes){const h=wid[d],o=h,cl=wa[d]?4:8,x=N[d*2],y=N[d*2+1],r=(X)=>[X,X,h,0],q=[cl+.2,1,0,0],m=add(x,y,zz[d],[0,0,h+2,0],q);for(let k=0;k<12;k++){const a=k/12*6.2832;add(x+Math.cos(a)*o,y+Math.sin(a)*o,zz[d],[0,0,h+2,0],q)}for(let k=0;k<12;k++){I[i++]=m;I[i++]=m+1+k;I[i++]=m+1+(k+1)%12}}
      for(const e of edges.sort((a,b)=>E[b*7+2]-E[a*7+2])){const c=E[e*7+2],f=E[e*7+3],st=E[e*7+4],ct=E[e*7+5],h=RW[e]/2,he=RH[e],ma=RM[e],L=P[(st+ct-1)*4+3],one=(f&24)!==24&&(c<6||he>0),half=one&&div.has(e),out=f&8?1:-1,j=k=>{const w=E[e*7+k];return deg[w]>2?wa[w]+1.6:0},q=[(ma&16?ma&4?8:ma&8?Math.min(c,4):7:c)+(e*.6180339%1)*.98,one&&!(ma&8)?1:ma&16?.2:0,j(0),j(1)],b=v;
        const hl=walk?h+(half&&out>0?.3:he):h,hr=walk?h+(half&&out<0?.3:he):h;
        const dai1=(a0,z0,a1,z1,qq)=>{const b=v;for(let k=0;k<ct;k++){const p=(st+k)*4,A=(st+Math.max(0,k-1))*4,B=(st+Math.min(ct-1,k+1))*4;let dx=P[B]-P[A],dy=P[B+1]-P[A+1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;let mt=1;if(k&&k<ct-1){const ux=P[B]-P[p],uy=P[B+1]-P[p+1],ul=Math.hypot(ux,uy)||1;mt=Math.min(1.6,1/Math.max(.5,(ux*dx+uy*dy)/ul))}
          add(P[p]-dy*a0*mt,P[p+1]+dx*a0*mt,P[p+2]+z0,[a0,P[p+3],h,L],qq);add(P[p]-dy*a1*mt,P[p+1]+dx*a1*mt,P[p+2]+z1,[a1,P[p+3],h,L],qq)}dai(b,ct)};
        // vỉa hè: mặt trên nhô cao hai bên và mặt đứng bó vỉa; lòng đường vẽ đè sau nên ngã tư tự hở
        if(walk){const m=[0,ma&3,0,0],d=[0,ma&3,1,0];dai1(hl,CAO,h,CAO,m);dai1(h,CAO,h,.03,d);dai1(-h,CAO,-hr,CAO,m);dai1(-h,.03,-h,CAO,d)}else dai1(h,0,-h,0,q)}
      const g=new BufferGeometry;g.setAttribute('position',new BufferAttribute(X,3));g.setAttribute('aR',new BufferAttribute(R,4));g.setAttribute('aQ',new BufferAttribute(Q,4));g.setIndex(new BufferAttribute(I,1));g.boundingSphere=new Sphere(new Vector3(t.x*1e3+500,t.y*1e3+500,0),1500);for(const a of[...Object.values(g.attributes),g.index])a.onUpload(function(){this.array=null});
      const m=new Mesh(g,walk?mW:br?mB:mR);m.frustumCulled=false;m.renderOrder=walk?-9.6:-9.4;group.add(m);return m};
    // vỉa hè ven sông: lát từ lan can vào 9 m, nằm dưới mặt đường
    {const X=[],R=[],I=[];for(const p of pave)for(let i=0;i+3<p.length;i+=4){const b=X.length/3;for(const[o,z]of[[-.4,.24],[9,9.6]]){X.push(p[i]+p[i+2]*o,p[i+1]+p[i+3]*o,CAO-.005);R.push(z+.3,i/2,0,0)}if(i+7<p.length)I.push(b,b+1,b+2,b+1,b+3,b+2)}
      if(I.length){const g=new BufferGeometry;g.setAttribute('position',new BufferAttribute(new Float32Array(X),3));g.setAttribute('aR',new BufferAttribute(new Float32Array(R),4));g.setAttribute('aQ',new BufferAttribute(Float32Array.from({length:X.length/3*4},(_,i)=>i%4===1?1:0),4));g.setIndex(I);g.boundingSphere=new Sphere(new Vector3,2e4);const m=new Mesh(g,mW);m.frustumCulled=false;m.renderOrder=-9.7;group.add(m)}}
    // dựng dần theo ô gần người xem để không khựng máy
    for(const t of T.values())tiles.push({x:t.x*1e3+500,y:t.y*1e3+500,make(){this.m=[mesh(t,t.w,t.dw,true),mesh(t,t.r,t.dr,false),mesh(t,t.b,[],false,true)].filter(Boolean)},m:null});
  }
  let mkT=0;
  return{build,mats:()=>[mR,mW,mB],ready:()=>tiles.length>0,update(x,y,zoom,paused=false,q=1){group.visible=zoom>16.0&&tiles.length>0;if(!group.visible)return;let b=null,bd=q>1?1800:1200,vr=q>1?2600:1600;for(const t of tiles){const d=Math.max(Math.abs(t.x-x),Math.abs(t.y-y));if(t.m){ball.center.set(t.x,t.y,5);ball.radius=1050;const v=d<vr&&frustum.intersectsSphere(ball);for(const m of t.m)m.visible=v}else if(!paused&&d<bd){bd=d;b=t}}const now=performance.now();if(b&&now-mkT>140){mkT=now;b.make()}}};
}
