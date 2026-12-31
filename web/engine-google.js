// Ruột Google Maps: nền, địa điểm, tìm kiếm, chỉ đường, giao thông, Street View.
import {pinEl,I,CATS} from './common.js';
import {palette} from './sun.js';
let boot,bad=false,ready=false,onBad;const REFUSED='Google từ chối khóa API.';
function load(key){
  return boot??=new Promise((ok,no)=>{
    const fail=m=>{boot=null;no(Error(m))};
    window.gm_authFailure=()=>{bad=true;onBad?.();if(ready)window.dispatchEvent(new Event('google-auth-fail'))};
    window.__gm=()=>ok();
    const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?'+new URLSearchParams({...(key?{key}:{}),v:'weekly',loading:'async',language:'vi',region:'VN',callback:'__gm'});
    s.onerror=()=>fail('Không tải được Google Maps. Hãy kiểm tra kết nối mạng.');document.head.append(s);setTimeout(()=>fail('Google Maps phản hồi quá chậm.'),20000)});
}
const MODE={car:'DRIVING',moto:'TWO_WHEELER',foot:'WALKING'};
const BOX={west:106.2,south:10.25,east:106.5,north:10.47};
const icon=m=>{m=m||'';return/UTURN|U_TURN/i.test(m)?I.uturn:/ROUNDABOUT/i.test(m)?I.round:/LEFT/i.test(m)?I.left:/RIGHT/i.test(m)?I.right:I.straight};
const LL=p=>[typeof p.lng==='function'?p.lng():p.lng,typeof p.lat==='function'?p.lat():p.lat];
export async function createGoogle(el,cb,view,layers,cfg,min){
  if(bad)throw Error(REFUSED);
  await load(cfg.googleKey);
  const lib=n=>google.maps.importLibrary(n),[{Map:GMap,Polyline},{AdvancedMarkerElement}]=await Promise.all([lib('maps'),lib('marker')]);
  let L={...layers},shell,spin=0,lines=[],own=[],pins=new Map,trafficOn=false;
  const make=v=>new GMap(el,{center:{lng:v.lng,lat:v.lat},zoom:v.zoom+1,tilt:Math.min(67,v.pitch),heading:v.bearing,mapId:cfg.mapId||'DEMO_MAP_ID',renderingType:'VECTOR',colorScheme:L.night?'DARK':'LIGHT',disableDefaultUI:true,gestureHandling:'greedy',tiltInteractionEnabled:true,headingInteractionEnabled:true,isFractionalZoomEnabled:true,clickableIcons:true,restriction:{latLngBounds:BOX},mapTypeId:L.sat?'hybrid':'roadmap'});
  let map=make(view);const traffic=new google.maps.TrafficLayer;
  await new Promise(r=>{onBad=r;google.maps.event.addListenerOnce(map,'tilesloaded',r);setTimeout(r,8000)});
  if(!bad)await new Promise(r=>{onBad=r;setTimeout(r,600)});
  if(bad)throw Error(REFUSED);
  ready=true;
  const vector=()=>map.getRenderingType?.()==='VECTOR';
  const {makeShell}=await import('./google-deck.js');shell=makeShell(map,vector());shell.set(L);shell.sun(palette(min));
  const pano=()=>map.getStreetView();
  const pos=e=>{const r=el.getBoundingClientRect(),d=e.domEvent;return{lng:e.latLng.lng(),lat:e.latLng.lat(),x:(d?.clientX??r.width/2)-r.left,y:(d?.clientY??r.height/2)-r.top,googleId:e.placeId}};
  map.addListener('click',e=>{if(e.placeId)e.stop();cb.click(pos(e))});map.addListener('contextmenu',e=>cb.menu(pos(e)));
  map.addListener('idle',()=>cb.move());map.addListener('heading_changed',()=>cb.rotate(map.getHeading()||0));
  const stop=()=>{if(spin){cancelAnimationFrame(spin);spin=0;cb.spin?.(false)}};for(const n of['pointerdown','wheel'])el.addEventListener(n,stop,{passive:true});
  const setTraffic=()=>{if(trafficOn!==!!L.traffic){trafficOn=!!L.traffic;traffic.setMap(trafficOn?map:null)}};setTraffic();
  const P=async()=>(await lib('places')).Place;
  const short=p=>({gid:p.id,name:p.displayName,addr:p.formattedAddress||'',lng:p.location?.lng(),lat:p.location?.lat(),sub:p.primaryTypeDisplayName||'',rating:p.rating,ratings:p.userRatingCount});
  return{kind:'google',map,vector,setSun(m){shell.sun(palette(m))},
    getView:()=>{const c=map.getCenter();return{lng:c.lng(),lat:c.lat(),zoom:map.getZoom()-1,pitch:map.getTilt()||0,bearing:map.getHeading()||0}},
    fly(v){stop();map.moveCamera({center:{lng:v.lng,lat:v.lat},zoom:(v.zoom??map.getZoom()-1)+1,tilt:Math.min(67,v.pitch??map.getTilt()??0),heading:v.bearing??map.getHeading()??0})},
    fit(b,pad,pitch){stop();const t=pitch??map.getTilt()??0,g=map.getHeading()??0;map.fitBounds({west:b[0],south:b[1],east:b[2],north:b[3]},pad);google.maps.event.addListenerOnce(map,'idle',()=>map.moveCamera({tilt:Math.min(67,t),heading:g}))},
    // Chỉ vẽ địa điểm do quản trị viên tạo; địa điểm còn lại là của chính Google
    setPlaces(fc){own.forEach(m=>m.map=null);own=L.places?fc.features.filter(f=>f.properties.own).map(f=>{const q=f.properties,m=new AdvancedMarkerElement({map,position:{lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1]},title:q.name,content:pinEl((CATS[q.cat]||CATS.service)[1]),gmpClickable:true});m.addEventListener('gmp-click',()=>cb.click({place:q.id,lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1]}));return m}):[]},
    setPin(id,p,color,onDrag){const o=pins.get(id);if(o)o.map=null;pins.delete(id);if(!p)return;const m=new AdvancedMarkerElement({map,position:{lng:p[0],lat:p[1]},content:id==='me'?Object.assign(document.createElement('div'),{className:'me'}):pinEl(color),gmpDraggable:!!onDrag});if(onDrag)m.addListener('dragend',()=>onDrag(LL(m.position)));pins.set(id,m)},
    setMe(p){this.setPin('me',p&&[p.lng,p.lat])},
    setRoute(rs,on){lines.forEach(l=>l.setMap(null));lines=(rs||[]).map((r,i)=>{const l=new Polyline({map,path:r.path.map(p=>({lng:p[0],lat:p[1]})),strokeColor:i===on?'#2f7df0':'#8fa0a3',strokeWeight:i===on?7:5,zIndex:i===on?5:1});l.addListener('click',()=>cb.route(i));return l})},
    setLayers(n){L={...n};shell.set(L);map.setMapTypeId(L.sat?'hybrid':'roadmap');setTraffic()},
    selectWard(){},
    spin(on){stop();if(!on)return;cb.spin?.(true);let t=performance.now();const f=n=>{map.moveCamera({heading:(map.getHeading()||0)+(n-t)*.006});t=n;spin=requestAnimationFrame(f)};spin=requestAnimationFrame(f)},
    async search(q){const{places}=await(await P()).searchByText({textQuery:q,fields:['id','displayName','formattedAddress','location','primaryTypeDisplayName','rating','userRatingCount'],language:'vi',region:'VN',locationRestriction:BOX,maxResultCount:20});return(places||[]).map(short)},
    async details(id){const p=new(await P())({id,requestedLanguage:'vi'});await p.fetchFields({fields:['id','displayName','formattedAddress','location','primaryTypeDisplayName','rating','userRatingCount','nationalPhoneNumber','websiteURI','regularOpeningHours','photos','googleMapsURI']});const f=p.photos?.[0];return{...short(p),phone:p.nationalPhoneNumber||'',web:p.websiteURI||'',hours:p.regularOpeningHours?.weekdayDescriptions||[],photo:f?.getURI({maxWidth:800}),credit:f?.authorAttributions?.[0]?.displayName,uri:p.googleMapsURI}},
    async route(a,b,mode){const{Route}=await lib('routes'),pt=p=>({lng:p[0],lat:p[1]});
      const{routes}=await Route.computeRoutes({origin:pt(a),destination:pt(b),travelMode:MODE[mode],computeAlternativeRoutes:true,language:'vi',region:'VN',...(mode==='foot'?{}:{routingPreference:'TRAFFIC_AWARE'}),fields:['path','legs','distanceMeters','durationMillis','description']});
      if(!routes?.length)throw Error('Google không tìm được đường đi giữa hai điểm này.');
      return routes.map(r=>({path:r.path.map(LL),d:r.distanceMeters,t:r.durationMillis/1000,via:r.description||'',steps:[...r.legs.flatMap(l=>l.steps.map(s=>({text:s.instructions||'Đi tiếp',icon:icon(s.maneuver),d:s.distanceMeters||0,at:s.path?.length?LL(s.path[0]):a}))),{text:'Đến nơi',icon:I.end,d:0,at:b}]}))},
    async street(p){const{StreetViewService}=await lib('streetView'),r=await new StreetViewService().getPanorama({location:{lng:p[0],lat:p[1]},radius:120}).catch(()=>null);if(!r)return false;const v=pano();v.setOptions({enableCloseButton:true,addressControl:false});v.setPano(r.data.location.pano);v.setVisible(true);return true},
    resize(){}};
}
