"""Lọc địa điểm sai vị trí và lập vùng cấm xe. Chạy sau build_data.py: python tools/clean_places.py <thư mục nguồn> public"""
import json,sys,math,re,unicodedata,collections,os
from shapely.geometry import shape,Point,LineString
from shapely.ops import transform
from shapely.strtree import STRtree
S,O=sys.argv[1],sys.argv[2]
KX=math.cos(math.radians(10.355))*111320;KY=110600
m=lambda g:transform(lambda x,y,z=None:((x-106.36)*KX,(y-10.355)*KY),g)
fold=lambda s:re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s.lower().replace('đ','d')).encode('ascii','ignore').decode()).strip()
raw=S+'/places_raw.json'
if not os.path.exists(raw):open(raw,'w',encoding='utf8').write(open(O+'/data/places.json',encoding='utf8').read())
A=json.load(open(raw,encoding='utf8'));g=json.load(open(O+'/data/graph.json',encoding='utf8'))
conf={f['properties'].get('id',f.get('id')):f['properties'].get('confidence') or 0 for f in json.load(open(S+'/ov_place.geojson',encoding='utf8'))['features']}
# --- tên đường -> hình đường
def key(s):
  s=fold(s);s=re.sub(r'^(duong|d|pho|street|st)\s+','',s);s=re.sub(r'^(hem|kiet)\s+\S+\s+','',s)
  return {'30 4':'30 thang 4','ba muoi thang tu':'30 thang 4','ql 1a':'quoc lo 1','ql 50':'quoc lo 50','ql50':'quoc lo 50','ql 60':'quoc lo 60','ql60':'quoc lo 60','le thi hong gam':'le thi hong gam','nam ky khoi nghia':'nam ky khoi nghia'}.get(s,s)
N=g['nodes'];nd=lambda i:((106+N[i*2]/1e6-106.36)*KX,(10+N[i*2+1]/1e6-10.355)*KY)
def geo(e):return[nd(e[0])]+[((106+e[j]/1e6-106.36)*KX,(10+e[j+1]/1e6-10.355)*KY) for j in range(6,len(e)-1,2)]+[nd(e[1])]
L=[LineString(geo(e)) for e in g['edges']];RN=collections.defaultdict(list)
for e,l in zip(g['edges'],L):
  k=key(g['names'][e[5]]) if e[5] else ''
  if len(k)>3 and not k.startswith('cau '):RN[k].append(l)
print('tên đường',len(RN));names=sorted(RN,key=len,reverse=True)
alias=[(r'\b(ql|quoc lo)\s?(1a?|50|60)\b',lambda x:'quoc lo '+x.group(2).replace('1a','1')),(r'\b30\s?(thang)?\s?4\b|\bba muoi thang tu\b',lambda x:'30 thang 4'),(r'\bdt\s?(\d+)\b|\bduong tinh (\d+)\b',lambda x:'duong tinh '+(x.group(1) or x.group(2)))]
OUT='cai lay|cai be|go cong|chau thanh|cho gao|tan phuoc|cao lanh|sa dec|vinh long|ben tre|long an|tan an|ho chi minh|tp hcm|sai gon|ha noi|can tho|hong ngu|lap vo|lai vung|thap muoi|tam nong|thanh binh|my phuoc tay|tan phu dong'.split('|')
# --- vùng công cộng: không có cửa hàng tư nhân, không có xe chạy
Z=[];school=[]
for f in json.load(open(S+'/ov_land_use.geojson',encoding='utf8'))['features']:
  p=f['properties'];c,s=p.get('class') or '',p.get('subtype') or ''
  t='school' if c in('school','college','university','kindergarten') or s=='education' else 'park' if c in('park','garden','playground','pitch','stadium','recreation_ground','plaza') or s in('park','horticulture_none') else 'worship' if s=='religious' or c in('religious','churchyard') else 'gov' if c in('government','public','civic','military','base') or s in('military',) else 'cem' if s=='cemetery' else 'hosp' if c in('hospital','clinic') or s=='medical' else ''
  G=m(shape(f['geometry']))
  if t and G.area>60 and 'olygon' in G.geom_type and G.area<4e5:Z.append((t,G.buffer(0)))
print('vùng',collections.Counter(z[0] for z in Z))
xy=lambda a:Point((a[2]-106.36)*KX,(a[3]-10.355)*KY)
bl=[m(shape(f['geometry'])) for f in json.load(open(S+'/ov_building.geojson',encoding='utf8'))['features']];BT=STRtree(bl)
osm=lambda a:'-' not in a[0]
PUB=re.compile(r'tinh uy|uy ban nhan dan|\bubnd\b|hoi dong nhan dan|hdnd|cong an|toa an|vien kiem sat|thanh uy|dang uy|so (tai chinh|noi vu|y te|giao duc|xay dung|tu phap|nong nghiep|van hoa|cong thuong|ngoai vu)|bo chi huy|hai quan|kho bac|cuc thue|chi cuc|trung tam hoi nghi|hanh chinh')
SCH=re.compile(r'\b(truong|thcs|thpt|tieu hoc|mam non|mau giao|dai hoc|cao dang)\b')
for a in A:
  if a[4]=='gov' and PUB.search(fold(a[1])) or a[4]=='worship' and osm(a):
    q=xy(a);b=[bl[i] for i in BT.query(q.buffer(12)) if bl[i].distance(q)<12];Z.append(('gov' if a[4]=='gov' else 'worship',q.buffer(16).union(max(b,key=lambda x:x.area).buffer(6)) if b else q.buffer(18)))
# vùng của các công trình dựng riêng
for lng,lat,r in((106.37357,10.3633,95),(106.36498,10.36148,34)):Z.append(('worship',m(Point(lng,lat)).buffer(r)))
ZT=STRtree([z[1] for z in Z])
cnt=collections.Counter((a[2],a[3]) for a in A if not osm(a));why=collections.Counter();K=[];drop=[]
FIX={'da171203-375e-4619-8f0c-741ccebe1ccd':'Tỉnh ủy Đồng Tháp'}
BAD={'543669d8-7d87-4653-b48f-d74f10974f42'} # trùng với UBND tỉnh Đồng Tháp
def judge(a):
  if a[0] in BAD:return'trùng nhau'
  if osm(a) or a[0] in FIX or a[4] in('gov','edu') and conf.get(a[0],0)>.75 and cnt[a[2],a[3]]<3:return''
  ad=fold(a[6]);full=ad
  for r,f in alias:ad=re.sub(r,f,ad)
  if any(re.search(r'\b'+o+r'\b',full) for o in OUT) and 'my tho' not in full:return'địa chỉ ở nơi khác'
  q=xy(a);hit=[n for n in names if re.search(r'\b'+re.escape(n)+r'\b',ad)]
  d=min((l.distance(q) for n in hit for l in RN[n]),default=None)
  if d is not None and d>70:return'ghim xa con đường trong địa chỉ'
  if cnt[a[2],a[3]]>=3 and not(d is not None and d<35 and cnt[a[2],a[3]]<5):return'nhiều nơi dồn vào một điểm'
  z={Z[i][0] for i in ZT.query(q,'intersects')}
  if z&{'gov','worship','school','park','cem'} and a[4] not in('gov','worship','edu','school','sight','nature','bank') and not(SCH.search(fold(a[1])) and'school'in z):return'nằm trong cơ quan, trường, chùa, công viên'
  if z&{'gov'} and a[4] not in('gov','sight'):return'nằm trong cơ quan, trường, chùa, công viên'
  c=conf.get(a[0],0)
  if d is None and c<.62:return'không có địa chỉ đối chiếu, độ tin thấp'
  if c<.4:return'độ tin thấp'
  return''
for a in A:
  w=judge(a)
  if w:why[w]+=1;drop.append([a[1],a[6],w]);continue
  a=list(a);a[1]=FIX.get(a[0],a[1])
  if a[4]=='gov' and a[0][0:1]!='w' and'-'in a[0] and'gov.vn'not in(a[8] or''):a[8]=''
  if re.match(r'(truong )?(thcs|thpt|tieu hoc|mam non|mau giao|trung hoc|dai hoc|cao dang)\b',re.sub(r'^truong (trung hoc|tieu hoc|mam non|mau giao|dai hoc|cao dang|thcs|thpt)',r'\1',fold(a[1]))) and a[4]!='edu':a[4],a[5]='edu','Trường học'
  K.append(a)
# trùng tên gần nhau: giữ bản từ OpenStreetMap hoặc bản tin cậy hơn
K.sort(key=lambda a:(not osm(a),-conf.get(a[0],0)));R=[];seen=collections.defaultdict(list)
for a in K:
  n=' '.join(w for w in fold(a[1]).split() if w not in('tien','giang','dong','thap','my','tho','cu','tinh','tp'));q=xy(a)
  if any(q.distance(o)<130 for o in seen[n]):why['trùng nhau']+=1;continue
  seen[n].append(q);R.append(a)
R.sort(key=lambda a:a[10] if len(a)>10 else 5)
json.dump(R,open(O+'/data/places.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
json.dump(drop,open(S+'/dropped.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
print('giữ',len(R),'/',len(A),dict(why))
# --- đoạn đường nội bộ: chỉ người đi bộ. Đường phố thật (cấp 0-6) không bị cấm
nc=[]
for i,(e,l) in enumerate(zip(g['edges'],L)):
  if e[3]<=6 and e[5]:continue
  if e[3]<=4:continue
  c=l.interpolate(.5,True)
  if any(Z[j][1].contains(c) for j in ZT.query(c)):nc.append(i)
park=[]
for t,G in Z:
  if t=='park' and G.area>400:
    a,b,c,d=G.bounds;s=max(9,math.sqrt(G.area)/7)
    for i in range(int((c-a)/s)+1):
      for j in range(int((d-b)/s)+1):
        q=Point(a+i*s+(j%2)*s/2,b+j*s)
        if G.contains(q):park.append((round(q.x,1),round(q.y,1)))
sp=[xy(a) for a in R if a[4] in('edu','school') and SCH.search(fold(a[1]))];sch=[]
for q in sp+[z[1].centroid for z in Z if z[0]=='school']:
  if all(math.hypot(q.x-a,q.y-b)>90 for a,b in sch):sch.append((round(q.x,1),round(q.y,1)))
json.dump({'nc':nc,'school':sch,'park':park[:1500]},open(O+'/data/zones.json','w'),separators=(',',':'));print('đoạn cấm xe',len(nc),'trường',len(sch),'chỗ ngồi',len(park))
import pickle
pickle.dump([(t,G.wkb) for t,G in Z if t in('gov','school','hosp','worship')]+[('edu',xy(a).wkb) for a in A if a[4]=='edu' and SCH.search(fold(a[1])) and osm(a)],open(S+'/zones.pkl','wb'))
