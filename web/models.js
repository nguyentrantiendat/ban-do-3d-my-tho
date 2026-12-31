// Mô hình khối low-poly tối ưu có tọa độ UV & cây alpha-card chân thực. Trục x là hướng đi, z là lên trên, đơn vị mét.
import {BufferGeometry,Float32BufferAttribute,IcosahedronGeometry} from 'three';
export const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);

// Mã vật liệu k (lưu trong aCol.a):
// 0 sơn mờ/bê tông, 1 nhuộm màu chính, 2 đèn trước, 3 đèn sau, 4 kính phản chiếu, 5 nhuộm màu phụ, 6-8 đèn giao thông
// 10 Chùa Vĩnh Tràng (vữa vàng + khảm gốm), 11 Nhà thờ (vữa vàng kem + cột trắng), 12 Đá/tường trắng tân cổ điển (Vincom/UBND)
// 13 Đá chẻ bazan xám đậm, 14 Đá granite đỏ đánh bóng, 15 Ngói đất nung âm dương, 16 Tôn xanh, 17 Tôn đỏ, 18 Mái bê tông
// 19 Vỏ cây thân gỗ, 20 Vỏ thân dừa có đốt, 21 Tán lá cây alpha-card, 22 Tàu lá dừa alpha-card, 23 Màn hình LED
export function kit(){
  const P=[],C=[],S=[],NN=[],UV=[],Z=[0,0,0];
  const autoUv=(a,b,c)=>{
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=Math.abs(uy*vz-uz*vy),ny=Math.abs(uz*vx-ux*vz),nz=Math.abs(ux*vy-uy*vx);
    const sc=0.22; // 1 ô texture ~4.5m thực tế
    if(nz>=nx&&nz>=ny)return[[a[0]*sc,a[1]*sc],[b[0]*sc,b[1]*sc],[c[0]*sc,c[1]*sc]];
    if(nx>=ny)return[[a[1]*sc,a[2]*sc],[b[1]*sc,b[2]*sc],[c[1]*sc,c[2]*sc]];
    return[[a[0]*sc,a[2]*sc],[b[0]*sc,b[2]*sc],[c[0]*sc,c[2]*sc]];
  };
  const tri=(a,b,c,col,k=0,sw=0,nn,uv)=>{
    const t=uv||autoUv(a,b,c);
    [a,b,c].forEach((p,i)=>{P.push(...p);C.push(...col,k);S.push(sw);NN.push(...(nn?nn[i]:Z));UV.push(t[i][0],t[i][1])});
  };
  const quad=(a,b,c,d,col,k=0,sw=0,nn,uv)=>{
    if(uv){tri(a,b,c,col,k,sw,nn?[nn[0],nn[1],nn[2]]:null,[uv[0],uv[1],uv[2]]);tri(a,c,d,col,k,sw,nn?[nn[0],nn[2],nn[3]]:null,[uv[0],uv[2],uv[3]])}
    else{tri(a,b,c,col,k,sw,nn?[nn[0],nn[1],nn[2]]:null);tri(a,c,d,col,k,sw,nn?[nn[0],nn[2],nn[3]]:null)}
  };
  const o={tri,quad,
    // hộp có thể thót phần trên (tx, ty) và nghiêng (dx)
    box(x,y,z,sx,sy,sz,col,k=0,{tx=1,ty=1,dx=0,sw=0}={}){
      col=typeof col==='string'?hex(col):col;
      const a=sx/2,b=sy/2,c=sz/2,p=[[-1,-1],[1,-1],[1,1],[-1,1]];
      const B=p.map(([i,j])=>[x+i*a,y+j*b,z-c]),T=p.map(([i,j])=>[x+i*a*tx+dx,y+j*b*ty,z+c]);
      for(let i=0;i<4;i++){const n=(i+1)%4;quad(B[i],B[n],T[n],T[i],col,k,sw)}
      quad(T[0],T[1],T[2],T[3],col,k,sw);quad(B[3],B[2],B[1],B[0],col,k,sw);
    },
    wheel(x,y,z,r,w,col='#22262a',n=10){
      const c=hex(col),h=hex('#9aa3a8');
      for(let i=0;i<n;i++){
        const a=i/n*6.283,b=(i+1)/n*6.283,p=(t,s,q=r)=>[x+Math.cos(t)*q,y+s*w/2,z+Math.sin(t)*q];
        quad(p(a,-1),p(b,-1),p(b,1),p(a,1),c);
        for(const s of[-1,1]){tri(p(a,s),p(b,s),[x,y+s*w/2,z],c);tri(p(a,s*1.05,r*.55),p(b,s*1.05,r*.55),[x,y+s*w/2*1.05,z],h)}
      }
    },
    ball(x,y,z,rx,ry,rz,col,k=0,d=1,jit=0,sw=0){
      const g=new IcosahedronGeometry(1,d),p=g.attributes.position,c=typeof col==='string'?hex(col):col;
      const q=i=>{const a=p.getX(i),b=p.getY(i),e=p.getZ(i),j=1+jit*Math.sin(a*9.1+b*7.3+e*5.7+x*3);return[x+a*rx*j,y+b*ry*j,z+e*rz*j]};
      const un=i=>{const v=[p.getX(i)/rx,p.getY(i)/ry,p.getZ(i)/rz],l=Math.hypot(...v)||1;return v.map(t=>t/l)};
      for(let i=0;i<p.count;i+=3)tri(q(i),q(i+1),q(i+2),c,k,sw,[un(i),un(i+1),un(i+2)]);
    },
    cone(x,y,z,r,h,col,n=8,r2=0,k=0,sw=0,dx=0,dy=0){
      const c=typeof col==='string'?hex(col):col;
      for(let i=0;i<n;i++){
        const a=i/n*6.283,b=(i+1)/n*6.283,u0=i/n,u1=(i+1)/n,v0=z*.38,v1=(z+h)*.38;
        const p0=(t)=>[x+Math.cos(t)*r,y+Math.sin(t)*r,z];
        const p1=(t)=>[x+dx+Math.cos(t)*r2,y+dy+Math.sin(t)*r2,z+h];
        const na=[Math.cos(a),Math.sin(a),0.12],nb=[Math.cos(b),Math.sin(b),0.12];
        if(r2)quad(p0(a),p0(b),p1(b),p1(a),c,k,sw,[na,nb,nb,na],[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
        else tri(p0(a),p0(b),[x+dx,y+dy,z+h],c,k,sw,[na,nb,[0,0,1]],[[u0,v0],[u1,v0],[(u0+u1)/2,v1]]);
      }
    },
    // Khối ống tiết diện elip đa tầng có pháp tuyến mượt (dựng cơ thể người, tay chân, cổ tự nhiên không bị vuông góc)
    loft(rings,col,k=0,sw=0,n=8,cap0=true,cap1=true){
      col=typeof col==='string'?hex(col):col;
      const pts=[],nrm=[];
      for(let r=0;r<rings.length;r++){
        const[cx,cy,cz,rx,ry]=rings[r],rp=[],rn=[];
        // Tính độ dốc bán kính theo chiều cao để pháp tuyến ôm theo độ cong thân người
        const prev=rings[Math.max(0,r-1)],next=rings[Math.min(rings.length-1,r+1)];
        const dz=(next[2]-prev[2])||.01,drx=(next[3]-prev[3])/dz,dry=(next[4]-prev[4])/dz;
        for(let i=0;i<n;i++){
          const a=i/n*6.2831853,ca=Math.cos(a),sa=Math.sin(a);
          rp.push([cx+ca*rx,cy+sa*ry,cz]);
          const nx=ca/(rx||.01),ny=sa/(ry||.01),nz=-(ca*drx+sa*dry)/(Math.max(rx,ry)||.01)*.5;
          const l=Math.hypot(nx,ny,nz)||1;
          rn.push([nx/l,ny/l,nz/l]);
        }
        pts.push(rp);nrm.push(rn);
      }
      for(let r=0;r<rings.length-1;r++){
        for(let i=0;i<n;i++){
          const j=(i+1)%n;
          quad(pts[r][i],pts[r][j],pts[r+1][j],pts[r+1][i],col,k,sw,[nrm[r][i],nrm[r][j],nrm[r+1][j],nrm[r+1][i]]);
        }
      }
      if(cap0){
        const[cx,cy,cz]=rings[0],c=[cx,cy,cz],dn=[0,0,-1];
        for(let i=0;i<n;i++){const j=(i+1)%n;tri(pts[0][j],pts[0][i],c,col,k,sw,[dn,dn,dn])}
      }
      if(cap1){
        const last=rings.length-1,[cx,cy,cz]=rings[last],c=[cx,cy,cz],up=[0,0,1];
        for(let i=0;i<n;i++){const j=(i+1)%n;tri(pts[last][i],pts[last][j],c,col,k,sw,[up,up,up])}
      }
    },
    // Tấm lá alpha-card định hướng tự do có pháp tuyến cầu mượt cho tán cây chân thực
    card(cx,cy,cz,ux,uy,uz,vx,vy,vz,col,k,sw,nCenter){
      const c=typeof col==='string'?hex(col):col;
      const pts=[
        [cx-ux-vx,cy-uy-vy,cz-uz-vz],
        [cx+ux-vx,cy+uy-vy,cz+uz-vz],
        [cx+ux+vx,cy+uy+vy,cz+uz+vz],
        [cx-ux+vx,cy-uy+vy,cz-uz+vz]
      ];
      const nn=pts.map(p=>{
        const dx=p[0]-nCenter[0],dy=p[1]-nCenter[1],dz=(p[2]-nCenter[2])*1.15+.65;
        const l=Math.hypot(dx,dy,dz)||1;
        return[dx/l,dy/l,dz/l];
      });
      quad(pts[0],pts[1],pts[2],pts[3],c,k,sw,nn,[[0.02,0.02],[0.98,0.02],[0.98,0.98],[0.02,0.98]]);
    },
    done(){
      const g=new BufferGeometry;
      g.setAttribute('position',new Float32BufferAttribute(P,3));
      g.setAttribute('aCol',new Float32BufferAttribute(C,4));
      g.setAttribute('aSw',new Float32BufferAttribute(S,1));
      g.setAttribute('aN',new Float32BufferAttribute(NN,3));
      g.setAttribute('aUv',new Float32BufferAttribute(UV,2));
      return g;
    }
  };
  return o;
}

const SKIN='#d8a882',HAIR='#1e1917',SHOE='#262426';
// Người đi xe máy tỷ lệ giải phẫu thật (~1.68m): dáng ngồi hơi nghiêng tự nhiên, tay nắm ghi-đông, mũ bảo hiểm nửa đầu gọn gàng
function rider(g,x,pk=1,pass=false){
  const lean=pass?.03:.11;
  // Thân áo mềm mại từ hông lên vai
  g.loft([
    [x-.04,0,.78,.105,.155],
    [x-.01,0,.96,.096,.140],
    [x+lean*.6,0,1.16,.110,.170],
    [x+lean,0,1.32,.082,.182],
    [x+lean+.01,0,1.37,.052,.064]
  ],'#ffffff',pk,0,8);
  // Cổ & đầu tỷ lệ thật (r ~ 0.088m)
  g.loft([[x+lean+.01,0,1.36,.048,.048],[x+lean+.025,0,1.45,.046,.046]],SKIN,0,0,7);
  g.ball(x+lean+.035,0,1.535,.092,.078,.108,SKIN,0,1);
  // Mũ bảo hiểm nửa đầu chuẩn Việt Nam + lưỡi trai đen
  g.loft([
    [x+lean+.028,0,1.525,.110,.096],
    [x+lean+.022,0,1.595,.114,.100],
    [x+lean+.015,0,1.655,.088,.080],
    [x+lean+.010,0,1.680,.042,.038]
  ],'#ffffff',5,0,9,false,true);
  g.box(x+lean+.125,0,1.575,.075,.145,.018,'#20252b',0,{tx:.75,ty:.8});
  // Đùi, cẳng chân & giày ngồi đúng tư thế gác chân
  for(const s of[-1,1]){
    g.loft([
      [x-.02,s*.11,.80,.068,.066],
      [x+.15,s*.155,.76,.064,.062],
      [x+.31,s*.18,.70,.054,.052]
    ],'#2e3540',0,0,7);
    g.loft([
      [x+.31,s*.18,.70,.052,.050],
      [x+.28,s*.175,.52,.048,.045],
      [x+.23,s*.165,.34,.038,.036]
    ],'#2e3540',0,0,7);
    g.loft([
      [x+.21,s*.165,.32,.042,.038],
      [x+.29,s*.165,.30,.072,.040]
    ],SHOE,0,0,6);
    // Cánh tay (lái xe vươn tới ghi-đông, người ngồi sau ôm nhẹ hông trước)
    if(!pass){
      g.loft([
        [x+lean,s*.19,1.30,.046,.044],
        [x+lean+.13,s*.23,1.15,.040,.038]
      ],'#ffffff',pk,0,6);
      g.loft([
        [x+lean+.13,s*.23,1.15,.038,.036],
        [x+.46,s*.27,1.06,.030,.028]
      ],SKIN,0,0,6);
    }else{
      g.loft([
        [x+lean,s*.185,1.29,.044,.042],
        [x+lean+.08,s*.21,1.12,.038,.036]
      ],'#ffffff',pk,0,6);
      g.loft([
        [x+lean+.08,s*.21,1.12,.036,.034],
        [x+.19,s*.18,1.02,.030,.028]
      ],SKIN,0,0,6);
    }
  }
}
export function moto(two){const g=kit();g.wheel(-.62,0,.29,.29,.11);g.wheel(.66,0,.29,.29,.1);g.box(-.28,0,.56,.95,.27,.3,'#ffffff',1,{tx:.86});g.box(.02,0,.36,.55,.24,.16,'#363b40');g.box(.5,0,.68,.2,.36,.6,'#ffffff',1,{dx:-.1,ty:.8});g.box(-.22,0,.76,.86,.25,.1,'#26292c');g.box(.42,0,1.04,.1,.68,.06,'#1f2326');g.box(.55,0,.95,.08,.2,.14,'#fff6d8',2);g.box(-.78,0,.66,.06,.18,.1,'#e23b2e',3);for(const s of[-1,1])g.box(.4,s*.33,1.2,.03,.13,.1,'#cfd8dc');rider(g,-.08,5,false);if(two)rider(g,-.48,1,true);return g.done()}
export function car(kind=0){const g=kit(),L=kind?4.7:4.2,z=kind?.12:0;g.box(0,0,.62+z,L,1.8,.62,'#ffffff',1,{tx:.985,ty:.95});g.box(kind?-.35:-.2,0,1.2+z*1.6,kind?3.2:2.35,1.62,.6,'#5a92b4',4,{tx:kind?.86:.68,ty:.82});g.box(kind?-.42:-.24,0,1.52+z*1.6,kind?2.7:1.55,1.34,.07,'#ffffff',1);for(const x of[-L*.31,L*.31])for(const y of[-.82,.82])g.wheel(x,y,.34,.34,.22);for(const s of[-1,1]){g.box(L/2,s*.62,.72+z,.07,.36,.16,'#fff8de',2);g.box(-L/2,s*.64,.78+z,.07,.32,.16,'#d8322a',3)}g.box(L/2,0,.55+z,.05,.8,.18,'#20272b');return g.done()}
export function truck(bus){const g=kit();if(bus){g.box(0,0,1.75,9.2,2.45,2.6,'#ffffff',1,{tx:.99,ty:.95});g.box(0,0,2.15,9.26,2.5,.95,'#5a92b4',4);g.box(0,0,3.12,8.6,2.2,.14,'#eef2f2')}else{g.box(-.9,0,2.05,5.2,2.2,2.3,'#e9eceb',5);g.box(-.7,0,.78,6.4,1.9,.3,'#30363a');g.box(2.75,0,1.65,1.7,2.1,1.8,'#ffffff',1,{tx:.82,dx:-.12});g.box(3.35,0,2,.62,1.92,.72,'#5a92b4',4,{tx:.7,dx:-.12})}const L=bus?4.6:3.6;for(const x of bus?[-2.9,2.9]:[-2.4,-1.5,2.6])for(const y of[-1,1])g.wheel(x,y*1.05,.48,.48,.3);for(const s of[-1,1]){g.box(L,s*.85,.95,.08,.36,.2,'#fff8de',2);g.box(-L+(bus?0:.05),s*.9,1,.08,.3,.2,'#d8322a',3)}return g.done()}

// Con người 3D chuẩn tỷ lệ giải phẫu thật (~1.68m, đầu ~1/7.5 chiều cao), thân-tay-chân bo tròn mượt tự nhiên
export function person(hat,kid){
  const g=kit(),lk=hat?0:5,lc=hat?'#252930':'#ffffff';
  // Đôi chân + giày tự nhiên (đùi -> gối -> bắp chân -> cổ chân -> giày thể thao/da)
  for(const s of[-1,1]){
    g.loft([
      [0,s*.092,.08,.040,.038],
      [-.008,s*.092,.29,.054,.050],
      [.008,s*.092,.48,.057,.054],
      [.002,s*.095,.68,.070,.066],
      [-.004,s*.094,.88,.079,.074]
    ],lc,lk,s,8,false,true);
    // Giày ôm chân có đế sáng mỏng
    g.loft([
      [.028,s*.092,0,.105,.046],
      [.032,s*.092,.022,.106,.046]
    ],'#d6d4ce',0,s,8);
    g.loft([
      [.030,s*.092,.022,.104,.045],
      [.022,s*.092,.058,.082,.042],
      [.002,s*.092,.085,.045,.040]
    ],SHOE,0,s,8);
    // Cánh tay (vai bo tròn -> tay áo ngắn -> cẳng tay hơi cong tự nhiên -> bàn tay)
    const sw=-s*.75;
    g.loft([
      [0,s*.200,1.35,.052,.048],
      [.004,s*.222,1.24,.048,.045],
      [.008,s*.226,1.14,.044,.041]
    ],'#ffffff',1,sw,7);
    g.loft([
      [.008,s*.226,1.14,.041,.039],
      [.018,s*.228,1.03,.038,.036],
      [.032,s*.220,.88,.031,.029]
    ],SKIN,0,sw,7);
    g.ball(.038,s*.215,.825,.030,.022,.052,SKIN,0,0,0,sw);
  }
  // Hông & thân áo (eo thon, ngực hơi nhô, vai xuôi tự nhiên; nữ nón lá mặc áo dài/bà ba tà mềm)
  const hemZ=hat?.75:.85;
  g.loft([
    [-.004,0,hemZ,hat?.112:.102,hat?.176:.158],
    [0,0,1.01,.092,hat?.136:.144],
    [.012,0,1.22,.110,hat?.164:.178],
    [.004,0,1.34,.086,hat?.182:.196],
    [0,0,1.39,.055,.066]
  ],'#ffffff',1,0,10);
  // Cổ & đầu giải phẫu chuẩn (tổng chiều cao đầu ~0.22m, cằm thuôn, không còn đầu bi khổng lồ hay mắt lồi!)
  g.loft([
    [0,0,1.38,.050,.050],
    [.006,0,1.46,.046,.045]
  ],SKIN,0,0,8);
  // Khối mặt + hộp sọ thuôn tự nhiên
  g.loft([
    [.016,0,1.465,.046,.042],
    [.018,0,1.505,.080,.066],
    [.012,0,1.565,.094,.076],
    [.004,0,1.625,.086,.070],
    [0,0,1.668,.052,.044]
  ],SKIN,0,0,10);
  // Sống mũi tinh tế tạo góc nghiêng khuôn mặt
  g.ball(.098,0,1.545,.018,.012,.018,SKIN,0,0);
  if(hat){
    // Tóc búi gọn gáy + Nón lá Việt Nam chuẩn kích thước (đường kính ~44cm, vành lá tự nhiên)
    g.ball(-.052,0,1.545,.062,.064,.062,HAIR,0,1);
    g.cone(.006,0,1.585,.235,.165,'#e5ce94',16,.012);
    // Vành nón mảnh tối màu hơn một chút
    g.cone(.006,0,1.583,.238,.012,'#bfa468',16,.232);
  }else{
    // Mái tóc ôm gọn hộp sọ (tóc đen Việt Nam tự nhiên)
    g.loft([
      [-.012,0,1.535,.090,.078],
      [-.004,0,1.585,.098,.082],
      [.002,0,1.635,.090,.075],
      [0,0,1.676,.056,.048]
    ],HAIR,0,0,10,false,true);
    // Tóc mái trước trán gọn gàng
    g.ball(.040,0,1.622,.062,.068,.040,HAIR,0,1);
  }
  if(kid){
    // Khăn quàng đỏ học sinh Việt Nam + ba lô bo tròn gọn gàng
    g.loft([[.018,0,1.345,.068,.088],[.008,0,1.392,.062,.074]],'#d92e28',0,0,8);
    g.box(.095,0,1.255,.022,.065,.16,'#d92e28',0,{tx:.6,ty:.45});
    g.loft([
      [-.15,0,.97,.065,.118],
      [-.17,0,1.12,.078,.132],
      [-.15,0,1.28,.062,.114]
    ],'#2c5c8f',0,0,8);
    g.box(-.22,0,1.06,.04,.16,.13,'#e6b63c');
  }
  return g.done();
}
export function bench(){const g=kit();for(const s of[-1,1]){g.box(-.05,s*.75,.21,.4,.08,.42,'#7d8890');g.box(-.27,s*.75,.66,.06,.08,.5,'#7d8890')}for(let i=0;i<3;i++)g.box(-.2+i*.16,0,.43,.13,1.8,.05,'#b87c42');for(let i=0;i<2;i++)g.box(-.29,0,.62+i*.2,.05,1.8,.14,'#c98c4e');return g.done()}
export function stool(){const g=kit();g.box(0,0,.43,.34,.34,.05,'#ffffff',1);for(const x of[-1,1])for(const y of[-1,1])g.box(x*.13,y*.13,.2,.05,.05,.42,'#ffffff',1);g.box(.8,0,.52,.6,.6,.05,'#4588bd');g.box(.8,0,.26,.09,.09,.5,'#366e9b');g.box(.75,.12,.6,.09,.09,.14,'#b97c3e');return g.done()}
export function boat(big){const g=kit();if(big){g.box(0,0,.7,30,7,2.2,'#6e4230',0,{tx:1.04,ty:1.06});g.box(0,0,1.82,30.6,7.2,.14,'#9a6144');g.box(3,0,2.5,20,5.6,1.4,'#ba9760',0,{tx:.86,ty:.5});g.box(-11.5,0,3.2,5.2,5,2.8,'#ffffff',1);g.box(-11.5,0,3.7,5.3,5.1,.8,'#568fb2',4);g.box(-11.5,0,4.7,6,5.6,.2,'#be4434');g.box(-9.4,0,5.4,.12,.12,1.4,'#ddd');g.box(-9.4,0,6.1,.3,.3,.3,'#fff3c8',2)}
  else{g.box(-.4,0,.45,9.4,2,.9,'#ffffff',1,{tx:1.06,ty:1.14});g.box(4.9,0,.72,1.5,1.3,.7,'#ffffff',1,{dx:.5,ty:.5});g.box(-.4,0,.92,9.2,1.9,.06,'#ba9566');for(const x of[-4,-1.6,.8,3.1])for(const s of[-1,1])g.box(x,s*.92,1.6,.08,.08,1.5,'#6d5036');g.box(-.5,0,2.42,8.2,2.4,.16,'#ffffff',5,{ty:.86});for(const x of[-2.6,-1,.6,2.2])for(const s of[-1,1]){g.box(x,s*.5,1.25,.3,.42,.6,['#c95744','#3873a4','#e0b342','#4e925d'][(x+3)*1.2&3]);g.ball(x,s*.5,1.7,.15,.14,.17,SKIN,0,0)}for(const s of[-1,1])g.ball(4.7,s*.72,.72,.1,.05,.14,'#c23626',0,0);g.box(5.4,0,1.2,.1,.2,.14,'#fff3c8',2)}return g.done()}
export function wake(){const g=kit(),w=hex('#ffffff');g.quad([-1,-.1,0],[-1,.1,0],[-5.5,.55,0],[-5.5,-.55,0],w);return g.done()}

// Cây xanh nhiệt đới Mỹ Tho dựng chuẩn khảo sát Street View (alpha-card cắt lá + vỏ cây thật, cực nhẹ cho máy yếu):
// t=1: Dừa Mỹ Tho thân nghiêng cao 10.2m, 12 tàu lá xòe (~170 tris gần / 42 tris xa)
// t=2: Dầu rái / Sao đen đại lộ Hùng Vương thân thẳng cao 6.4m + tán đa tầng 15m (~114 tris gần / 18 tris xa)
// t=0: Phượng vỹ / Me tây / Muồng hoàng yến / Hoa sứ / cây miệt vườn tán dù rộng (~96 tris gần / 16 tris xa)
export function tree(t,far){
  const g=kit();
  const W=[1,1,1],IN=[.76,.82,.74],MID=[.93,.98,.91],TOP=[1.06,1.07,.95];

  // ---- T=1: CÂY DỪA MỸ THO (COCONUT PALM — thân nghiêng tự nhiên 10.2m) ----
  if(t===1){
    const segs=far?3:6,sides=far?4:6;
    let x=0,y=0,z=0,dh=10.2/segs;
    for(let i=0;i<segs;i++){
      const dx=0.22*(i+1)/segs*(far?1.8:1.05),r0=0.23-0.015*i*(6/segs),r1=0.23-0.015*(i+1)*(6/segs);
      g.cone(x,y,z,r0,dh+0.05,W,sides,r1,20,i*0.14,dx,0);
      x+=dx;z+=dh;
    }
    if(!far){
      for(let i=0;i<5;i++){
        const a=i*1.256+0.25;
        g.ball(x+Math.cos(a)*0.30,Math.sin(a)*0.30,z-0.42,0.19,0.19,0.24,'#8c9e38',0,0,0,0.42);
      }
    }
    const nf=far?6:12;
    for(let i=0;i<nf;i++){
      const upper=i%2===0,a=(i/nf)*6.283+(upper?0.12:0.38);
      const len=(upper?3.65:4.25)+(i%3)*0.22,ca=Math.cos(a),sa=Math.sin(a);
      const rx=-sa,ry=ca;
      const steps=far?[[0,0,0.02,0.55],[0.52,upper?0.92:0.28,0.52,0.95],[1.0,upper?-0.72:-1.75,0.98,0.42]]
        :[[0,0,0.02,0.50],[0.34,upper?0.88:0.38,0.34,0.92],[0.70,upper?0.48:-0.36,0.70,0.88],[1.0,upper?-0.85:-1.85,0.98,0.38]];
      const col=upper?TOP:MID;
      for(let j=1;j<steps.length;j++){
        const[t0,z0,v0,w0]=steps[j-1],[t1,z1,v1,w1]=steps[j];
        const hw0=w0*0.98,hw1=w1*0.98,r0=t0*len,r1=t1*len;
        const p0L=[x+ca*r0-rx*hw0,y+sa*r0-ry*hw0,z+z0-0.14*w0];
        const p0R=[x+ca*r0+rx*hw0,y+sa*r0+ry*hw0,z+z0-0.14*w0];
        const p1R=[x+ca*r1+rx*hw1,y+sa*r1+ry*hw1,z+z1-0.16*w1];
        const p1L=[x+ca*r1-rx*hw1,y+sa*r1-ry*hw1,z+z1-0.16*w1];
        const n0=[ca*0.25,sa*0.25,0.96],n1=[ca*0.58,sa*0.58,0.76];
        g.quad(p0L,p0R,p1R,p1L,col,22,0.35+t1*0.65,[n0,n0,n1,n1],[[0.12,v0],[0.88,v0],[0.88,v1],[0.12,v1]]);
      }
    }
    return g.done();
  }

  // ---- T=2: CÂY DẦU RÁI / SAO ĐEN ĐẠI LỘ (thân thẳng cao 6.4m + tán đa tầng 15m đúng Hùng Vương) ----
  if(t===2){
    if(far){
      g.cone(0,0,0,0.36,6.4,W,4,0.20,19,0.06);
      const nc=[0,0,10.2];
      for(let i=0;i<3;i++){
        const a=i*1.047,c=Math.cos(a),s=Math.sin(a);
        g.card(0,0,10.4,c*3.6,s*3.6,0,0,0,4.2,i===0?TOP:MID,21,0.85,nc);
      }
      g.card(0,0,9.4,3.5,0,0.5,0,3.5,-0.4,MID,21,0.8,nc);
      g.card(0,0,12.2,2.7,0,-0.4,0,2.7,0.5,TOP,21,0.95,nc);
      return g.done();
    }
    g.cone(0,0,0,0.38,6.4,W,6,0.24,19,0.05);
    for(let i=0;i<4;i++){
      const a=i*1.571+0.35,ca=Math.cos(a),sa=Math.sin(a);
      g.cone(ca*0.09,sa*0.09,5.8,0.17,3.4,W,5,0.08,19,0.18,ca*1.65,sa*1.65);
    }
    const nc=[0,0,10.8];
    const cards=[
      [2.1,0.6,8.2,2.3,2.1,0.2,0.5,IN], [-2.0,0.9,8.4,2.3,2.1,1.2,-0.4,IN],
      [0.3,-2.1,8.1,2.4,2.1,2.1,0.5,IN], [-0.4,2.1,8.6,2.2,2.0,0.8,0.3,MID],
      [1.8,-1.4,9.0,2.2,2.0,2.6,-0.5,MID], [-1.8,-1.3,8.8,2.2,2.0,1.7,0.4,MID],
      [1.6,1.3,10.8,2.3,2.1,0.5,0.6,MID], [-1.7,0.9,11.0,2.3,2.1,1.9,-0.5,MID],
      [0.7,-1.7,10.7,2.2,2.1,2.8,0.4,MID], [-1.0,-1.5,11.2,2.2,2.0,1.1,-0.4,TOP],
      [0.0,0.0,10.4,2.6,2.3,0.0,0.2,IN], [0.0,0.0,10.8,2.6,2.3,1.57,-0.2,MID],
      [1.1,0.8,12.6,2.1,1.9,0.7,0.85,TOP], [-1.1,-0.6,12.9,2.0,1.8,2.2,0.9,TOP],
      [-0.8,1.0,12.5,2.0,1.8,1.4,0.85,TOP], [0.9,-0.9,12.7,2.0,1.8,2.7,0.85,TOP],
      [0.0,0.0,13.6,2.4,2.2,0.3,1.28,TOP], [0.0,0.0,9.4,3.1,2.9,1.1,1.38,MID]
    ];
    for(const[cx,cy,cz,rw,rh,ang,tilt,col]of cards){
      const ca=Math.cos(ang),sa=Math.sin(ang),ct=Math.cos(tilt),st=Math.sin(tilt);
      g.card(cx,cy,cz,ca*rw,sa*rw,0,-sa*rh*st,ca*rh*st,rh*ct,col,21,0.55+(cz-7)*0.08,nc);
    }
    return g.done();
  }

  // ---- T=0: CÂY TÁN DÙ CÔNG VIÊN / PHƯỢNG VỸ / ME TÂY / HOA SỨ / MIỆT VƯỜN ----
  if(far){
    g.cone(0,0,0,0.30,2.9,W,4,0.17,19,0.04);
    const nc=[0,0,4.6];
    for(let i=0;i<3;i++){
      const a=i*1.047,c=Math.cos(a),s=Math.sin(a);
      g.card(0,0,4.7,c*3.3,s*3.3,0,0,0,2.5,i===0?TOP:MID,21,0.75,nc);
    }
    g.card(0,0,5.0,3.2,0,0.3,0,3.2,-0.3,TOP,21,0.85,nc);
    return g.done();
  }
  g.cone(0,0,0,0.32,2.8,W,6,0.20,19,0.04);
  for(let i=0;i<4;i++){
    const a=i*1.571+0.25,ca=Math.cos(a),sa=Math.sin(a);
    g.cone(ca*0.07,sa*0.07,2.4,0.14,2.1,W,5,0.07,19,0.14,ca*1.6,sa*1.6);
  }
  const nc=[0,0,4.6];
  const cards=[
    [2.0,0.5,4.0,2.1,1.6,0.3,0.6,IN], [-1.9,0.9,4.1,2.1,1.6,1.4,-0.5,IN],
    [0.4,-2.0,4.0,2.1,1.6,2.3,0.5,IN], [-0.6,2.0,4.2,2.1,1.6,0.9,0.4,MID],
    [1.5,-1.4,4.4,2.0,1.6,2.8,-0.6,MID], [-1.6,-1.2,4.3,2.0,1.6,1.8,0.5,MID],
    [0.0,0.0,4.5,2.5,1.8,0.2,0.25,MID], [0.0,0.0,4.6,2.5,1.8,1.77,-0.25,MID],
    [1.1,0.8,5.5,2.1,1.6,0.6,1.05,TOP], [-1.1,-0.7,5.6,2.1,1.6,2.1,1.05,TOP],
    [-0.9,1.0,5.4,2.0,1.6,1.3,1.1,TOP], [1.0,-0.8,5.5,2.0,1.6,2.7,1.1,TOP],
    [1.8,1.2,4.9,1.8,1.5,0.8,0.9,MID], [-1.8,-1.1,4.9,1.8,1.5,2.4,0.9,MID],
    [0.0,0.0,6.0,2.5,2.3,0.4,1.42,TOP], [0.0,0.0,4.3,3.0,2.9,1.2,1.45,MID]
  ];
  for(const[cx,cy,cz,rw,rh,ang,tilt,col]of cards){
    const ca=Math.cos(ang),sa=Math.sin(ang),ct=Math.cos(tilt),st=Math.sin(tilt);
    g.card(cx,cy,cz,ca*rw,sa*rw,0,-sa*rh*st,ca*rh*st,rh*ct,col,21,0.5+(cz-3)*0.14,nc);
  }
  return g.done();
}

// Dải phân cách chuẩn Street View Mỹ Tho:
// sty 0 (Hùng Vương): bó vỉa bê tông xám + hàng rào chuỗi ngọc xanh non cắt tỉa gọn + cây tỉa nón
// sty 1 (Đường 30/4): bó vỉa sơn đỏ-trắng xen kẽ (#b83b33 / #eae8e2) + hàng cây Sanh/Si bonsai cắt tầng
// sty 2: bó vỉa bê tông xám trồng cỏ
export function median(k,p,w,sty){
  const C=hex('#cac7be'),RED=hex('#b83b33'),WHT=hex('#eceae4'),T=hex(sty===2?'#78985c':'#655442');
  const A=hex(sty===0?'#56a436':'#2f6b36'),B=hex(sty===0?'#7bc448':'#458544');
  let run=0,nc=6,nf=1.2;
  const N=p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]});
  const at=(i,o,z)=>[p[i][0]+N[i][0]*o,p[i][1]+N[i][1]*o,z];
  const lerpP=(i,t,o,z)=>[p[i][0]+(p[i+1][0]-p[i][0])*t+(N[i][0]+(N[i+1][0]-N[i][0])*t)*o,p[i][1]+(p[i+1][1]-p[i][1])*t+(N[i][1]+(N[i+1][1]-N[i][1])*t)*o,z];
  const strip=(i,h,z,o,c,t)=>{const a=o-h,b=o+h;k.quad(at(i,a,z[0]),at(i+1,a,z[0]),at(i+1,a,z[1]),at(i,a,z[1]),c);k.quad(at(i,b,z[0]),at(i+1,b,z[0]),at(i+1,b,z[1]),at(i,b,z[1]),c);k.quad(at(i,a,z[1]),at(i+1,a,z[1]),at(i+1,b,z[1]),at(i,b,z[1]),t)};
  for(let i=0;i<p.length-1;i++){
    const l=Math.hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]);
    if(sty===1&&l>.6){
      // Bó vỉa sơn sọc đỏ-trắng xen kẽ mỗi 0.9m đúng đường 30/4!
      const nSeg=Math.max(1,Math.round(l/.9));
      for(let s=0;s<nSeg;s++){
        const t0=s/nSeg,t1=(s+1)/nSeg,col=((Math.floor(run/.9)+s)&1)?WHT:RED;
        k.quad(lerpP(i,t0,-w/2,0),lerpP(i,t1,-w/2,0),lerpP(i,t1,-w/2,.28),lerpP(i,t0,-w/2,.28),col);
        k.quad(lerpP(i,t0,w/2,0),lerpP(i,t1,w/2,0),lerpP(i,t1,w/2,.28),lerpP(i,t0,w/2,.28),col);
        k.quad(lerpP(i,t0,-w/2,.28),lerpP(i,t1,-w/2,.28),lerpP(i,t1,w/2,.28),lerpP(i,t0,w/2,.28),T);
      }
    }else strip(i,w/2,[0,.26],0,C,T);
    if(sty<2&&w>1){
      const h=Math.min(.58,w*.26);
      for(const s of w>2.2?[-1,1]:[0])strip(i,h,[.26,.76],s*(w/2-h-.20),A,B);
    }
    if(sty<2)for(;nf<run+l;nf+=2.1){const t=(nf-run)/l,o=(Math.sin(nf*12.9)*.5)*w*.48,x=p[i][0]+(p[i+1][0]-p[i][0])*t+N[i][0]*o,y=p[i][1]+(p[i+1][1]-p[i][1])*t+N[i][1]*o,j=Math.floor(nf*7)%4;k.box(x,y,.82,.24,.24,.16,['#ecc23a','#db4f6e','#f4f1e8','#ea7f34'][j])}
    if(sty===0)for(;nc<run+l;nc+=16){const t=(nc-run)/l,x=p[i][0]+(p[i+1][0]-p[i][0])*t,y=p[i][1]+(p[i+1][1]-p[i][1])*t;k.cone(x,y,.3,Math.min(.8,w*.36),1.6,'#38823c',8,.12)}
    if(sty===1)for(;nc<run+l;nc+=14){const t=(nc-run)/l,x=p[i][0]+(p[i+1][0]-p[i][0])*t,y=p[i][1]+(p[i+1][1]-p[i][1])*t;k.cone(x,y,.3,.12,.9,'#5c4a3a',5,.08);k.ball(x,y,1.35,.68,.68,.38,'#2c6632',0,1);k.ball(x,y,1.88,.48,.48,.32,'#3c7e40',0,1)}
    run+=l;
  }
  for(const i of[0,p.length-1])k.quad(at(i,-w/2,0),at(i,w/2,0),at(i,w/2,.26),at(i,-w/2,.26),sty===1?RED:C);
}
// Cột đèn đại lộ Mỹ Tho: trụ thép xanh dương nhạt (đúng 132 Hùng Vương) với cần cong + đèn LED hiện đại
export function lamp(){const g=kit(),BL='#5589c4';g.cone(0,0,0,.12,7.4,BL,6,.075);g.box(.55,0,7.52,1.15,.08,.08,BL,{dx:.15});g.box(1.38,0,7.72,.82,.08,.08,BL);g.box(1.88,0,7.66,.68,.26,.11,'#fff1c4',2);g.box(0,0,.32,.36,.36,.64,'#606a70');return g.done()}
