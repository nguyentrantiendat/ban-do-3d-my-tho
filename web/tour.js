// Trang du lịch: cuộn tới đâu, bản đồ 3D phía sau bay tới đó. Tour nào cũng có thể tự lái xe đi trong chế độ dạo phố.
import {h} from './common.js';
// giờ: phút trong ngày để đổi ánh sáng khi tới điểm này
const NOI=[
  {id:'cho',ten:'Chợ Mỹ Tho',mark:'Chợ Mỹ Tho & Cầu Quay',lng:106.36801,lat:10.35729,zoom:18.9,pitch:64,bearing:-62,gio:450,
    loi:'Khu chợ mái ngói đỏ nằm giữa Nguyễn Huệ, Võ Tánh và Trưng Trắc, sát kênh Bảo Định. Đi buổi sáng là lúc đông vui nhất.',
    noi:'Đây là chợ Mỹ Tho, nằm sát kênh Bảo Định.',xe:[106.36838,10.3570]},
  {id:'quay',ten:'Cầu Quay',mark:'Chợ Mỹ Tho & Cầu Quay',lng:106.36859,lat:10.35585,zoom:19,pitch:70,bearing:28,gio:1125,
    loi:'Cây cầu nhỏ bắc qua kênh Bảo Định, nối Thủ Khoa Huân với Đinh Bộ Lĩnh. Trời tối, dây cầu lên đèn xanh và vàng.',
    noi:'Cầu Quay bắc qua kênh Bảo Định.',xe:[106.36859,10.35585]},
  {id:'song',ten:'Bờ sông Tiền',mark:'Tượng Thủ Khoa Huân',lng:106.36785,lat:10.35255,zoom:18.2,pitch:72,bearing:66,gio:1010,
    loi:'Công viên Lạc Hồng nhìn ra sông Tiền, có tượng đài Thủ Khoa Huân. Chiều mát, chỗ này hợp để đi bộ dọc lan can.',
    noi:'Công viên Lạc Hồng và tượng Thủ Khoa Huân, bên bờ sông Tiền.',xe:[106.36785,10.3529]},
  {id:'nhatho',ten:'Nhà thờ Chánh tòa',mark:'Nhà thờ Chánh tòa',lng:106.36495,lat:10.36145,zoom:18.4,pitch:68,bearing:66,gio:960,
    loi:'Nhà thờ xây năm 1906 theo lối Phục Hưng, nằm trên đường Hùng Vương, ngay trung tâm thành phố.',
    noi:'Nhà thờ Chánh tòa Mỹ Tho, xây năm 1906.',xe:[106.36440,10.3614]},
  {id:'chua',ten:'Chùa Vĩnh Tràng',mark:'Chùa Vĩnh Tràng',lng:106.37352,lat:10.36264,zoom:18,pitch:66,bearing:18,gio:540,
    loi:'Ngôi chùa có mặt tiền pha nét Á và Âu, vườn cây rộng cùng ba pho tượng Phật lớn.',
    noi:'Chùa Vĩnh Tràng, kiến trúc pha nét Á và Âu.',xe:[106.37352,10.3618]},
  {id:'rachmieu',ten:'Cầu Rạch Miễu',mark:'Cầu Rạch Miễu',lng:106.3445,lat:10.3452,zoom:15.6,pitch:72,bearing:-58,gio:1022,
    loi:'Cầu dây văng bắc qua sông Tiền sang Vĩnh Long. Đứng bên bờ Mỹ Tho lúc hoàng hôn sẽ thấy trọn dáng cầu.'},
];
const TOUR=[
  {ten:'Quanh chợ và bờ kênh',mo:'Đường ngắn, dễ lái, hợp để làm quen tay.',di:['quay','cho','song']},
  {ten:'Vòng quanh trung tâm',mo:'Từ bờ sông lên nhà thờ, qua chợ rồi ra chùa Vĩnh Tràng.',di:['song','nhatho','cho','quay','chua']},
];
const noi=id=>NOI.find(n=>n.id===id);

export function createTour(c){
  let mo=false,dang='',hen=0,giu=null;
  const el=h('div',{id:'tour',role:'dialog','aria-label':'Tham quan Mỹ Tho',hidden:true});
  const pad=()=>c.mobile()?{left:0,right:0,top:0,bottom:innerHeight*.42}:{left:Math.min(innerWidth*.42,560),right:0,top:0,bottom:0};
  function toi(id){ // bản đồ bay tới điểm đang đọc
    if(id===dang)return;dang=id;clearTimeout(hen);
    for(const b of el.querySelectorAll('.t-nav button'))b.setAttribute('aria-current',String(b.dataset.id===id));
    hen=setTimeout(()=>{if(!mo)return;const n=noi(id);
      if(n){c.time(n.gio);c.fly({lng:n.lng,lat:n.lat,zoom:n.zoom-(c.mobile()?.6:0),pitch:n.pitch,bearing:n.bearing},pad())}
      else if(id==='dau'){c.time(1022);c.fly({lng:106.3668,lat:10.3560,zoom:15.9,pitch:70,bearing:24},pad());hen=setTimeout(()=>mo&&dang==='dau'&&c.spin(true),3600)}
      else{c.time(990);c.fly({lng:106.3672,lat:10.3572,zoom:16.4,pitch:62,bearing:-30},pad())}},180);
  }
  const cuon=id=>el.querySelector(`[data-sec="${id}"]`).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  function lai(l,cho){if(!c.ready())return c.toast('Phố 3D đang tải, đợi vài giây rồi bấm lại.');close();c.lai(l?.map(id=>{const n=noi(id);return{ten:n.ten,loi:n.noi,lng:n.xe[0],lat:n.xe[1]}}),cho)}
  const nut=(t,f,k='')=>h('button',{type:'button',class:'t-btn '+k,onclick:f},t);
  el.append(
    h('header',{class:'t-top'},h('b',{},'Mỹ Tho 3D'),
      h('nav',{class:'t-nav','aria-label':'Điểm tham quan'},NOI.map(n=>h('button',{type:'button','data-id':n.id,onclick:()=>cuon(n.id)},n.ten))),
      nut('Mở bản đồ',()=>{close();c.thoi()},'nhe')),
    h('section',{class:'t-sec dau','data-sec':'dau'},h('div',{},
      h('h1',{},'Mỹ Tho, thành phố bên sông Tiền'),
      h('p',{},'Dạo một vòng chợ, bờ kênh, nhà thờ và chùa cổ trên bản đồ 3D dựng theo phố thật. Hoặc lên xe và tự lái.'),
      h('div',{class:'t-row'},nut('Bắt đầu tham quan',()=>cuon(NOI[0].id),'chinh'),nut('Lái xe dạo phố',()=>lai()),nut('Chở khách',()=>lai(['cho'],true))))),
    ...NOI.map(n=>h('section',{class:'t-sec','data-sec':n.id},h('div',{},
      h('h2',{},n.ten),h('p',{},n.loi),
      h('div',{class:'t-row'},n.xe&&nut('Lái xe quanh đây',()=>lai([n.id])),nut('Xem trên bản đồ',()=>{close();c.mo(n.mark)},'nhe'))))),
    h('section',{class:'t-sec','data-sec':'tour'},h('div',{},
      h('h2',{},'Tự lái theo tour'),
      h('p',{},'Bám theo cột sáng vàng để tới từng điểm. Mỗi điểm được thưởng 20.000đ tiền trong game, đi hết tour thưởng thêm 50.000đ.'),
      h('ul',{class:'t-list'},TOUR.map(t=>h('li',{},h('h3',{},t.ten),h('p',{},t.mo),h('p',{class:'t-di'},t.di.map(id=>noi(id).ten).join(' → ')),nut('Lên xe',()=>lai(t.di),'chinh')))),
      h('div',{class:'t-game'},h('h3',{},'Ca chở khách'),h('p',{},'Chở 5 khách quanh phố trước khi hết giờ, chơi ngay trên bản đồ này. Đang dạo phố ở đâu cũng bấm Chở khách là bắt đầu được.'),nut('Chở khách',()=>lai(['cho'],true),'chinh')))));
  document.body.append(el);
  const ob=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting&&mo)toi(e.target.dataset.sec)},{root:el,rootMargin:'-45% 0px -45% 0px'});
  for(const s of el.querySelectorAll('.t-sec'))ob.observe(s);
  addEventListener('keydown',e=>{if(mo&&e.key==='Escape'){close();c.thoi()}});
  function open(){if(mo)return;mo=true;giu=document.activeElement;el.hidden=false;el.scrollTop=0;document.body.classList.add('touring');c.nhan(false);dang='';toi('dau');el.querySelector('.t-btn.chinh').focus({preventScroll:true})}
  function close(){if(!mo)return;mo=false;clearTimeout(hen);c.spin(false);el.hidden=true;document.body.classList.remove('touring');c.nhan(true);giu?.focus?.({preventScroll:true})}
  // mở thẳng ca chở khách (đường dẫn /#cho-khach, cũng là địa chỉ game cũ): đợi phố tải xong rồi lên xe ở chợ
  function cho(n=0){if(c.ready())return lai(['cho'],true);if(n===0)c.toast('Đang tải phố, lên xe ngay đây…');if(n<80)setTimeout(()=>cho(n+1),500);else open()}
  return{open,close,active:()=>mo,cho};
}
