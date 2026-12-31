# Hàng rào và cổng quanh cơ quan, trường, bệnh viện, chùa. Chạy sau clean_places.py và build_scenery.py:
#   python tools/build_fences.py <thư mục dữ liệu thô> public
# Ranh khuôn viên lấy từ OpenStreetMap/Overture; nơi không có ranh thì suy ra từ chân nhà, nên vị trí rào là gần đúng.
import json,sys,math,pickle,collections
from shapely import wkb
from shapely.geometry import shape,Point,LineString,Polygon,MultiPolygon
from shapely.affinity import affine_transform
from shapely.ops import unary_union,linemerge
from shapely.strtree import STRtree
S,O=sys.argv[1:3];K=40075016.686*math.cos(math.radians(10.355))/360;KY=110610
m=lambda g:affine_transform(g,[K,0,0,KY,-106.36*K,-10.355*KY])
Z=[(t,wkb.loads(b)) for t,b in pickle.load(open(S+'/zones.pkl','rb'))]
BL=[]
for f in json.load(open(S+'/ov_building.geojson',encoding='utf8'))['features']:
  g=m(shape(f['geometry'])).buffer(0)
  if g.area>8:BL.append(g)
BT=STRtree(BL)
g=json.load(open(O+'/data/graph.json',encoding='utf8'));n=g['nodes'];WW=[12,10,9,7.5,6.5,4.8,4.6,4.4,3.8,5,3.6,2.4,2.4,2,2.6,4]
nc=set(json.load(open(O+'/data/zones.json'))['nc']);RD=[];RC=[]
for i,e in enumerate(g['edges']):
  c=[((n[e[0]*2])/1e6*K,(n[e[0]*2+1])/1e6*KY)]+[(e[j]/1e6*K,e[j+1]/1e6*KY) for j in range(6,len(e)-1,2)]+[(n[e[1]*2]/1e6*K,n[e[1]*2+1]/1e6*KY)]
  RD.append(LineString([(x-.36*K,y-.355*KY) for x,y in c]));RC.append((e[3],i in nc))
RT=STRtree(RD)
big=lambda q:max(q.geoms,key=lambda a:a.area) if hasattr(q,'geoms') and len(q.geoms) else q
STY={'gov':0,'school':1,'edu':1,'hosp':2,'worship':3};F=[];G=[];done=[];cnt=collections.Counter()
poly=[(t,q) for t,q in Z if t!='edu' and q.area>700];pt=[(t,q) for t,q in Z if t=='edu' or q.area<=700 or t in('gov','worship')]
def make(t,P):
  own=[BL[i] for i in BT.query(P) if BL[i].intersection(P).area>.5*BL[i].area]
  if not own:return
  near=[i for i in RT.query(P.buffer(12))];cut=[RD[i].buffer(WW[RC[i][0]]/2+2.8) for i in near if not RC[i][1] and RC[i][0]<9 and RD[i].intersection(P.buffer(-5)).length<.7*RD[i].length]
  oth=[BL[i].buffer(.4) for i in BT.query(P) if BL[i].intersection(P).area<=.5*BL[i].area]
  for d in done:
    if d.intersects(P):cut.append(d.buffer(.6))
  Q=P.difference(unary_union(cut+oth)).buffer(-1.2,join_style=2).buffer(1.2,join_style=2) if cut or oth else P
  if Q.is_empty:return
  Q=big(Q);Q=Polygon(Q.exterior).simplify(.7)
  if Q.area<120 or not Q.is_valid:return
  done.append(Q);ring=LineString(Q.exterior.coords)
  # cổng: chỗ rào gần đường lớn nhất, ngang tâm nhà chính
  mb=max(own,key=lambda b:b.area).centroid;best=None
  for k in range(int(ring.length/2)):
    p=ring.interpolate(k*2+1);q=min(((RD[i].distance(p)-WW[RC[i][0]]/2,RC[i][0]) for i in near if RC[i][0]<9 and not RC[i][1]),default=None)
    if not q or q[0]>14:continue
    a,b=ring.interpolate(max(0,k*2-3)),ring.interpolate(min(ring.length,k*2+5));bend=1-math.hypot(a.x-b.x,a.y-b.y)/8
    s=q[1]*7+q[0]*1.5+p.distance(mb)*.5+bend*90
    if best is None or s<best[0]:best=(s,p,a,b)
  gap=[RD[i].buffer(2.4) for i in near if RD[i].crosses(ring) or RC[i][1]]+[b.buffer(.7) for b in own]
  w=5 if Q.area<900 else 7.5
  if best:gap.append(best[1].buffer(w/2));_,p,a,b=best;G.append([STY[t],round(p.x*10),round(p.y*10),round(math.atan2(b.y-a.y,b.x-a.x)*100),round(w*10)])
  R=ring.difference(unary_union(gap));R=linemerge(R) if R.geom_type=='MultiLineString' else R
  for l in getattr(R,'geoms',[R]):
    if l.geom_type=='LineString' and l.length>2.5:F.append([STY[t]]+[round(v*10) for c in l.coords for v in c]);cnt[t]+=l.length
for t in('school','hosp','gov','worship'):
  u=unary_union([q for s,q in poly if s==t and q.area>1500 or s==t and t!='gov' and t!='worship'])
  for q in sorted(getattr(u,'geoms',[u]),key=lambda a:-a.area):
    if q.geom_type=='Polygon' and q.area<9e4:make(t,q)
D=lambda q:any(d.contains(q) or d.distance(q)<4 for d in done)
for t,q in pt:
  c=q.centroid
  if D(c):continue
  b=[BL[i] for i in BT.query(c.buffer(14)) if BL[i].distance(c)<14]
  if not b or max(b,key=lambda x:x.area).area<70:continue
  b=max(b,key=lambda x:x.area);make(t,b.minimum_rotated_rectangle.buffer(min(14,6+math.sqrt(b.area)/4),join_style=2))
# tường hành lang vòm trường Nguyễn Đình Chiểu; tường xanh trắng Bệnh viện Đa khoa
arc=[]
for t,x,y,a0,h in((0,620,444,5121,14.4),(1,552,19,3910,14.4)):
  b=[q for q in (BL[i] for i in BT.query(Point(x,y).buffer(60))) if abs(q.area-a0)<60]
  if b:
    q=b[0];q=Polygon(big(q).exterior).simplify(.45);q=Polygon(q.exterior.coords[::1 if q.exterior.is_ccw else -1]);arc.append([t,round(h*10)]+[round(v*10) for c in q.exterior.coords[:-1] for v in c])
json.dump({'f':F,'g':G,'a':arc},open(O+'/data/fences.json','w'),separators=(',',':'));print('khuôn viên',len(done),'cổng',len(G),'mét rào',{k:round(v) for k,v in cnt.items()},'tường',len(arc))
# nhà trong khuôn viên: không vẽ mặt tiền cửa hàng (cờ 16 ở byte kiểu mái)
import struct
b=bytearray(open(O+'/data/bld.bin','rb').read());dt=STRtree(done);nb=0
for cx,cy,st,ln,_ in json.load(open(O+'/data/bld.json')):
  o=st
  while o<st+ln:
    k=b[o];v=struct.unpack_from('<%dh'%(k*2),b,o+5);c=Point(cx*1000+sum(v[::2])/k/10,cy*1000+sum(v[1::2])/k/10);b[o+2]&=15
    if len(dt.query(c,predicate='within')):b[o+2]|=16;nb+=1
    o+=5+k*4
open(O+'/data/bld.bin','wb').write(b);print('nhà trong khuôn viên',nb)
