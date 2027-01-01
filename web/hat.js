// Hạt: bụi nắng lơ lửng quanh máy quay, khói bếp xe đẩy, khói xả và bụi cuốn sau bánh xe. Chuyển động tính hết trong vertex shader.
import {BufferGeometry,Float32BufferAttribute,PlaneGeometry,Points} from 'three';
export function createHat({G,put,flush,smL,u,blend,front}){
  const n=420,P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=Math.random();const g=new BufferGeometry;g.setAttribute('position',new Float32BufferAttribute(P,3));
  const bui=new Points(g,smL(`varying float vA;void main(){vec3 B=vec3(34.,34.,11.),w=vec3(uT*.5+sin(uT*.3+position.z*40.)*.5,uT*.22+cos(uT*.25+position.x*40.)*.5,sin(uT*.4+position.y*30.)*.5);
   vec3 p=uCam+mod(position*B+w-uCam,B)-B*.5;float d=distance(p,uCam);gl_Position=projectionMatrix*vec4(p,1.);gl_PointSize=clamp((14.+22.*fract(position.x*71.))/d,1.,7.)*uPx;
   float s=pow(max(dot(normalize(p-uCam),uSun),0.),3.);vA=step(.15,p.z)*smoothstep(1.,4.,d)*smoothstep(17.,9.,d)*(.10+.9*s)*(.25*uDay+1.3*uGold)*step(-.02,uSun.z)*(.6+.4*sin(uT*2.+position.y*60.));}`,
   `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.),uSunC,.7)*pow(max(1.-r,0.),1.5)*vA*.6,0.);}`,u,blend));
  bui.frustumCulled=false;bui.renderOrder=6;front.add(bui);
  // iS: cỡ, loại (0 khói bếp lặp lại, 1 bụi đất, 2 khói xả), giờ sinh, độ đậm
  const khoi=G(new PlaneGeometry(1,1),260,{},smL(`attribute vec4 iP,iS;varying vec2 vU;varying float vA,vL,vS;varying vec3 vW;void main(){float l=iS.y,t=l<.5?fract(uT*.2+iP.w):(uT-iS.z)/(l<1.5?1.3:.9);vL=l;vS=iP.w;
   vA=t<0.||t>1.?0.:smoothstep(0.,.15,t)*pow(1.-t,1.4)*iS.w;vec3 c=iP.xyz;float r=iS.x*(.35+1.5*t);if(l<.5)c+=vec3(.5*t*t+.12*sin(uT+iP.w*20.)*t,.3*t,1.9*t);else c+=vec3(sin(iP.w*40.)*.4*t,cos(iP.w*40.)*.4*t,(l<1.5?.7:.35)*t);
   vec3 V=normalize(uCam-c),R=normalize(cross(vec3(0.,0.,1.),V)),U=cross(V,R);if(vA<=0.)r=0.;vec3 p=c+(R*position.x+U*position.y)*r;vW=p;vU=position.xy*2.;gl_Position=projectionMatrix*vec4(p,1.);}`,
   `varying vec2 vU;varying float vA,vL,vS;varying vec3 vW;void main(){float r=length(vU),a=smoothstep(1.,.1,r+(ns(vU*2.2+vS*9.+uT*.3)-.5)*.7)*vA*smoothstep(.6,2.5,distance(vW,uCam));vec3 c=vL<.5?vec3(.92):vL<1.5?vec3(.72,.63,.50):vec3(.62);c*=mix(vec3(.16,.17,.2),mix(vec3(.92),uSunC*1.25,uGold),uDay);gl_FragColor=vec4(c*a,a);}`,u,blend));
  khoi.m.renderOrder=5.5;khoi.m.frustumCulled=false;
  const vong=[];let hen=0;
  return{mats:()=>[bui.material,khoi.m.material],
    ve(xe,me,dt,q,z){
      const gan=z>17&&q>0;bui.visible=gan&&u.uCam.value.z<45;g.setDrawRange(0,q>1?n:180);khoi.m.visible=gan;if(!gan)return;
      const t=u.uT.value;if(me&&!me.walk&&(hen-=dt)<0){const v=Math.abs(me.v),bui2=v>3&&(!me.gr?.on||me.slip>2.2),xa=!bui2&&me.xanh!==true&&v<9;if(bui2||xa){hen=bui2?.05:.16;const b=me.t==='moto'?.8:2,r=()=>(Math.random()-.5)*.3;vong.push([me.x-Math.cos(me.h)*b+r(),me.y-Math.sin(me.h)*b+r(),me.z+.2,Math.random(),bui2?.9:.32,bui2?1:2,t,bui2?.5:.22]);if(vong.length>40)vong.shift()}else hen=.1}
      khoi.n=0;const them=(...a)=>{const i=khoi.n;if(i>=khoi.max)return;khoi.n++;khoi.p.set(a.slice(0,4),i*4);khoi.s.set(a.slice(4),i*4)};
      for(let i=0;i<xe.n;i++){const x=xe.p[i*4],y=xe.p[i*4+1];if(Math.hypot(x-u.uCam.value.x,y-u.uCam.value.y)>90)continue;for(let k=0;k<5;k++)them(x+Math.cos(xe.p[i*4+3])*.3,y+Math.sin(xe.p[i*4+3])*.3,1.25,k/5+i*.13,.75,0,0,.34)}
      for(const v of vong)if(t-v[6]<1.4)them(...v);flush(khoi,false)}};
}
