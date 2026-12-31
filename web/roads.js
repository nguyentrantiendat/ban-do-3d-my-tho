// Mặt đường nhìn gần: nhựa có cốt liệu, vết vá, vệt bánh xe; hẻm đổ bê tông; vạch kẻ kiểu Việt Nam (tim vàng cho đường hai chiều, phân làn trắng nét đứt, mép trắng liền), bó vỉa và vỉa hè lát gạch.
// Hình dáng và bề rộng lấy từ mạng đường thật, trùng với phần va chạm và dòng xe.
import {BufferAttribute,BufferGeometry,Group,Mesh,Sphere,Vector3} from 'three';
const HE=2.2,RV=`attribute vec4 aR,aQ;varying vec3 vW;varying vec4 vR,vQ;void main(){vW=position;vR=aR;vQ=aQ;gl_Position=projectionMatrix*vec4(position,1.);}`;
// vR: lệch ngang (m), quãng dọc (m), nửa bề rộng, dài đoạn · vQ: cấp + ngẫu nhiên, một chiều, bán kính nút đầu, nút cuối
const COM=`varying vec3 vW;varying vec4 vR,vQ;
float ln(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}
void out4(vec3 c,float rough){vec3 o=tone(litPBR(c,vec3(0.,0.,1.),vW,rough,1.)+toLin(c)*vec3(.09,.10,.13)*(1.-uDay));gl_FragColor=vec4(mix(o,uHor,fogv(distance(vW,uCam))),1.);}`;
const ROAD=COM+`
void main(){
 float D=distance(vW,uCam),near=1.-smoothstep(18.,70.,D),mid=1.-smoothstep(60.,260.,D),aa=clamp(D*.0016,.012,.35);
 float cl=floor(vQ.x),rnd=fract(vQ.x),u=vR.x,s=vR.y,hw=vR.z,L=vR.w,e=hw-abs(u);vec2 p=vW.xy;
 bool con=cl>7.5||(cl>5.5&&rnd>.45);
 float big=ns(p*.07)*.6+ns(p*.31)*.4,gr=h2(floor(p*46.))*.6+h2(floor(p*97.))*.4,dust=smoothstep(.9,0.,e)*(.55+.45*ns(p*1.7));
 vec3 c;float rough=.86;
 if(con){ // hẻm bê tông: tấm 4 m, khe co giãn, ố nước
  c=mix(vec3(.60,.585,.55),vec3(.70,.685,.645),big);c*=1.+(gr-.5)*.13*near;
  float n=max(1.,floor(L/4.+.5)),q=s/L*n,j=min(fract(q),1.-fract(q))*L/n;c*=1.-.33*ln(j,.018,aa)*mid*step(1.,L);
  c*=1.-.13*smoothstep(.52,.78,ns(p*.8+4.));c=mix(c,vec3(.40,.41,.36),smoothstep(.45,0.,e)*.45);
 }else{
  float old=cl>4.5?.07:0.;c=mix(vec3(.365,.37,.375),vec3(.435,.435,.43),big)+old*.6;
  c*=1.+(gr-.5)*mix(.03,.26,near);
  // vệt bánh xe mòn bóng và vệt dầu giữa làn
  float lane=hw>3.?hw*.5:hw*.0,lu=abs(abs(u)-lane);c*=1.+.05*ln(lu-.78,.28,.3)*mid-.05*ln(lu,.24,.35)*ns(vec2(s*.23,u))*mid;
  // miếng vá nhựa mới
  vec2 g=vec2(floor(s/9.),floor((u+hw)/2.6)),f=vec2(fract(s/9.)*9.,fract((u+hw)/2.6)*2.6);float h=h2(g+floor(rnd*91.)+cl);
  if(h>.86&&e>.2){vec2 sz=vec2(1.2+h2(g+3.)*4.,.8+h2(g+5.)*1.2);vec2 b=step(vec2(.5,.2),f)*step(f,sz+vec2(.5,.2));float in_=b.x*b.y;c=mix(c,vec3(.33,.335,.34)*(1.+(gr-.5)*.3*near),in_*.6);}
  // vết nứt chân chim
  float k=abs(ns(p*.55+7.)-.5)+.35*abs(ns(p*2.3)-.5);c*=1.-.24*(1.-smoothstep(.004,.022,k))*near*step(.42,ns(p*.045+2.));
  c=mix(c,vec3(.56,.53,.47),dust*.35);
  // nắp hố ga
  if(cl>2.5){float q=mod(s+rnd*40.,42.)-21.;float r=length(vec2(q,u-hw*.55));if(r<.42&&L>12.){float ring=ln(r-.36,.035,.02);c=mix(vec3(.20,.195,.19),vec3(.33,.32,.30),ring+.35*step(.5,fract(p.x*7.))*near);}}
  // vạch sơn, bỏ trống trong lòng nút giao
  float en=min(s-vQ.z,L-s-vQ.w),ok=step(0.,en),wear=mix(1.,.55+.45*smoothstep(.22,.55,ns(p*2.6)+.25*gr),mid),m=0.;vec3 paint=vec3(.90,.90,.87),yel=vec3(.93,.70,.16);
  float per=L/max(1.,floor(L/6.+.5)),da=smoothstep(0.,.06,fract(s/per)-.0)*step(fract(s/per),.42);
  if(cl<5.5&&L>3.){
   if(vQ.y<.5){float so=1.-step(16.,en)*step(1.,vQ.z+vQ.w);float mm=ln(u,.075,aa)*(vQ.z+vQ.w>.5&&en<16.?1.:da)*ok*wear;c=mix(c,yel,mm*.92);
    if(hw>4.2){m=max(m,ln(abs(u)-hw*.52,.065,aa)*da);}}
   else m=max(m,ln(u,.07,aa)*da);
   if(cl<3.5)m=max(m,ln(e-.32,.075,aa));
   c=mix(c,paint,m*ok*wear*.9);rough=mix(rough,.6,m*ok*.5);
  }
 }
 out4(c,rough);
}`;
const WALK=COM+`
void main(){
 float D=distance(vW,uCam),near=1.-smoothstep(14.,60.,D),u=abs(vR.x),k=u-vR.z,s=vR.y;vec2 p=vW.xy;float big=ns(p*.19);
 vec3 c;
 if(k<.24){c=vec3(.66,.65,.62)*(.92+.12*big);c*=1.-.42*ln(k-.02,.03,.03);c*=1.-.25*ln(fract(s)-.02,.02,.02)*near;c*=1.-.16*ln(k-.24,.02,.02);}
 else{ // gạch con sâu / terrazzo 40 cm đỏ hồng, lẫn viên nhạt
  vec2 q=vec2(s,k)/.4,i=floor(q),f=fract(q);float h=h2(i);bool red=mod(i.x+i.y,2.)<1.;
  vec3 a=red?vec3(.67,.47,.43):vec3(.71,.52,.475),avg=vec3(.69,.495,.4525);c=mix(avg,a*(.90+.2*h),near);
  float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y));c*=1.-.30*(1.-smoothstep(.02,.07,j))*near;c*=1.+(h2(floor(p*70.))-.5)*.12*near;
  c*=.86+.2*big;c=mix(c,vec3(.47,.47,.40),smoothstep(.62,.85,ns(p*.6))*.35);
 }
 out4(c,.84);
}`;
export function createRoads({front,sm,u,frustum}){
  const group=new Group;group.visible=false;front.add(group);const tiles=[],ball=new Sphere;
  const opt={polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,transparent:false,depthWrite:false},mR=sm(RV,ROAD,u,opt),mW=sm(RV,WALK,u,opt),mB=sm(RV,ROAD,u,{...opt,depthWrite:true});
  function build({E,P,W,N,own,pave}){const div=new Set(own);
    const n=E.length/7,deg=new Uint8Array(N.length/2),wid=new Float32Array(N.length/2),wa=new Float32Array(N.length/2),zz=new Float32Array(N.length/2);
    for(let e=0;e<n;e++){const c=E[e*7+2],st=E[e*7+4],ct=E[e*7+5];for(const[v,z]of[[E[e*7],P[st*4+2]],[E[e*7+1],P[(st+ct-1)*4+2]]]){if(c<6)deg[v]++;if(W[c]/2>wid[v]&&c<10)wid[v]=W[c]/2;if(c<6)wa[v]=Math.max(wa[v],W[c]/2);zz[v]=z}}
    const T=new Map,tile=(x,y)=>{const k=Math.floor(x/1e3)*1e4+Math.floor(y/1e3);return T.get(k)??T.set(k,{x:Math.floor(x/1e3),y:Math.floor(y/1e3),r:[],w:[],b:[],dr:[],dw:[]}).get(k)};
    for(let v=0;v<deg.length;v++){if(!wid[v]||zz[v]>.05)continue; // đĩa phẳng không hợp với chỗ dốc lên cầu
      const t=tile(N[v*2],N[v*2+1]);t.dr.push(v);if(wa[v])t.dw.push(v)}
    for(let e=0;e<n;e++){if(E[e*7+5]<2)continue;const a=E[e*7+4]*4,t=tile(P[a],P[a+1]);let hi=false;for(let k=0;k<E[e*7+5];k++)if(P[a+k*4+2]>.3)hi=true;(hi?t.b:t.r).push(e);if(!hi&&E[e*7+2]<6)t.w.push(e)}
    const mesh=(t,edges,nodes,walk,br)=>{let nv=0,ni=0;for(const e of edges){const c=E[e*7+5];nv+=c*2;ni+=(c-1)*6}nv+=nodes.length*13;ni+=nodes.length*36;if(!nv)return null;
      const X=new Float32Array(nv*3),R=new Float32Array(nv*4),Q=new Float32Array(nv*4),I=new Uint32Array(ni);let v=0,i=0;const add=(x,y,z,r,q)=>{X.set([x,y,z+(z>.3?.09:walk?.025:.04)],v*3);R.set(r,v*4);Q.set(q,v*4);return v++};
      // nút giao: đĩa tròn lấp khe giữa các đoạn
      for(const d of nodes){const h=walk?wa[d]:wid[d],o=walk?h+HE:h,cl=wa[d]?4:8,x=N[d*2],y=N[d*2+1],r=(X)=>[X,X,h,0],q=[cl+.2,1,0,0],m=add(x,y,zz[d],[0,0,walk?h:h+2,0],q);for(let k=0;k<12;k++){const a=k/12*6.2832;add(x+Math.cos(a)*o,y+Math.sin(a)*o,zz[d],walk?[o,a*o,h,0]:[0,0,h+2,0],q)}for(let k=0;k<12;k++){I[i++]=m;I[i++]=m+1+k;I[i++]=m+1+(k+1)%12}}
      for(const e of edges.sort((a,b)=>E[b*7+2]-E[a*7+2])){const c=E[e*7+2],f=E[e*7+3],st=E[e*7+4],ct=E[e*7+5],h=W[c]/2,L=P[(st+ct-1)*4+3],one=(f&24)!==24&&c<6,half=one&&div.has(e),out=f&8?1:-1,j=k=>{const w=E[e*7+k];return deg[w]>2?wa[w]+1.6:0},q=[c+(e*.6180339%1)*.98,one?1:0,j(0),j(1)],b=v;
        const hl=walk?h+(half&&out>0?.3:HE):h,hr=walk?h+(half&&out<0?.3:HE):h;
        for(let k=0;k<ct;k++){const p=(st+k)*4,A=(st+Math.max(0,k-1))*4,B=(st+Math.min(ct-1,k+1))*4;let dx=P[B]-P[A],dy=P[B+1]-P[A+1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;let mt=1;if(k&&k<ct-1){const ux=P[B]-P[p],uy=P[B+1]-P[p+1],ul=Math.hypot(ux,uy)||1;mt=Math.min(1.6,1/Math.max(.5,(ux*dx+uy*dy)/ul))}
          add(P[p]-dy*hl*mt,P[p+1]+dx*hl*mt,P[p+2],[hl,P[p+3],h,L],q);add(P[p]+dy*hr*mt,P[p+1]-dx*hr*mt,P[p+2],[-hr,P[p+3],h,L],q)}
        for(let k=0;k<ct-1;k++){const a=b+k*2;I[i++]=a;I[i++]=a+1;I[i++]=a+2;I[i++]=a+1;I[i++]=a+3;I[i++]=a+2}}
      const g=new BufferGeometry;g.setAttribute('position',new BufferAttribute(X,3));g.setAttribute('aR',new BufferAttribute(R,4));g.setAttribute('aQ',new BufferAttribute(Q,4));g.setIndex(new BufferAttribute(I,1));g.boundingSphere=new Sphere(new Vector3(t.x*1e3+500,t.y*1e3+500,0),1500);for(const a of[...Object.values(g.attributes),g.index])a.onUpload(function(){this.array=null});
      const m=new Mesh(g,walk?mW:br?mB:mR);m.frustumCulled=false;m.renderOrder=walk?-9.6:-9.4;group.add(m);return m};
    // vỉa hè ven sông: lát từ lan can vào 9 m, nằm dưới mặt đường
    {const X=[],R=[],I=[];for(const p of pave)for(let i=0;i+3<p.length;i+=4){const b=X.length/3;for(const[o,z]of[[-.4,.24],[9,9.6]]){X.push(p[i]+p[i+2]*o,p[i+1]+p[i+3]*o,.02);R.push(z+.3,i/2,0,0)}if(i+7<p.length)I.push(b,b+1,b+2,b+1,b+3,b+2)}
      if(I.length){const g=new BufferGeometry;g.setAttribute('position',new BufferAttribute(new Float32Array(X),3));g.setAttribute('aR',new BufferAttribute(new Float32Array(R),4));g.setAttribute('aQ',new BufferAttribute(new Float32Array(X.length/3*4),4));g.setIndex(I);g.boundingSphere=new Sphere(new Vector3,2e4);const m=new Mesh(g,mW);m.frustumCulled=false;m.renderOrder=-9.7;group.add(m)}}
    // dựng dần theo ô gần người xem để không khựng máy
    for(const t of T.values())tiles.push({x:t.x*1e3+500,y:t.y*1e3+500,make(){this.m=[mesh(t,t.w,t.dw,true),mesh(t,t.r,t.dr,false),mesh(t,t.b,[],false,true)].filter(Boolean)},m:null});
  }
  return{build,ready:()=>tiles.length>0,update(x,y,zoom){group.visible=zoom>16.25&&tiles.length>0;if(!group.visible)return;let b=null,bd=1700;for(const t of tiles){const d=Math.max(Math.abs(t.x-x),Math.abs(t.y-y));if(t.m){ball.center.set(t.x,t.y,5);ball.radius=1100;const v=d<3400&&frustum.intersectsSphere(ball);for(const m of t.m)m.visible=v}else if(d<bd){bd=d;b=t}}b?.make()}};
}
