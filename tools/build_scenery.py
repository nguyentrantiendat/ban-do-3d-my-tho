"""Dựng cảnh trí: cây, mặt nước, tuyến thuyền.
python tools/build_scenery.py <thư mục chứa ov_*.geojson của Overture và s2.npz từ build_satellite.py> public"""
import json,sys,math,random,array,struct,collections
import numpy as np
from shapely.geometry import shape,LineString,Point,box,Polygon
from shapely.ops import unary_union,transform
from shapely.strtree import STRtree
from shapely import points,contains_xy,prepare
sys.stdout.reconfigure(encoding='utf8');random.seed(7);R=np.random.default_rng(7)
S,OUT=sys.argv[1:3];C=40075016.686;LA=math.radians(10.355);K=C*math.cos(LA)
my=lambda la:(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2;Y0=my(10.355)
m=lambda g:transform(lambda x,y,z=None:((np.asarray(x)-106.36)/360*K,(Y0-my(np.asarray(y)))*K),g)
# --- ảnh vệ tinh Sentinel-2: b,g,r,nir trên lưới web mercator
S2=np.load(S+'/s2.npz')['m'].astype('f4');SH,SWd=S2.shape[1:]
_x=lambda l:(l-106.36)/360*K
SX0,SX1=_x(106.24),_x(106.46);SY0,SY1=(Y0-my(10.44))*K,(Y0-my(10.28))*K
px=lambda x,y:(np.clip(((np.asarray(x)-SX0)/(SX1-SX0)*SWd).astype(int),0,SWd-1),np.clip(((SY0-np.asarray(y))/(SY0-SY1)*SH).astype(int),0,SH-1))
NDVI=(S2[3]-S2[2])/np.maximum(S2[3]+S2[2],50)
load=lambda t:json.load(open(f'{S}/ov_{t}.geojson',encoding='utf8'))['features']
W=m(unary_union([shape(f['geometry']) for f in json.load(open(OUT+'/data/wards.json',encoding='utf8'))['features']])).buffer(0)
LMK=unary_union([Polygon(p).buffer(1.5) for p in ([(439,329),(435,264),(378,267),(381,332)],[(359,-210),(325,-208),(326,-193),(359,-194)],
  [(1477,906),(1500.5,903.5),(1494.5,829),(1471.5,830)],[(1418,868),(1446,868),(1446,848),(1441,834),(1423,834),(1418,848)],[(1455,956),(1489,953),(1488.5,948.5),(1455,951.5)],
  [(566.7,729),(565,702.4),(522.5,705),(523.5,731)],[(524,707),(524,728),(500,729),(500,708)],[(1274,1017),(1303,968),(1293,963),(1264,1011)],[(-225,101),(-219,135),(-205,132),(-211,99)])]+
  [Point(p).buffer(r) for p,r in (((856.4,-283),7),((109.4,762),8),((1460,766),9),((-3798.6,3354),10),((1463,795),5),((1497,796),5),((184,-279),6),((525,737),6))])
LMT=unary_union([LMK.buffer(4),Polygon([(1468,832),(1496,830),(1500,790),(1458,790)]),Point(856,-283).buffer(12),Point(1460,766).buffer(16)]);prepare(LMK);prepare(LMT)
HZ=np.load(S+'/heights.npz');HT=HZ['h'];HB=HZ['b']
from rasterio.warp import transform as warp
lat_=lambda y:np.degrees(np.arctan(np.sinh(math.pi*(1-2*(Y0-np.asarray(y)/K)))))
def height(g):
  a,b,c,d=g.bounds;n=max(4,min(14,int(max(c-a,d-b)/1.5)));gx,gy=np.meshgrid(np.linspace(a,c,n),np.linspace(b,d,n));k=contains_xy(g,gx,gy);gx,gy=gx[k],gy[k]
  if not len(gx):gx,gy=np.array([g.centroid.x]),np.array([g.centroid.y])
  u,v=warp('EPSG:4326','EPSG:32648',106.36+gx/K*360,lat_(gy));i=((np.array(u)-HB[0])/2).astype(int).clip(0,HT.shape[2]-1);j=((HB[3]-np.array(v))/2).astype(int).clip(0,HT.shape[1]-1)
  return float(np.percentile(HT[0][j,i],65))
area=W.buffer(900);prepare(area);prepare(W)
# --- mặt nước
wat=unary_union([m(shape(f['geometry'])).buffer(0) for f in load('water') if 'Polygon' in f['geometry']['type']]).intersection(W.buffer(4200).envelope)
polys=[p.simplify(1.2) for p in getattr(wat,'geoms',[wat]) if p.area>150]
ring=lambda r:[int(round(v*10)) for c in list(r.coords)[:-1] for v in c]
wjs=[[ring(p.exterior)]+[ring(i) for i in p.interiors if Polygon(i).area>60] for p in polys if p.geom_type=='Polygon']
# --- tuyến thuyền: giữa dòng, quét theo kinh tuyến
minx,miny,maxx,maxy=W.buffer(500).bounds;chains=[];x=minx
big=unary_union([p for p in polys if p.area>60000]);prepare(big)
while x<maxx:
  c=LineString([(x,miny-3000),(x,maxy)]).intersection(big);segs=[(g.coords[0][1],g.coords[-1][1]) for g in getattr(c,'geoms',[c]) if g.geom_type=='LineString' and g.length>130]
  used=set()
  for a,b in [sorted(s) for s in segs]:
    best=None
    for i,ch in enumerate(chains):
      if i in used or ch[-1][0]<x-90:continue
      pa,pb=ch[-1][2:];ov=min(b,pb)-max(a,pa)
      if ov>.45*min(b-a,pb-pa) and (best is None or ov>best[0]):best=(ov,i)
    pt=(x,(a+b)/2,a,b)
    if best:chains[best[1]].append(pt);used.add(best[1])
    else:chains.append([pt])
  x+=60
boats=[]
for ch in chains:
  if len(ch)<14:continue
  ys=[p[1] for p in ch];ys=np.convolve(np.pad(ys,4,mode='edge'),np.ones(9)/9,'valid');w=[(p[3]-p[2]) for p in ch]
  for f in(-.24,.02,.26):
    l=[(p[0],y+f*wd) for p,y,wd in zip(ch,ys,w)];run=[]
    for q in l+[None]:
      if q and big.contains(Point(q).buffer(25)):run.append(q)
      else:
        if len(run)>12:boats.append([int(round(v)) for q2 in run for v in q2])
        run=[]
def wcol(p):
  q=p.buffer(-8);q=q if not q.is_empty else p;a,b,c,d=q.bounds;gx,gy=np.meshgrid(np.linspace(a,c,60),np.linspace(b,d,60));k=contains_xy(q,gx,gy)
  if not k.any():return[112,120,92]
  i,j=px(gx[k],gy[k]);v=[float(np.median(S2[n][j,i])) for n in(2,1,0)];v=[(max(0,min(1,(x-150)/2100)))**.6*255 for x in v];return[round(t) for t in v]
wc=[wcol(p) for p in polys if p.geom_type=='Polygon'];print(wc)
json.dump({'water':wjs,'col':wc,'boats':boats},open(OUT+'/data/water.json','w'),separators=(',',':'))
print('nước',len(wjs),'thuyền',len(boats))
# --- cây
B=[m(shape(f['geometry'])) for f in load('building')];B=[b for b in B if b.intersects(area)];TB=STRtree(B);print('nhà',len(B))
WD={'motorway':12,'trunk':10,'primary':9,'secondary':7.5,'tertiary':6.5}
seg=[(m(shape(f['geometry'])),f['properties'].get('class')) for f in load('segment') if f['geometry']['type']=='LineString']
seg=[(g,c) for g,c in seg if g.intersects(area)];TR=STRtree([g for g,_ in seg])
half=lambda c:WD.get(c,4.6)/2+.8
cand=[] # x,y,loại (0 tròn, 1 dừa, 2 cao), cỡ
for g,c in seg:
  if c in('motorway','footway','steps','path') or g.length<12:continue
  main=c in('primary','secondary','tertiary','trunk');step=15 if main else 23;d=random.random()*step
  while d<g.length:
    a=g.interpolate(max(0,d-1));b=g.interpolate(min(g.length,d+1));L=math.hypot(b.x-a.x,b.y-a.y) or 1
    for sd in(-1,1):
      if random.random()<(.72 if main else .4):
        o=half(c)+1.2+random.random()*.8;cand.append((( a.x+b.x)/2-(b.y-a.y)/L*o*sd,(a.y+b.y)/2+(b.x-a.x)/L*o*sd,2 if main and random.random()<.35 else 1 if random.random()<.22 else 0,random.uniform(.75,1.15)))
    d+=step*random.uniform(.8,1.3)
# Dải phân cách: tìm hai chiều đường một chiều chạy song song, lấy đường giữa
GR=json.load(open(OUT+'/data/graph.json',encoding='utf8'));gn=GR['nodes'];gx=lambda l:_x(l);gy=lambda l:float((Y0-my(l))*K)
WW=[12,10,9,7.5,6.5,4.8,4.6,4.4,3.8,5,3.6,2.4,2.4,2,2.6,4];EG=[]
for e in GR['edges']:
  c=[(gx(106+gn[e[0]*2]/1e6),gy(10+gn[e[0]*2+1]/1e6))]+[(gx(106+e[j]/1e6),gy(10+e[j+1]/1e6)) for j in range(6,len(e)-1,2)]+[(gx(106+gn[e[1]*2]/1e6),gy(10+gn[e[1]*2+1]/1e6))]
  EG.append(LineString(c[::-1] if (e[4]&24)==16 else c))
ow=[i for i,e in enumerate(GR['edges']) if e[3]<=4 and e[4]&2 and (e[4]&24) in(8,16) and EG[i].length>4 and EG[i].intersects(W)];OT=STRtree([EG[i] for i in ow]);AT=STRtree(EG)
nm=lambda i:GR['names'][GR['edges'][i][5]] if GR['edges'][i][5] else ''
def tang(l,d):
  a,b=l.interpolate(max(0,d-1)),l.interpolate(min(l.length,d+1));q=math.hypot(b.x-a.x,b.y-a.y) or 1;return (b.x-a.x)/q,(b.y-a.y)/q
MED=[];HV=[EG[i] for i in range(len(EG)) if 'Hùng Vương' in nm(i) and EG[i].centroid.x>380 and EG[i].centroid.x<760 and GR['edges'][i][3]<=4];mlamp=[];own=set();treeM=[]
for i in ow:
  l=EG[i];run=[];style=None
  def close():
    global run
    if len(run)>2:
      ws=sorted(r[2] for r in run)[len(run)//2];MED.append((style,ws,[r[:2] for r in run]))
    run=[]
  n=max(2,int(l.length/5));
  for k in range(n+1):
    d=l.length*k/n;p=l.interpolate(d);tx,ty=tang(l,d);best=None
    for j in OT.query(p.buffer(26)):
      o=EG[ow[j]]
      if ow[j]==i:continue
      q=o.interpolate(o.project(p));vx,vy=q.x-p.x,q.y-p.y;dd=math.hypot(vx,vy)
      if dd<5 or dd>26 or abs(vx*tx+vy*ty)>dd*.25 or tx*vy-ty*vx<=0:continue
      ox,oy=tang(o,o.project(p))
      if tx*ox+ty*oy>-.9:continue
      if best is None or dd<best[0]:best=(dd,q,ow[j])
    if not best or not(ty>0 or (abs(ty)<.02 and tx>0)):close();continue
    dd,q,j=best;w=dd-(WW[GR['edges'][i][3]]+WW[GR['edges'][j][3]])/2-.5;mx,my_=(p.x+q.x)/2,(p.y+q.y)/2;M_=Point(mx,my_)
    cross_=any(e not in(i,j) and GR['edges'][e][3]<=9 and EG[e].distance(M_)<4.5 for e in AT.query(M_.buffer(5)))
    if w<.7 or cross_ or wat.intersects(M_.buffer(3)):close();continue
    a=nm(i)+nm(j);style=0 if 'Hùng Vương' in a else 1 if '30 Tháng 4' in a else 2;own.update((i,j)) if style<2 else None;run.append((mx,my_,min(w,3.2 if style==0 else 5)))
  close()
for st,w,p in MED:
  l=LineString(p);d=8
  while st<2 and d<l.length-4:
    q=l.interpolate(d);tx,ty=tang(l,d);mlamp+=[round(q.x*10),round(q.y*10),round(math.atan2(tx,-ty)*100)];d+=34
  d=3
  while st==1 and d<l.length-3:q=l.interpolate(d);treeM.append((q.x,q.y,0,random.uniform(.55,.75)));d+=random.uniform(8,12)
json.dump({'lines':[[st,round(w*10)]+[round(v*10) for c in LineString(p).simplify(.15).coords for v in c] for st,w,p in MED],'lamps':mlamp,'e':sorted(own)},open(OUT+'/data/medians.json','w'),separators=(',',':'));print('dải phân cách',len(MED),collections.Counter(s for s,_,_ in MED),'cột đèn giữa đường',len(mlamp)//3,'đoạn Hùng Vương',len(HV))
# Cây ven đường chỉ giữ nơi vệ tinh thấy tán lá (lấy điểm xanh nhất trong 10 m quanh)
def green(x,y):return max(float(NDVI[tuple(int(v) for v in px(x+a,y+b)[::-1])]) for a in(-7,0,7) for b in(-7,0,7))
cand=[c for c in cand if random.random()<min(1,max(0,(green(c[0],c[1])-.30)/.28))];road=len(cand)
# vườn cây, dừa, công viên: đặt đúng nơi vệ tinh thấy tán lá
x0,y0,x1,y1=W.bounds
for st,lo in((13,.62),):
  gx,gy=np.meshgrid(np.arange(x0,x1,st),np.arange(y0,y1,st));gx=gx.ravel()+R.uniform(-6,6,gx.size);gy=gy.ravel()+R.uniform(-6,6,gy.size);k=contains_xy(W,gx,gy);gx,gy=gx[k],gy[k]
  i,j=px(gx,gy);nv=NDVI[j,i];rd=S2[2][j,i];dens=np.clip((nv-lo)/.2,0,1)*np.where(rd<650,1,.35);dist=np.hypot(gx-300,gy);dens*=np.interp(dist,[0,3000,9000],[.95,.62,.3]);k=R.random(gx.size)<dens
  south=(gy<-300)
  for a,b,so in zip(gx[k],gy[k],south[k]):cand.append((a,b,1 if random.random()<(.62 if so else .4) else 0,random.uniform(.75,1.3)))
A=np.array(cand);P=points(A[:,:2]);ok=contains_xy(area,A[:,0],A[:,1]);bw=wat.buffer(1);prepare(bw);ok&=~contains_xy(bw,A[:,0],A[:,1]);ok&=~contains_xy(LMT,A[:,0],A[:,1])
i,_=TB.query(P,predicate='dwithin',distance=1.6);ok[np.unique(i)]=False
i,j=TR.query(P,predicate='dwithin',distance=7);rg=[g for g,_ in seg];D=np.array([half(c) for _,c in seg])
from shapely import distance
d=distance(P[i],np.array(rg,dtype=object)[j]);ok[np.unique(i[d<D[j]+.3])]=False
hv=unary_union(HV).buffer(17);prepare(hv);ok&=~contains_xy(hv,A[:,0],A[:,1])
if treeM:A=np.vstack([A,np.array(treeM)]);ok=np.append(ok,np.ones(len(treeM),bool))
A=A[ok];print('ứng viên',len(cand),'ven đường',road,'giữ',len(A))
if len(A)>170000:A=A[np.sort(R.choice(len(A),170000,replace=False))]
cell=np.floor(A[:,0]/250)*10000+np.floor(A[:,1]/250);A=A[np.argsort(cell,kind='stable')]
# mỗi cây 6 byte: x,y (int16, 0,5 m), loại, cỡ
xy=np.round(A[:,:2]*2).astype('<i2');ts=np.stack([A[:,2],np.round(A[:,3]*100)],1).astype('u1')
open(OUT+'/data/trees.bin','wb').write(xy.tobytes()+ts.tobytes())
# --- nhà: chân nhà + chiều cao, chia ô 1 km. Cùng công thức chiều cao với build_data.py
import collections
KX=111320*math.cos(math.radians(10.36));KY=110600;C0=60
m2=lambda x,y:((x-106.35)*KX,(y-10.36)*KY)
raw=load('building');hh=[];grid=collections.Counter()
for f in raw:
  g=shape(f['geometry'])
  if not g.is_valid:g=g.buffer(0)
  if g.is_empty:continue
  q=m(g)
  if not W.contains(q.representative_point()):continue
  c=g.centroid;x,y=m2(c.x,c.y);a=g.area*KX*KY;hh.append((q,a,x,y,f['properties'],f['id']));grid[int(x//C0),int(y//C0)]+=a
from shapely.geometry.polygon import orient
cnt=collections.Counter()
def roof(x,y): # 0 không rõ, 1 ngói đỏ, 2 xanh dương, 3 trắng sáng, 4 xám, 5 nâu gỉ, 6 xanh lá
  i,j=px(x,y);b,g,r=S2[0][j,i],S2[1][j,i],S2[2][j,i];br=(r+g+b)/3
  k=1 if r>1.32*g and r>1.45*b and r>900 else 2 if b>1.1*r and b>1100 else 5 if r>1.15*g and r>1.25*b and br<1500 else 3 if br>2000 else 4 if br>1050 else 6 if g>1.08*r and g>1.1*b and br>900 else 0
  cnt[k]+=1;return k
WP=[Point(((p[2]-106.36)/360*K,(Y0-my(p[3]))*K)) for p in json.load(open(OUT+'/data/places.json',encoding='utf8')) if (p[4]=='worship' and any(w in p[1].lower() for w in ('chùa','đình','miếu','tịnh xá','thiền','chua '))) or 'Nhà tưởng niệm' in p[1]];WT=STRtree(WP)
def tint(g): # màu mái thật từ ảnh vệ tinh, RGB565
  i,j=px(*g.representative_point().coords[0]);v=np.array([S2[n][j,i] for n in(2,1,0)]);t=np.clip((v-150)/2700,0,1)**.55;t[1]=min(t[1],max(t[0],t[2])*1.0);t=np.clip(t.mean()+(t-t.mean())*1.7,.16,.95);R_,G,B_=(t*[31,63,31]).round().astype(int);return int(R_)<<11|int(G)<<5|int(B_)
cells=collections.defaultdict(list);BL=[];BH=[]
for q,a,x,y,p,id in hh:
  i,j=int(x//C0),int(y//C0);cov=sum(grid[i+u,j+v] for u in(-1,0,1) for v in(-1,0,1))/(9*C0*C0);r=int(id[:6],16)/0xffffff
  h=p.get('height') or (p.get('num_floors') or 0)*3.4
  hm=height(q)*.94
  if h:pass
  elif hm>=2.4:h=hm
  elif a<18:h=2.8
  elif a>700:h=7+r*3
  else:h=3.4*(1+(cov>.22 and r>.35)+(cov>.36)+(cov>.45 and r>.55)+(cov>.45 and r>.93)*2)+r*.9
  for g in getattr(q,'geoms',[q]):
    if g.geom_type!='Polygon' or g.area<5:continue
    s=orient(Polygon(g.exterior).simplify(.45),1)
    if s.is_empty or s.geom_type!='Polygon':continue
    k=list(s.exterior.coords)[:-1]
    if len(k)>60:k=list(orient(s.simplify(2),1).exterior.coords)[:-1]
    if len(k)<3 or len(k)>255:continue
    c=s.centroid
    if LMK.contains(c) or LMK.intersection(s).area>.4*s.area:continue
    rf=roof(c.x,c.y)
    if s.area>60 and len(WT.query(s,predicate='dwithin',distance=2)):
      q4=s.minimum_rotated_rectangle
      if s.area/q4.area>.62:k=list(orient(q4,1).exterior.coords)[:-1];rf=7;h=min(h,7)
    cells[int(c.x//1000),int(c.y//1000)].append((h,k,rf,tint(s)));BL.append(s);BH.append(h)
out=bytearray();idx=[]
for (cx,cy),bs in sorted(cells.items()):
  st=len(out);n=0
  for h,k,rf,co in bs:
    out+=struct.pack('<BBBH',len(k),min(255,round(h*2)),rf,co)
    for x,y in k:out+=struct.pack('<hh',round((x-cx*1000)*10),round((y-cy*1000)*10))
  idx.append([cx,cy,st,len(out)-st,len(bs)])
open(OUT+'/data/bld.bin','wb').write(out);print('nhà 3D',len(BL),len(idx),'ô',len(out)//1024,'KB')
# --- biển hiệu: mặt tường quay ra đường gần nhất
T2=STRtree(BL);RD=[g for g,c in seg if c not in('motorway','footway','steps','path')];T3=STRtree(RD);sg={};used=collections.defaultdict(list)
for p in json.load(open(OUT+'/data/places.json',encoding='utf8')):
  if p[4] in('nature','transport') and p[5]!='Trạm xăng':continue
  P0=m(Point(p[2],p[3]));bi=T2.query_nearest(P0,max_distance=14)
  ri=T3.query_nearest(P0,max_distance=70)
  if not len(bi) or not len(ri):continue
  b=BL[bi[0]];rd=RD[ri[0]];rp=rd.interpolate(rd.project(b.centroid));best=None
  k=list(b.exterior.coords)
  for a,c in zip(k,k[1:]):
    L=math.hypot(c[0]-a[0],c[1]-a[1])
    if L<2.4:continue
    mx,my_=(a[0]+c[0])/2,(a[1]+c[1])/2;nx,ny=(c[1]-a[1])/L,-(c[0]-a[0])/L;vx,vy=rp.x-mx,rp.y-my_;D=math.hypot(vx,vy) or 1
    s=(nx*vx+ny*vy)/D-D*.03
    if best is None or s>best[0]:best=(s,mx,my_,math.atan2(ny,nx),L,D)
  if not best or best[0]<.25 or best[5]>45:continue
  _,x,y,an,L,_=best;lv=0
  for ux,uy,ul in used[round(x/20),round(y/20)]:
    if math.hypot(ux-x,uy-y)<2.5:lv=max(lv,ul+1)
  if lv>2 or 3.2+lv*1.5>BH[bi[0]]+.8:continue
  used[round(x/20),round(y/20)].append((x,y,lv));sg[p[0]]=[round(x,1),round(y,1),round(an,2),round(min(L*.92,7),1),lv]
json.dump(sg,open(OUT+'/data/signs.json','w'),separators=(',',':'));print('biển hiệu',len(sg))
json.dump(idx,open(OUT+'/data/bld.json','w'),separators=(',',':'))
print('mái',cnt)
# --- ảnh nền: làm dịu điểm chói của mái nhà để không lẫn với nhà 3D
from PIL import Image,ImageFilter
def gb(a,r):
  n=int(r*3)+1;k=np.exp(-np.arange(-n,n+1)**2/(2*r*r));k/=k.sum()
  for ax in(0,1):
    w=[(n,n) if i==ax else(0,0) for i in(0,1)];p=np.pad(a.astype('f4'),w,'edge');a=sum(k[i]*np.take(p,range(i,i+a.shape[ax]),ax) for i in range(2*n+1))
  return a
# Tô màu phẳng kiểu tranh nền phim hoạt hình: đất sáng, cỏ, cây rậm theo chỉ số xanh của ảnh vệ tinh
vi=gb((S2[3]-S2[2])/np.maximum(S2[3]+S2[2],50),.8);lu=gb(S2[1],1.2);C=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.;sst=lambda a,b,x:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))[...,None]
t=C('#f3ecdd')*np.ones(vi.shape+(3,));t=t+(C('#d3e8a6')-t)*sst(.27,.36,vi);t=t+(C('#a9d97c')-t)*sst(.42,.5,vi);t=t+(C('#82c765')-t)*sst(.58,.66,vi);t=t*(1+np.clip((lu-gb(S2[1],6))/6000,-.04,.04)[...,None])
nd=(S2[1]-S2[3])/np.maximum(S2[1]+S2[3],50);wm=np.asarray(Image.fromarray((np.clip((nd-.02)/.12,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(1)))[...,None]/255.
t=t*(1-wm)+np.array([.22,.64,.86])*wm # mặt nước xanh biển
im=Image.fromarray((np.clip(t,0,1)*255).astype('u1'));im.save(OUT+'/data/ground.webp',quality=62,method=6);im.save(S+'/ground.jpg',quality=90)
