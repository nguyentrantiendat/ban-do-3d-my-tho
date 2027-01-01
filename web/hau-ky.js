// Ánh sáng nâng cao cho bản đồ: HDRI bầu trời tự nướng, phản chiếu mặt phẳng trên sông, tia nắng và quầng sáng (bloom).
import {FramebufferTexture,HalfFloatType,LinearFilter,LinearMipmapLinearFilter,Matrix4,Mesh,RepeatWrapping,Scene,ShaderMaterial,Vector2,Vector4,WebGLRenderTarget,CustomBlending,NoBlending,OneFactor,ClampToEdgeWrapping,DepthTexture,UnsignedIntType} from 'three';
const VS=`varying vec2 vN;void main(){vN=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,H='precision highp float;varying vec2 vN;';

// troi: mã GLSL của hàm vec3 troi(vec3 d), dùng chung với bầu trời đang vẽ
export function createHauKy({tri,cam,u,sky,head,troi}){
  const mat=(f,uni,o={})=>new ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:uni,depthTest:false,depthWrite:false,...o});
  const canh=new Scene,tam=new Mesh(tri);tam.frustumCulled=false;canh.add(tam);
  // three giữ cỡ khung lúc khởi tạo, còn canvas là của MapLibre và đổi cỡ theo cửa sổ, nên vẽ ra màn hình phải đặt lại khung
  const khung=R=>{const gl=R.getContext(),k=R.getPixelRatio();R.setViewport(0,0,gl.drawingBufferWidth/k,gl.drawingBufferHeight/k)};
  const ve=(R,m,rt)=>{tam.material=m;if(!rt)khung(R);R.setRenderTarget(rt);R.render(canh,cam)};

  // ---- HDRI: nướng bầu trời hiện tại (có mặt trời sáng gấp nhiều lần màu trắng) ra ảnh toàn cảnh, mip thấp dùng làm ánh sáng môi trường
  const moi=new WebGLRenderTarget(256,128,{type:HalfFloatType,generateMipmaps:true,minFilter:LinearMipmapLinearFilter,magFilter:LinearFilter,wrapS:RepeatWrapping,depthBuffer:false});
  const moiM=mat(head+troi+`varying vec2 vN;void main(){float a=(vN.x-.5)*6.2831853,b=(vN.y-.5)*3.1415927;vec3 d=vec3(cos(a)*cos(b),sin(a)*cos(b),sin(b));
   vec3 tr=pow(max(troi(normalize(vec3(d.xy,max(d.z,.01)))),0.),vec3(2.2))*(.42+.58*uDay);float s=max(dot(d,uSun),0.);tr+=pow(max(uSunC,0.),vec3(2.2))*(pow(s,420.)*26.+pow(s,24.)*.9)*uSunOn;
   vec3 dat=vec3(.17,.16,.135)*(pow(max(uHor,0.),vec3(2.2))*.5+uSunC*max(uSun.z,0.)*.9);gl_FragColor=vec4(mix(dat,tr,smoothstep(-.06,.02,d.z)),1.);}`,sky);
  let moiKey='',moiT=-1e9;
  function nuong(R){const S=u.uSun.value,k=S.x.toFixed(3)+S.z.toFixed(3)+u.uDay.value.toFixed(2),n=performance.now();if(k===moiKey&&n-moiT<9000||n-moiT<120)return;moiKey=k;moiT=n;R.resetState();ve(R,moiM,moi);R.setRenderTarget(null);u.uEnv.value=moi.texture;u.uEnvOn.value=1}

  // ---- phản chiếu mặt phẳng: vẽ cảnh lật qua mặt nước z = 0
  const lat=new Matrix4().makeScale(1,1,-1),P0=new Matrix4,me0=new Vector4,size=new Vector2;let guong=null;
  function phan(R,scene,nhin,ti,muc){
    const gl=R.getContext(),w=Math.max(64,Math.round(gl.drawingBufferWidth*ti)),h=Math.max(64,Math.round(gl.drawingBufferHeight*ti));
    if(!guong||guong.width!==w||guong.height!==h){guong?.dispose();guong=new WebGLRenderTarget(w,h,{minFilter:LinearFilter,magFilter:LinearFilter})}
    const cu=scene.children.map(o=>o.visible);for(const o of scene.children)o.visible=o.visible&&nhin.has(o);
    P0.copy(cam.projectionMatrix);cam.projectionMatrix.multiply(lat);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();me0.copy(u.uMe.value);u.uMe.value.w=0;u.uCam.value.z*=-1;
    // ảnh gương đảo chiều tam giác, nên đảo luôn mặt trước để không bị loại nhầm
    const ff=gl.frontFace,dr=gl.getParameter(gl.DEPTH_RANGE);gl.frontFace=x=>ff.call(gl,x===gl.CW?gl.CCW:gl.CW);
    try{R.resetState();gl.depthRange(0,1);R.setRenderTarget(guong);R.setClearColor(0,0);R.clear();R.render(scene,cam)}
    finally{gl.frontFace=ff;R.setRenderTarget(null);R.resetState();gl.depthRange(dr[0],dr[1]);cam.projectionMatrix.copy(P0);cam.projectionMatrixInverse.copy(P0).invert();u.uCam.value.z*=-1;u.uMe.value.copy(me0);scene.children.forEach((o,i)=>o.visible=cu[i])}
    u.uRef.value=guong.texture;u.uRefP.value.set(1/gl.drawingBufferWidth,1/gl.drawingBufferHeight,muc);
  }

  // ---- quầng sáng và tia nắng: chép khung hình, lọc phần sáng ở 1/4 cỡ, làm nhoè, cộng lại
  const A={uTex:{value:null},uD:{value:new Vector2},uNg:{value:.9},uS:{value:new Vector2},uK:{value:0},uB:{value:null},uC:{value:null},uM:{value:1},uMau:{value:u.uSunC.value},uTi:{value:1}};
  const loc=mat(H+`uniform sampler2D uTex;uniform vec2 uD;uniform float uNg;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 t=texture2D(uTex,vN+o*uD).rgb;c+=t*smoothstep(uNg,1.,max(t.r,max(t.g,t.b)))*.25;}gl_FragColor=vec4(c,1.);}`,A);
  const nhoe=mat(H+`uniform sampler2D uTex;uniform vec2 uD;void main(){vec3 c=texture2D(uTex,vN).rgb*.227;c+=(texture2D(uTex,vN+uD*1.385).rgb+texture2D(uTex,vN-uD*1.385).rgb)*.316;c+=(texture2D(uTex,vN+uD*3.231).rgb+texture2D(uTex,vN-uD*3.231).rgb)*.0702;gl_FragColor=vec4(c,1.);}`,A);
  // tia nắng xuyên khe: gom phần trời sáng theo hướng về mặt trời, nhà và cây che thì thành vệt tối
  const tia=mat(H+`uniform sampler2D uTex;uniform vec2 uS;uniform float uTi;uniform vec3 uMau;void main(){vec2 d=(uS-vN)/26.,p=vN+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);vec3 c=vec3(0.);float w=1.;for(int i=0;i<26;i++){vec3 t=texture2D(uTex,clamp(p,0.,1.)).rgb;vec2 q=(p-uS)*vec2(uTi,1.);c+=t*t*w*exp(-dot(q,q)*5.);w*=.945;p+=d;}gl_FragColor=vec4(c/26.*uMau,1.);}`,A);
  const cong=mat(H+`uniform sampler2D uTex,uB,uC;uniform float uK,uM;void main(){vec3 c=(texture2D(uTex,vN).rgb*.55+texture2D(uB,vN).rgb*.75)*uM+texture2D(uC,vN).rgb*uK;gl_FragColor=vec4(c,0.);}`,A,{transparent:true,blending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor});
  // ---- lượt cuối: nhoè chuyển động, xoá phông, bóng khe; cần ảnh chiều sâu ở mức Cao, mức thường coi cảnh là mặt đất phẳng
  const Z={uTex:{value:null},uZ:{value:null},uCoZ:{value:0},uInv:{value:new Matrix4},uVP:{value:new Matrix4},uTr:{value:new Matrix4},uCam:u.uCam,uMs:{value:new Vector4(0,0,0,0)},uMot:{value:0},uDof:{value:new Vector2},uAo:{value:0},uPx2:{value:new Vector2}};
  const cuoi=mat(H+`uniform sampler2D uTex,uZ;uniform mat4 uInv,uVP,uTr;uniform vec3 uCam;uniform vec4 uMs;uniform float uCoZ,uMot,uAo;uniform vec2 uDof,uPx2;
   vec3 cho(vec2 q,out float co){co=0.;if(uCoZ>.5){float z=texture2D(uZ,q).r;if(z<.99999){vec4 a=uInv*vec4(q*2.-1.,z*2.-1.,1.);co=1.;return a.xyz/a.w;}}
    vec4 a=uInv*vec4(q*2.-1.,.9,1.);vec3 r=normalize(a.xyz/a.w-uCam);float t=r.z<-.0005?uCam.z/-r.z:1e5;return uCam+r*min(t,uCoZ>.5?4000.:60.);}
   float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
   void main(){float co;vec3 p=cho(vN,co);float D=distance(p,uCam),g=ign(gl_FragCoord.xy);vec3 c=texture2D(uTex,vN).rgb;
    if(uDof.y>0.){float r=smoothstep(uDof.x*2.2,uDof.x*11.,D)*uDof.y;if(r>.3){float w=1.;for(int i=0;i<12;i++){float a=(float(i)+g)*2.39996,l=sqrt((float(i)+.5)/12.)*r;vec2 q=vN+vec2(cos(a),sin(a))*l*uPx2;vec3 s=texture2D(uTex,q).rgb;float k=1.+2.5*smoothstep(.75,1.,max(s.r,s.g));c+=s*k;w+=k;}c/=w;}}
    if(uMot>0.){vec4 a=uTr*vec4(p,1.);vec2 v=(vN-(a.xy/a.w*.5+.5))*uMot;float l=length(v);v*=min(1.,.03/max(l,1e-5));vec2 e=(vN-uMs.xy)/max(uMs.zw,vec2(1e-4));v*=smoothstep(.8,1.7,length(e));if(l>.0008){float w=1.;for(int i=0;i<7;i++){vec2 q=vN-v*((float(i)+g)/7.);vec2 f=(q-uMs.xy)/max(uMs.zw,vec2(1e-4));float k=smoothstep(.7,1.2,length(f));c+=texture2D(uTex,q).rgb*k;w+=k;}c/=w;}}
    if(uAo>0.&&D<130.){vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,uCam-p)<0.)n=-n;float o=0.,R=clamp(D*.035,.35,1.6);for(int i=0;i<9;i++){float a=(float(i)+g)*2.39996,h=(float(i)+.5)/9.;vec3 t=normalize(abs(n.z)<.9?cross(n,vec3(0.,0.,1.)):cross(n,vec3(1.,0.,0.))),b=cross(n,t);vec3 s=p+(t*cos(a)*sqrt(1.-h*h)+b*sin(a)*sqrt(1.-h*h)+n*h)*R*mix(.25,1.,fract(g+float(i)*.618))+n*.03;vec4 q=uVP*vec4(s,1.);float e;vec3 x=cho(q.xy/q.w*.5+.5,e);float ds=distance(s,uCam)-distance(x,uCam);o+=step(.04,ds)*smoothstep(R*2.5,R*.6,ds);}
     c*=1.-uAo*o/9.*(1.-smoothstep(70.,130.,D));}
    gl_FragColor=vec4(c,1.);}`,Z,{blending:NoBlending});
  const VP=new Matrix4,cu=new Matrix4;let cuCo=false,cuT=0,zt=null,zOk=false;
  // ảnh chiều sâu nửa cỡ của nhà, công trình, cây; chỉ vẽ ở mức Cao
  function sau(R,scene,nhin){
    const gl=R.getContext(),w=Math.round(gl.drawingBufferWidth*.5),h=Math.round(gl.drawingBufferHeight*.5);zOk=!!nhin;if(!nhin)return;
    if(!zt||zt.width!==w||zt.height!==h){zt?.depthTexture.dispose();zt?.dispose();zt=new WebGLRenderTarget(w,h,{depthTexture:new DepthTexture(w,h,UnsignedIntType)})}
    const hi=scene.children.map(o=>o.visible),dr=gl.getParameter(gl.DEPTH_RANGE);for(const o of scene.children)o.visible=o.visible&&nhin.has(o);
    try{R.resetState();gl.depthRange(0,1);R.setRenderTarget(zt);R.setClearColor(0,0);R.clear();R.render(scene,cam)}finally{R.setRenderTarget(null);R.resetState();gl.depthRange(dr[0],dr[1]);scene.children.forEach((o,i)=>o.visible=hi[i])}
  }

  let anh=null,b=null;const v=new Vector4;
  function quang(R,q,me,tamNhin){
    const gl=R.getContext(),W=gl.drawingBufferWidth,Hh=gl.drawingBufferHeight,S=u.uSun.value,C=u.uCam.value,dem=1-u.uDay.value,vang=u.uGold.value;
    v.set(C.x+S.x*9e3,C.y+S.y*9e3,C.z+S.z*9e3,1).applyMatrix4(cam.projectionMatrix);const x=v.x/v.w*.5+.5,y=v.y/v.w*.5+.5;
    const mep=Math.max(0,1-Math.max(0,Math.abs(x-.5)-.5,Math.abs(y-.5)-.5)*2.2),nang=v.w>0&&S.z>-.02?mep*Math.min(1,(S.z+.02)*12)*(.35+1.1*vang)*Math.max(.25,1-S.z):0,m=Math.min(1,dem*1.25+vang*.55);
    // máy quay khung trước, để biết từng điểm ảnh đã trôi bao nhiêu
    VP.copy(cam.projectionMatrix);const nay=performance.now(),dt=nay-cuT,chay=me&&cuCo&&dt<90&&Math.abs(me.v)>4?Math.min(1,(Math.abs(me.v)-4)/7):0;
    Z.uTr.value.copy(cu);cu.copy(VP);cuCo=!!me;cuT=nay;const coZ=zOk&&q>1,can=chay>0||coZ;
    if(m<.04&&nang<.04&&!can)return;
    if(!anh||anh.image.width!==W||anh.image.height!==Hh){anh?.dispose();anh=new FramebufferTexture(W,Hh);anh.minFilter=anh.magFilter=LinearFilter;anh.generateMipmaps=false;if(b)for(const t of b)t.dispose();const f=k=>new WebGLRenderTarget(Math.max(8,W/k|0),Math.max(8,Hh/k|0),{depthBuffer:false,wrapS:ClampToEdgeWrapping});b=[f(4),f(4),f(10),f(10),f(4)]}
    R.resetState();R.copyFramebufferToTexture(anh);
    if(can){Z.uTex.value=anh;Z.uZ.value=zt?.depthTexture||null;Z.uCoZ.value=coZ?1:0;Z.uVP.value.copy(VP);Z.uInv.value.copy(VP).invert();Z.uMot.value=chay*Math.min(1.4,16.7/Math.max(dt,8)*.5);Z.uPx2.value.set(1/W,1/Hh);Z.uAo.value=coZ?.75:0;
      Z.uDof.value.set(Math.max(9,tamNhin),coZ&&tamNhin<140?Hh/260:0);
      if(me){const e=(z,k)=>{v.set(me.x,me.y,me.z+z,1).applyMatrix4(VP);return k?v.y/v.w*.5+.5:v.x/v.w*.5+.5},a=e(0,1),d=e(2,1),x=e(1,0);Z.uMs.value.set(x,(a+d)/2,Math.abs(d-a)*(me.t==='moto'||me.walk?.5:1.1)*Hh/W,Math.abs(d-a)*.62)}else Z.uMs.value.set(-9,-9,1e-3,1e-3);
      ve(R,cuoi,null);R.resetState()}
    if(m<.04&&nang<.04)return;
    const qua=(src,m2,dst,dx=0,dy=0)=>{A.uTex.value=src;A.uD.value.set(dx,dy);ve(R,m2,dst)},t=i=>b[i].texture,w=i=>1/b[i].width,h=i=>1/b[i].height;
    A.uNg.value=.90-.34*dem-.06*vang;qua(anh,loc,b[0],1/W,1/Hh);
    if(nang>=.04){A.uS.value.set(x,y);A.uTi.value=W/Hh;qua(t(0),tia,b[4])}
    qua(t(0),nhoe,b[1],w(1));qua(t(1),nhoe,b[0],0,h(0));qua(t(0),nhoe,b[2],w(0)*2);qua(t(2),nhoe,b[3],0,h(3)*1.4);qua(t(3),nhoe,b[2],w(3)*1.4);
    R.setRenderTarget(null);R.resetState();A.uTex.value=t(0);A.uB.value=t(2);A.uC.value=t(4);A.uM.value=m*.8;A.uK.value=nang>=.04?nang*1.5:0;ve(R,cong,null);R.resetState();
  }
  return{nuong,phan,quang,sau,mats:()=>[cuoi,moiM,loc,nhoe,tia,cong]};
}
