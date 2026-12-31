import {GoogleMapsOverlay} from '@deck.gl/google-maps';
import {MVTLayer} from '@deck.gl/geo-layers';
import {GeoJsonLayer} from '@deck.gl/layers';
import {LightingEffect,AmbientLight,DirectionalLight} from '@deck.gl/core';
import {WARD_COLORS} from './common.js';
const Q='?v='+__V__;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// Vỏ 3D phủ lên bản đồ Google: nhà, cầu dây văng và ranh giới phường
export function makeShell(map,interleaved){
  const o=new GoogleMapsOverlay({interleaved});o.setMap(map);
  const material={ambient:.42,diffuse:.5,shininess:8,specularColor:[40,40,40]};
  // Google chỉ vẽ khi máy quay đổi: chủ động yêu cầu vẽ lại cho đến khi lớp phủ tải xong
  let left=0,timer=0;const kick=()=>{left=25;timer||=setInterval(()=>{o._overlay?.requestRedraw?.();if(--left<=0){clearInterval(timer);timer=0}},200)};map.addListener('idle',kick);
  return{sun(P){kick();const K=Math.PI/180,h=Math.max(6,P.alt)*K,a=P.az*K,c=rgb(P.sun);o.setProps({effects:[new LightingEffect({ambient:new AmbientLight({color:c,intensity:.6+P.day*.3}),sun:new DirectionalLight({color:c,intensity:P.alt>-1?.4+P.day*.7:.25,direction:[-Math.sin(a)*Math.cos(h),-Math.cos(a)*Math.cos(h),-Math.sin(h)]})})]})},set(L){kick();const n=L.night,lo=n?[46,68,62]:[232,222,202],hi=n?[128,120,90]:[205,170,128];
    o.setProps({layers:[
      new GeoJsonLayer({id:'wards',data:'/data/wards.json'+Q,visible:L.wards,stroked:true,filled:true,getFillColor:f=>[...rgb(WARD_COLORS[f.properties.id]),22],getLineColor:f=>[...rgb(WARD_COLORS[f.properties.id]),230],getLineWidth:3,lineWidthUnits:'pixels',parameters:{depthCompare:'always'}}),
      new MVTLayer({id:'b3d-'+n,data:location.origin+'/tiles/building/{z}/{x}/{y}.pbf'+Q,minZoom:13,maxZoom:15,extent:[106.28755,10.31928,106.41366,10.40497],visible:L.b3d,binary:false,loadOptions:{core:{worker:false},worker:false},extruded:true,stroked:false,filled:true,getElevation:f=>f.properties.h,getFillColor:f=>{const t=Math.min(1,Math.max(0,(f.properties.h-3)/17));return lo.map((v,i)=>v+(hi[i]-v)*t)},material}),
      new GeoJsonLayer({id:'bridges',data:fetchBridges(),visible:L.b3d,extruded:true,filled:true,stroked:false,getElevation:f=>f.properties.t-f.properties.b,getFillColor:f=>f.properties.k==='cable'?[233,166,60]:f.properties.k==='deck'?[185,183,172]:[240,237,226],material}),
    ]})},destroy(){clearInterval(timer);o.finalize()}};
}
let br;function fetchBridges(){return br??=fetch('/data/bridges.json'+Q).then(r=>r.json()).then(j=>{for(const f of j.features)f.geometry.coordinates=f.geometry.coordinates.map(r=>r.map(p=>[p[0],p[1],f.properties.b]));return j})}
