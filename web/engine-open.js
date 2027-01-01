// Nền bản đồ mở MapLibre: đường nhựa có hạt asphalt, vỉa hè lát gạch terrazzo + viền gạch đỏ chuẩn Mỹ Tho, vạch kẻ QCVN 41:2019 & cầu Rạch Miễu.
import * as ml from '/vendor/maplibre-gl.mjs';
import {CATS,WARD_COLORS,pinEl} from './common.js';
import {palette,mix} from './sun.js';
const Q='?v='+__V__;
ml.setWorkerUrl?.(new URL('/vendor/maplibre-gl-worker.mjs',location.href).href);
const F=['Be Vietnam Pro'],none={type:'FeatureCollection',features:[]};
const W=(a,b,c)=>['interpolate',['exponential',2],['zoom'],11,a,14,b,18,c,22,c*16];
const LIT=['<',['%',['floor',['*',['get','h'],10]],7],2],BAND=[['b-lit',LIT,'lit'],['b-1',['all',['!',LIT],['<',['get','h'],5.5]],'b1'],['b-2',['all',['!',LIT],['>=',['get','h'],5.5],['<',['get','h'],11]],'b2'],['b-3',['all',['!',LIT],['>=',['get','h'],11]],'b3']];
// Giảm fog-ground-blend để ảnh toàn cảnh z11-14.5 trong trẻo, không bị mù xanh bạc
const skyOf=P=>({'sky-color':P.sky,'horizon-color':P.hor,'fog-color':P.hor,'fog-ground-blend':.30,'horizon-fog-blend':.40,'sky-horizon-blend':.78});
const lightOf=P=>({anchor:'map',position:[1.3,P.alt>-1?P.az:200,P.alt>-1?Math.min(78,90-P.alt):40],color:P.sun,intensity:P.power});
function shadeOf(P){const on=P.alt>1.5,m=on?Math.min(24,5.5/Math.tan(P.alt*Math.PI/180)):0,a=(P.az+180)*Math.PI/180,v=z=>['literal',[Math.sin(a)*m*2**z/77000,-Math.cos(a)*m*2**z/77000]];
 return{'fill-opacity':on?.26*Math.min(1,P.alt/8):0,'fill-translate':['interpolate',['exponential',2],['zoom'],14,v(14),20,v(20)],'fill-translate-anchor':'map'}}
// Điểm ảnh trên mỗi mét tại Mỹ Tho (MapLibre: ô 512 px)
const PXM=z=>2**z/76996.6;
// Bề rộng mặt nhựa (m) theo cấp đường, trùng life-worker.js để xe, dải phân cách, vạch qua đường khớp mặt đường
const WC=['match',['get','class'],'motorway',12,'trunk',10,'primary',9,'secondary',7.5,'tertiary',6.5,'unclassified',4.8,'residential',4.6,'living_street',4.4,'service',3.8,'pedestrian',5,'track',3.6,'path',2.4,'footway',2.4,'steps',2,'cycleway',2.6,4];
// Vỉa hè mỗi bên (m): người đi bộ trong life.js đi cách mép nhựa 0,7–2,4 m
const SW=['match',['get','class'],['motorway','trunk','primary'],3.8,['secondary','tertiary'],3.0,['unclassified','residential','living_street'],2.1,0.8];
// Gần (z ≥ 17) vẽ đúng mét thật; xa hơn giữ nét tối thiểu để vẫn đọc được bản đồ
const R=(a,b,m)=>['interpolate',['exponential',2],['zoom'],11,a,14,b,17,['*',m,PXM(17)],22,['*',m,PXM(22)]];
const RZ=m=>['interpolate',['exponential',2],['zoom'],15.5,['*',m,PXM(15.5)],22,['*',m,PXM(22)]];
const MK=m=>['interpolate',['exponential',2],['zoom'],16,Math.max(.75,m*PXM(16)),22,m*PXM(22)];
const OFF=m=>['interpolate',['exponential',2],['zoom'],16,['*',m,PXM(16)],22,['*',m,PXM(22)]];

// Sinh 3 mẫu họa tiết nền trong suốt cho mặt nhựa asphalt, gạch vỉa hè terrazzo và hạt nền đất
function makePatterns(){
  let s=1337;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  // 1. Hạt nhựa asphalt mịn + vệt lốp xe dọc làn
  const a=document.createElement('canvas');a.width=a.height=128;const ax=a.getContext('2d');
  for(let y=0;y<128;y+=2)for(let x=0;x<128;x+=2){
    const r=rnd();
    if(r<.28){ax.fillStyle=`rgba(0,0,0,${(.08+rnd()*.16).toFixed(2)})`;ax.fillRect(x,y,2,2)}
    else if(r>.78){ax.fillStyle=`rgba(255,255,255,${(.05+rnd()*.09).toFixed(2)})`;ax.fillRect(x,y,2,2)}
  }
  // Vệt mòn bánh xe nhẹ dọc hai bên mặt đường
  for(const y of[28,96]){
    const g=ax.createLinearGradient(0,y-14,0,y+14);
    g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(0,0,0,0.13)');g.addColorStop(1,'rgba(0,0,0,0)');
    ax.fillStyle=g;ax.fillRect(0,y-14,128,28);
  }
  // 2. Gạch vỉa hè terrazzo 32x32 với mạch vữa sắc nét
  const p=document.createElement('canvas');p.width=p.height=64;const px=p.getContext('2d');
  px.strokeStyle='rgba(25,30,36,0.22)';px.lineWidth=1;
  for(const v of[.5,32.5]){px.beginPath();px.moveTo(0,v);px.lineTo(64,v);px.moveTo(v,0);px.lineTo(v,64);px.stroke()}
  px.strokeStyle='rgba(255,255,255,0.14)';
  for(const v of[1.5,33.5]){px.beginPath();px.moveTo(0,v);px.lineTo(64,v);px.moveTo(v,0);px.lineTo(v,64);px.stroke()}
  for(let i=0;i<180;i++){px.fillStyle=rnd()<.5?'rgba(0,0,0,0.08)':'rgba(255,255,255,0.08)';px.fillRect(rnd()*64|0,rnd()*64|0,1,1)}
  // 3. Hạt nền đất / sân vườn mịn khi zoom cận cảnh
  const g=document.createElement('canvas');g.width=g.height=128;const gx=g.getContext('2d');
  for(let i=0;i<900;i++){gx.fillStyle=rnd()<.52?'rgba(0,0,0,0.06)':'rgba(255,255,255,0.05)';gx.fillRect(rnd()*128|0,rnd()*128|0,2,2)}
  return{
    'asphalt-grain':ax.getImageData(0,0,128,128),
    'pave-tile':px.getImageData(0,0,64,64),
    'ground-grain':gx.getImageData(0,0,128,128)
  };
}

function style(P){
 const road=(id,cls,w,color,extra={})=>({id,type:'line',source:'base','source-layer':'road',filter:['in',['get','class'],['literal',cls]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':color,'line-width':w,...extra}});
 const mark=(id,filter,color,w,extra={},dash)=>({id,type:'line',source:'marks',minzoom:15.8,filter,layout:{'line-cap':'butt','line-join':'round'},paint:{'line-color':color,'line-width':MK(w),'line-opacity':['interpolate',['linear'],['zoom'],15.8,0,16.5,.92],...(dash?{'line-dasharray':dash}:{}),...extra}});
 const big=['motorway','trunk','primary'],mid=['secondary','tertiary'],min=['unclassified','residential','living_street','service','unknown'],foot=['pedestrian','path','footway','steps','track','cycleway'];
 const land=c=>P[c];
 // Chuyển mượt từ bảng màu bản đồ tổng quan (z14) sang mặt nhựa asphalt chân thực từ z14.9
 const Z=(far,near)=>['interpolate',['linear'],['zoom'],14.0,far,14.9,near];
 const asBig=mix('#1c2229','#424850',P.day);    // Nhựa đại lộ Hùng Vương, 30/4, QL60 — đậm sâu để vạch sơn nổi bật
 const asMid=mix('#232a32','#515861',P.day);    // Nhựa đường thương mại Ấp Bắc, Nam Kỳ Khởi Nghĩa, Nguyễn Trãi
 const asMin=mix('#283039','#5c636c',P.day);    // Đường khu dân cư & hẻm bê tông Mỹ Tho
 const pave=mix('#212931','#cac4b8',P.day);     // Vỉa hè gạch terrazzo xám ấm sạch sẽ
 const curb=mix('#3b444c','#dcd7ce',P.day);     // Bó vỉa bê tông sáng tự nhiên, không chói trắng
 const gutter=mix('#14191f','#2d333a',P.day);   // Rãnh thoát nước sẫm sát bó vỉa
 const brick=mix('#3b2521','#a46858',P.day);    // Viền gạch đỏ đất nung tinh gọn ven bó vỉa Mỹ Tho
 const footC=mix('#273038','#d2ccc0',P.day);    // Lối đi bộ công viên & bờ kè sông Tiền
 const yellowLn=P.dark?'#c49c32':'#f0c030';     // Vạch tim đường vàng chuẩn QCVN 41:2019
 const whiteLn=P.dark?'#98a5b0':'#f5f7f9';      // Vạch phân làn & vạch biên làn xe máy trắng
 const texOp=P.dark?.32:.55;
 return{version:8,sources:{base:{type:'vector',tiles:[location.origin+'/tiles/base/{z}/{x}/{y}.pbf'+Q],minzoom:10,maxzoom:14,bounds:[106.24,10.28,106.46,10.44],attribution:'© OpenStreetMap, Overture Maps'},
  bld:{type:'vector',tiles:[location.origin+'/tiles/building/{z}/{x}/{y}.pbf'+Q],minzoom:13,maxzoom:15,bounds:[106.28755,10.31928,106.41366,10.40497],attribution:'Nhà: Google Open Buildings, Microsoft | Copernicus Sentinel'},
  wards:{type:'geojson',data:'/data/wards.json'+Q},mask:{type:'geojson',data:'/data/mask.json'+Q},bridges:{type:'geojson',data:'/data/bridges.json'+Q},
  places:{type:'geojson',data:none,promoteId:'id'},marks:{type:'geojson',data:'/data/roadmarks.json'+Q,buffer:24,tolerance:.15},route:{type:'geojson',data:none},ground:{type:'image',url:'/data/ground.webp'+Q,coordinates:[[106.24,10.44],[106.46,10.44],[106.46,10.28],[106.24,10.28]]},acc:{type:'geojson',data:none}},
 sky:skyOf(P),light:lightOf(P),
 layers:[{id:'bg',type:'background',paint:{'background-color':P.bg}},
  {id:'land',type:'fill',source:'base','source-layer':'land',paint:{'fill-color':['match',['get','class'],...['tree','farm','park','cemetery','civic'].flatMap(k=>[k,land(k)]),P.built],'fill-antialias':false}},
  // Vệ tinh Sentinel-2 sắc nét ở tổng quan, mờ nhẹ ở cận cảnh (z17+) để hòa với lớp nền vector sạch, hết nhòe điểm ảnh
  {id:'ground',type:'raster',source:'ground',paint:{'raster-opacity':['interpolate',['linear'],['zoom'],15.2,.92,18.2,.50],'raster-brightness-max':.22+.78*P.day,'raster-saturation':-.16*(1-P.day),'raster-hue-rotate':P.gold*-6,'raster-fade-duration':0}},
  {id:'ground-tex',type:'fill',source:'base','source-layer':'land',minzoom:15.8,paint:{'fill-pattern':'ground-grain','fill-opacity':['interpolate',['linear'],['zoom'],15.8,0,17.2,P.dark?.22:.50]}},
  {id:'wl',type:'line',source:'base','source-layer':'waterline',paint:{'line-color':P.wl,'line-width':W(.6,2.2,12)}},
  {id:'water',type:'fill',source:'base','source-layer':'water',paint:{'fill-color':P.water}},
  {id:'mask',type:'fill',source:'mask',paint:{'fill-color':P.mask,'fill-opacity':.50}},
  {id:'ward-fill',type:'fill',source:'wards',paint:{'fill-color':['match',['get','id'],...Object.entries(WARD_COLORS).flat(),'#888'],'fill-opacity':['interpolate',['linear'],['zoom'],11,['case',['boolean',['feature-state','sel'],false],.38,.22],14.5,['case',['boolean',['feature-state','sel'],false],.14,0]]}},
  // Lối đi bộ & bờ kè công viên theo bề rộng thực tế
  road('r-foot-c',foot,R(0,1.0,['+',WC,.8]),P.case),
  road('r-foot',foot,R(0,.65,WC),footC),
  // Vỉa hè (ngoài cùng): bề rộng nhựa + vỉa hè hai bên, đúng mét thật khi nhìn gần
  road('r-min-c',min,R(.6,3.2,['+',WC,['*',2,SW]]),Z(P.case,pave)),
  road('r-mid-c',mid,R(1.8,5.4,['+',WC,['*',2,SW]]),Z(P.case,pave)),
  road('r-big-c',big,R(3.2,8.2,['+',WC,['*',2,SW]]),Z(P.case,pave)),
  // Họa tiết gạch lát terrazzo trên vỉa hè (vẽ trước lòng đường nên chỉ hiện trên vỉa hè)
  {id:'r-pave-tex',type:'line',source:'base','source-layer':'road',minzoom:16.4,filter:['in',['get','class'],['literal',[...big,...mid,'unclassified','residential','living_street']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-pattern':'pave-tile','line-width':RZ(['+',WC,['*',2,SW]]),'line-opacity':['interpolate',['linear'],['zoom'],16.4,0,17.4,P.dark?.22:.55]}},
  // Dải gạch đỏ đất nung tinh gọn ven bó vỉa Mỹ Tho (đường chính & thương mại)
  {id:'r-mid-b',type:'line',source:'base','source-layer':'road',minzoom:15.8,filter:['in',['get','class'],['literal',mid]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':brick,'line-width':RZ(['+',WC,1.25])}},
  {id:'r-big-b',type:'line',source:'base','source-layer':'road',minzoom:15.6,filter:['in',['get','class'],['literal',big]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':brick,'line-width':RZ(['+',WC,1.50])}},
  // Bó vỉa bê tông sáng + rãnh thoát nước sẫm tạo gờ mép đường sắc nét
  {id:'r-curb',type:'line',source:'base','source-layer':'road',minzoom:15.8,filter:['in',['get','class'],['literal',[...big,...mid,'unclassified','residential','living_street']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':curb,'line-width':RZ(['+',WC,.42])}},
  {id:'r-gutter',type:'line',source:'base','source-layer':'road',minzoom:16.2,filter:['in',['get','class'],['literal',[...big,...mid]]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':gutter,'line-width':RZ(['+',WC,.14])}},
  // Lòng đường nhựa asphalt & hẻm bê tông sắc nét
  road('r-min',min,R(.35,2.1,WC),Z(P.minor,asMin)),
  road('r-mid',mid,R(1.2,4.0,['-',WC,.25]),Z(P.mid,asMid)),
  road('r-big',big,R(2.2,6.2,['-',WC,.25]),Z(P.big,asBig)),
  // Họa tiết hạt nhựa asphalt + vệt bánh xe (lớp mỏng bán trong suốt phủ lên mặt nhựa)
  {id:'r-tex-min',type:'line',source:'base','source-layer':'road',minzoom:16.2,filter:['in',['get','class'],['literal',min]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-pattern':'asphalt-grain','line-width':RZ(WC),'line-opacity':['interpolate',['linear'],['zoom'],16.2,0,17.4,texOp*.75]}},
  {id:'r-tex-mid',type:'line',source:'base','source-layer':'road',minzoom:15.8,filter:['in',['get','class'],['literal',mid]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-pattern':'asphalt-grain','line-width':RZ(['-',WC,.25]),'line-opacity':['interpolate',['linear'],['zoom'],15.8,0,17.0,texOp]}},
  {id:'r-tex-big',type:'line',source:'base','source-layer':'road',minzoom:15.6,filter:['in',['get','class'],['literal',big]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-pattern':'asphalt-grain','line-width':RZ(['-',WC,.25]),'line-opacity':['interpolate',['linear'],['zoom'],15.6,0,16.8,texOp]}},
  // Vạch kẻ đường QCVN 41:2019 dựng từ đồ thị đường, cắt gọn trước giao lộ (tools/build_roads.mjs)
  // Vạch biên trắng liền hai mép đường chính & đường thương mại
  mark('m-edge-l',['all',['==',['get','k'],'main'],['<=',['get','c'],3]],whiteLn,.15,{'line-offset':OFF(['-',['/',['get','w'],2],.55])}),
  mark('m-edge-r',['all',['==',['get','k'],'main'],['<=',['get','c'],3]],whiteLn,.15,{'line-offset':OFF(['-',.55,['/',['get','w'],2]])}),
  // Vạch tim vàng đôi liền trên quốc lộ / đại lộ hai chiều
  mark('m-yel-dl',['all',['==',['get','k'],'main'],['==',['get','t'],1],['<=',['get','c'],2]],yellowLn,.13,{'line-offset':OFF(.16)}),
  mark('m-yel-dr',['all',['==',['get','k'],'main'],['==',['get','t'],1],['<=',['get','c'],2]],yellowLn,.13,{'line-offset':OFF(-.16)}),
  // Vạch tim vàng đứt giữa đoạn + vàng liền 10 m trước giao lộ trên đường phố hai chiều
  mark('m-yel-d',['all',['==',['get','k'],'main'],['==',['get','t'],1],['>',['get','c'],2]],yellowLn,.16,{},['literal',[16,20]]),
  mark('m-yel-app',['==',['get','k'],'app'],yellowLn,.16),
  // Vạch chia làn trắng đứt: giữa đường một chiều (mỗi nhánh đường đôi) và hai bên tim trên đại lộ hai chiều rộng
  mark('m-lane',['all',['==',['get','k'],'main'],['==',['get','t'],0]],whiteLn,.15,{},['literal',[12,22]]),
  mark('m-lane-l',['all',['==',['get','k'],'main'],['==',['get','t'],1],['>=',['get','w'],9]],whiteLn,.15,{'line-offset':OFF(['/',['get','w'],4])},['literal',[12,22]]),
  mark('m-lane-r',['all',['==',['get','k'],'main'],['==',['get','t'],1],['>=',['get','w'],9]],whiteLn,.15,{'line-offset':OFF(['/',['get','w'],-4])},['literal',[12,22]]),
  {id:'ward-line',type:'line',source:'wards',layout:{'line-join':'round'},paint:{'line-color':['match',['get','id'],...Object.entries(WARD_COLORS).flat(),'#888'],'line-width':['interpolate',['linear'],['zoom'],11,1.6,16,2],'line-dasharray':[4,2],'line-opacity':['interpolate',['linear'],['zoom'],14,.9,15.8,.2]}},
  {id:'shade',type:'fill',source:'bld','source-layer':'building',minzoom:14.5,paint:{'fill-color':'#111e24','fill-antialias':false,...shadeOf(P)}},
  ...BAND.map(([id,f,k])=>({id,type:'fill-extrusion',source:'bld','source-layer':'building',minzoom:13.3,filter:f,paint:{'fill-extrusion-color':k==='lit'?mix(P.b2,P.lit,1-P.day):P[k],'fill-extrusion-height':['interpolate',['linear'],['zoom'],13.3,0,13.9,['get','h']],'fill-extrusion-vertical-gradient':true}})),
  // Cầu Rạch Miễu: trụ bê tông trắng kem, dây văng trắng bạc (đúng ảnh Street View!), mặt cầu nhựa xám
  {id:'bridges',type:'fill-extrusion',source:'bridges',minzoom:12,paint:{'fill-extrusion-color':['match',['get','k'],'deck',P.deck,'cable',P.dark?'#9fb0bc':'#edf1f5',P.pier],'fill-extrusion-base':['get','b'],'fill-extrusion-height':['get','t']}},
  {id:'acc',type:'fill',source:'acc',paint:{'fill-color':'#1f8ff0','fill-opacity':.16}},{id:'acc-l',type:'line',source:'acc',paint:{'line-color':'#1f8ff0','line-width':2,'line-opacity':.55}},
  {id:'route-c',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round','line-sort-key':['get','on']},paint:{'line-color':['case',['==',['get','on'],1],'#0a3b7c','#6c797e'],'line-width':W(6,9,20)}},
  {id:'route',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round','line-sort-key':['get','on']},paint:{'line-color':['case',['==',['get','on'],1],'#2b7ff0','#adb9bc'],'line-width':W(4,6,15)}},
  {id:'l-water',type:'symbol',source:'base','source-layer':'waterline',minzoom:12,filter:['!=',['get','name'],''],layout:{'symbol-placement':'line','text-field':['get','name'],'text-font':F,'text-size':12,'text-letter-spacing':.08,'symbol-spacing':520},paint:{'text-color':P.wt,'text-halo-color':P.water,'text-halo-width':1.2}},
  {id:'l-road',type:'symbol',source:'base','source-layer':'road',minzoom:13.2,filter:['!=',['get','name'],''],layout:{'symbol-placement':'line','symbol-sort-key':['get','rank'],'text-field':['get','name'],'text-font':F,'text-size':['interpolate',['linear'],['zoom'],13,10.5,18,13.5],'symbol-spacing':460},paint:{'text-color':P.text,'text-halo-color':P.halo,'text-halo-width':1.8,'text-opacity':['interpolate',['linear'],['zoom'],18.6,1,19.4,0]}},
  {id:'places',type:'symbol',source:'places',filter:['<=',['get','rank'],['step',['zoom'],0,16.4,1,17.2,2,17.8,3,18.4,4,19.0,5]],layout:{'icon-image':['get','cat'],'icon-size':['interpolate',['linear'],['zoom'],13,['case',['==',['get','own'],1],.48,.30],17,['case',['==',['get','own'],1],.54,.40]],'symbol-sort-key':['get','rank'],'text-field':['get','name'],'text-font':F,'text-size':11,'text-max-width':8.5,'text-anchor':'top','text-offset':[0,1.05],'text-optional':true,'icon-padding':28,'text-padding':14},paint:{'text-color':P.dark?P.text:['match',['get','cat'],...Object.entries(CATS).flatMap(([k,v])=>[k,mix(v[1],'#142029',.42)]),P.text],'text-halo-color':P.dark?P.halo:'#ffffff','text-halo-width':1.8}},
  {id:'l-ward',type:'symbol',source:'wards',maxzoom:14.2,layout:{'text-field':['concat','Phường\n',['get','name']],'text-font':F,'text-size':['interpolate',['linear'],['zoom'],10,12,13,20],'text-line-height':1.1,'text-allow-overlap':true},paint:{'text-color':P.text,'text-halo-color':P.halo,'text-halo-width':2}}]};
}
const iconImg=(color,d)=>{const c=document.createElement('canvas');c.width=c.height=56;const x=c.getContext('2d');x.fillStyle='#fff';x.beginPath();x.arc(28,28,26,0,7);x.fill();x.fillStyle=color;x.beginPath();x.arc(28,28,22.5,0,7);x.fill();x.translate(12,12);x.scale(32/24,32/24);x.strokeStyle='#fff';x.lineWidth=2;x.lineCap=x.lineJoin='round';x.stroke(new Path2D(d));return x.getImageData(0,0,56,56)};
export async function createOpen(el,cb,view,layers,min){
  await Promise.all([400,700].map(w=>document.fonts.load(`${w} 16px "Be Vietnam Pro"`,'Phường ẠƯđ abc')));
  let P=palette(min),L={...layers},data=none,routes=none,sel=null,spin=0,own=false,paved=false,zmin={},riding=false,life=null;
  const map=new ml.Map({container:el,style:style(P),center:[view.lng,view.lat],zoom:view.zoom,pitch:view.pitch,bearing:view.bearing,maxPitch:84,canvasContextAttributes:{antialias:true},pixelRatio:Math.min(2,devicePixelRatio),fadeDuration:150,refreshExpiredTiles:false,cancelPendingTileRequestsWhileZooming:true,minZoom:10.6,maxZoom:19.5,maxBounds:[[106.2,10.25],[106.5,10.47]],attributionControl:{compact:true},locale:{'AttributionControl.ToggleAttribution':'Nguồn dữ liệu','Map.Title':'Bản đồ 3D'}});
  const pins=new Map,pats=makePatterns();
  const refresh=()=>{
    for(const[k,img]of Object.entries(pats))if(!map.hasImage(k))map.addImage(k,img,{pixelRatio:2});
    for(const[k,v]of Object.entries(CATS))if(!map.hasImage(k))map.addImage(k,iconImg(v[1],v[2]),{pixelRatio:1});
    map.getSource('places')?.setData(data);map.getSource('route')?.setData(routes);show();if(sel)map.setFeatureState({source:'wards',id:sel},{sel:true})};
  // nhìn gần (từ zoom 16,4) thì roads.js vẽ mặt đường và vạch kẻ, nên ẩn các lớp chi tiết r-*, m-* của nền để không chồng hai lần
  const show=()=>{const v=(id,on)=>map.getLayer(id)&&map.setLayoutProperty(id,'visibility',on?'visible':'none');for(const b of BAND)v(b[0],L.b3d&&!own);v('shade',L.b3d&&!own);for(const y of map.getStyle().layers)if(/^(m-|r-(?!(foot|min|mid|big)(-c)?$))/.test(y.id)){const m=zmin[y.id]??=y.minzoom??0;map.setLayerZoomRange(y.id,paved?Math.min(m,16.3):m,paved?16.4:24)}v('bridges',L.b3d);for(const i of['ward-fill','ward-line','l-ward','mask'])v(i,L.wards);v('places',L.places&&!riding);v('l-road',!riding);v('l-water',!riding)};
  map.on('styleimagemissing',e=>{if(pats[e.id])map.addImage(e.id,pats[e.id],{pixelRatio:2})});
  map.on('style.load',refresh);
  map.on('error',e=>console.warn('map',e.error?.message));
  const stop=()=>{if(spin){cancelAnimationFrame(spin);spin=0;cb.spin?.(false)}};
  for(const e of['mousedown','touchstart','wheel'])map.on(e,stop);
  const at=e=>{const f=map.queryRenderedFeatures(e.point,{layers:['places']})[0];return{lng:e.lngLat.lng,lat:e.lngLat.lat,x:e.point.x,y:e.point.y,place:f?.properties.id,ward:map.getZoom()<13.5?map.queryRenderedFeatures(e.point,{layers:['ward-fill']})[0]?.properties.id:null}};
  map.on('click',e=>{const r=map.queryRenderedFeatures(e.point,{layers:['route-c']}).find(f=>!f.properties.on);r?cb.route(r.properties.i):cb.click(at(e))});
  map.on('contextmenu',e=>cb.menu(at(e)));
  let press;map.on('touchstart',e=>{clearTimeout(press);if(e.points.length===1)press=setTimeout(()=>cb.menu(at(e)),600)});for(const n of['touchend','touchmove','touchcancel'])map.on(n,()=>clearTimeout(press));
  map.on('mousemove','places',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','places',()=>map.getCanvas().style.cursor='');
  map.on('moveend',()=>riding||cb.move());map.on('zoom',()=>el.toggleAttribute('data-near',map.getZoom()>16.4||map.getZoom()<12.6));map.on('rotate',()=>cb.rotate(map.getBearing()));
  await new Promise(r=>map.once('style.load',r));
  map.once('idle',()=>{const d=el.querySelector('.maplibregl-ctrl-attrib');if(d&&innerWidth<=1700){d.classList.remove('maplibregl-compact-show');d.removeAttribute('open')}});
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const orb=document.createElement('div');orb.className='orb';el.append(orb);
  const drawSun=()=>{const K=Math.PI/180,b=map.getBearing()*K,e=(map.getPitch()-90)*K,a=P.az*K,h=P.alt*K,v=[Math.sin(a)*Math.cos(h),Math.cos(a)*Math.cos(h),Math.sin(h)];
    const f=[Math.sin(b)*Math.cos(e),Math.cos(b)*Math.cos(e),Math.sin(e)],r=[Math.cos(b),-Math.sin(b),0],u=[-Math.sin(b)*Math.sin(e),-Math.cos(b)*Math.sin(e),Math.cos(e)],dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2],d=dot(v,f);
    if((life&&L.life!==false)||d<=.05||P.alt<-1.2){orb.style.display='none';return}const pd=map.getPadding(),W=el.clientWidth,H=el.clientHeight,fl=H/2/Math.tan((map.getVerticalFieldOfView?.()??36.87)/2*K),x=(pd.left+W-pd.right)/2+dot(v,r)/d*fl,y=(pd.top+H-pd.bottom)/2-dot(v,u)/d*fl;
    orb.style.display=x<-300||x>W+300||y<-300?'none':'block';orb.style.transform=`translate(${x}px,${y}px)`;orb.style.opacity=Math.min(1,(P.alt+1.2)/1.5);orb.style.setProperty('--s',P.sun);orb.style.setProperty('--g',P.gold)};
  map.on('render',drawSun);let last=null;
  const paint=()=>{el.style.background=P.hor;const n=style(P);map.setSky(n.sky);map.setLight(n.light);n.layers.forEach((l,i)=>{for(const k in l.paint){const v=JSON.stringify(l.paint[k]);if(last?.[i]?.[k]!==v){if(last)map.setPaintProperty(l.id,k,l.paint[k],{validate:false});((last??=[])[i]??={})[k]=v}}})};
  el.style.background=P.hor;last=style(P).layers.map(l=>Object.fromEntries(Object.entries(l.paint).map(([k,v])=>[k,JSON.stringify(v)])));
  const wake=async()=>{try{const{createLife}=await import('./life.js');life=await createLife(map,'acc','mask',{calm,quality:L.quality||'auto',move:L.move!==false,onRoads:o=>{if(paved!==o){paved=o;show()}},onBuildings:o=>{if(own!==o){own=o;show()}},onReady:()=>cb.ready?.()});life.sun(P);life.places(data.features);life.set({on:L.life!==false,b3d:L.b3d,places:L.places})}catch(e){console.warn('life',e)}};
  map.loaded()?wake():map.once('idle',wake);setTimeout(()=>life||map.loaded()||wake(),6000);
  return{kind:'open',map,get life(){return life},
    ride(p,f){stop();if(!life?.ride.ready()||!life.ride.start(p[0],p[1],f))return false;map.setPadding({left:0,right:0,top:0,bottom:0});riding=true;show();for(const h of['scrollZoom','dragPan','dragRotate','doubleClickZoom','touchZoomRotate','keyboard'])map[h].disable();return true},
    endRide(){if(!riding)return;const r=life.ride.stop();riding=false;show();for(const h of['scrollZoom','dragPan','dragRotate','doubleClickZoom','touchZoomRotate','keyboard'])map[h].enable();map.jumpTo({center:[r.lng,r.lat],zoom:19.4,pitch:74,bearing:r.bearing,elevation:0});map.setMaxZoom(19.5);map.flyTo({center:[r.lng,r.lat],zoom:16.6,pitch:62,duration:calm?0:1800})},
    setSun(m){P=palette(m);paint();life?.sun(P)},
    getView:()=>{const c=map.getCenter();return{lng:c.lng,lat:c.lat,zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing()}},
    fly(v,pad){stop();map[calm?'jumpTo':'flyTo']({center:[v.lng,v.lat],zoom:v.zoom??map.getZoom(),pitch:v.pitch??map.getPitch(),bearing:v.bearing??map.getBearing(),padding:pad,speed:1.3,maxDuration:3200})},
    fit(b,pad,pitch){stop();map.fitBounds([[b[0],b[1]],[b[2],b[3]]],{padding:pad,pitch:pitch??map.getPitch(),bearing:map.getBearing(),maxZoom:17,duration:calm?0:1200})},
    setPlaces(fc){data=fc;life?.places(fc.features);map.getSource('places')?.setData(fc)},
    setPin(id,p,color,onDrag){pins.get(id)?.remove();pins.delete(id);if(!p)return;const m=new ml.Marker({element:id==='me'?Object.assign(document.createElement('div'),{className:'me'}):pinEl(color),anchor:id==='me'?'center':'bottom',draggable:!!onDrag}).setLngLat(p).addTo(map);if(onDrag)m.on('dragend',()=>{const l=m.getLngLat();onDrag([l.lng,l.lat])});pins.set(id,m)},
    setMe(p){const old=pins.get('me');if(!p){old?.remove();pins.delete('me');map.getSource('acc')?.setData(none);return}
      if(old)old.setLngLat([p.lng,p.lat]);else{const e=document.createElement('div');e.className='me';e.append(document.createElement('i'));pins.set('me',new ml.Marker({element:e,rotationAlignment:'map',pitchAlignment:'map',opacityWhenCovered:'1'}).setLngLat([p.lng,p.lat]).addTo(map))}
      const m=pins.get('me');m.getElement().toggleAttribute('data-h',p.head!=null);if(p.head!=null)m.setRotation(p.head);const c=[];for(let i=0;i<=48;i++){const a=i/48*6.2832;c.push([p.lng+Math.cos(a)*p.acc/109500,p.lat+Math.sin(a)*p.acc/110600])}
      map.getSource('acc')?.setData({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[c]}})},
    setRoute(rs,on){routes={type:'FeatureCollection',features:(rs||[]).map((r,i)=>({type:'Feature',properties:{i,on:+(i===on)},geometry:{type:'LineString',coordinates:r.path}}))};map.getSource('route')?.setData(routes)},
    setLayers(n){if(life&&n.quality!==L.quality)life.quality(n.quality||'auto');L={...n};life?.set({on:L.life!==false,b3d:L.b3d,places:L.places,move:L.move!==false});show()},
    marks(list,fn){for(const p of list){const e=document.createElement('button');e.type='button';e.className='mark';e.textContent=p.short;e.onclick=x=>{x.stopPropagation();fn(p)};new ml.Marker({element:e,anchor:'bottom',opacityWhenCovered:'1'}).setLngLat([p.lng,p.lat]).addTo(map)}},
    selectWard(i){if(sel)map.setFeatureState({source:'wards',id:sel},{sel:false});sel=i;if(i)map.setFeatureState({source:'wards',id:i},{sel:true})},
    spin(on){stop();if(!on)return;cb.spin?.(true);let t=performance.now();const f=n=>{map.setBearing(map.getBearing()+(n-t)*.006);t=n;spin=requestAnimationFrame(f)};spin=requestAnimationFrame(f)},
    resize:()=>map.resize()};
}