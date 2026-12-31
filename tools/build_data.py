"""Dựng dữ liệu tĩnh cho bản đồ.
python tools/build_data.py <thư mục chứa ov_*.geojson của Overture> <thư mục chứa wards.json, poi.json của OSM> public"""
import json,sys,os,re,math,shutil,collections,unicodedata
from shapely.geometry import shape,LineString,Point,box,mapping,Polygon
from shapely.ops import unary_union,polygonize,transform,substring
from shapely.strtree import STRtree
from shapely.prepared import prep
from shapely import affinity
import mapbox_vector_tile as mvt
sys.stdout.reconfigure(encoding='utf8')
S,D,OUT=sys.argv[1:4]
nfc=lambda s:unicodedata.normalize('NFC',re.sub(r'\s+',' ',s)).strip()
load=lambda t:json.load(open(f'{S}/ov_{t}.geojson',encoding='utf8'))['features']
KX=111320*math.cos(math.radians(10.36));KY=110600
m=lambda g:transform(lambda x,y,z=None:((x-106.35)*KX,(y-10.36)*KY),g)
ll=lambda g:transform(lambda x,y,z=None:(x/KX+106.35,y/KY+10.36),g)
def dump(p,o):
  s=json.dumps(o,ensure_ascii=False,separators=(',',':'));open(f'{OUT}/data/{p}','w',encoding='utf8').write(s);print(p,len(s)//1024,'KB')
def rnd(g,n=6):
  f=lambda c:[round(c[0],n),round(c[1],n)] if isinstance(c[0],(int,float)) else [f(i) for i in c]
  g=mapping(g);return {'type':g['type'],'coordinates':f(g['coordinates'])}

# --- Phường
INFO={'Mỹ Tho':('my-tho',6.39,66766,'Phường 1, Phường 2 và phường Tân Long'),
'Đạo Thạnh':('dao-thanh',14.28,73370,'Phường 4, Phường 5 và xã Đạo Thạnh'),
'Mỹ Phong':('my-phong',23.00,50731,'Phường 9, xã Mỹ Phong và xã Tân Mỹ Chánh'),
'Thới Sơn':('thoi-son',15.21,38490,'Phường 6 và xã Thới Sơn'),
'Trung An':('trung-an',23.38,70479,'Phường 10, xã Trung An và xã Phước Thạnh')}
W={};wf=[]
for r in json.load(open(D+'/wards.json',encoding='utf8'))['elements']:
  n=r['tags']['name'].replace('Phường ','')
  g=unary_union(list(polygonize(unary_union([LineString([(p['lon'],p['lat']) for p in q['geometry']]) for q in r['members'] if q['type']=='way']))))
  W[n]=g;i=INFO[n];c=g.representative_point()
  wf.append({'type':'Feature','id':len(wf)+1,'properties':{'id':i[0],'name':n,'area':i[1],'pop':i[2],'from':i[3],'bbox':[round(v,5) for v in g.bounds],'c':[round(c.x,5),round(c.y,5)]},'geometry':rnd(g)})
dump('wards.json',{'type':'FeatureCollection','features':wf})
ALL=unary_union(list(W.values()));PW={k:prep(v) for k,v in W.items()}
def ward(p):
  for k,v in PW.items():
    if v.contains(p):return INFO[k][0]
dump('mask.json',{'type':'Feature','properties':{},'geometry':rnd(box(105.5,9.7,107.2,11.1).difference(ALL),5)})

# --- Địa điểm
GROUP={'food_and_drink':'food','shopping':'shop','lodging':'stay','health_care':'health','education':'edu','community_and_government':'gov',
'cultural_and_historic':'sight','arts_and_entertainment':'fun','sports_and_recreation':'fun','travel_and_transportation':'transport','geographic_entities':'nature'}
VI=dict(l.split('=') for l in '''coffee_shop=Quán cà phê
cafe=Quán cà phê
restaurant=Nhà hàng
diner=Quán ăn
vietnamese_restaurant=Món Việt
bubble_tea_shop=Trà sữa
bakery=Tiệm bánh
fast_food_restaurant=Thức ăn nhanh
seafood_restaurant=Hải sản
vegetarian_restaurant=Quán chay
barbecue_restaurant=Quán nướng
soup_restaurant=Bún, phở, hủ tiếu
bar=Quán bar
spa=Spa
beauty_salon=Thẩm mỹ viện
hair_salon=Tiệm tóc
barber=Tiệm hớt tóc
nail_salon=Tiệm nail
flowers_and_gifts_store=Hoa và quà tặng
clothing_store=Cửa hàng quần áo
womens_clothing_store=Thời trang nữ
mens_clothing_store=Thời trang nam
childrens_clothing_store=Quần áo trẻ em
shoe_store=Cửa hàng giày
jewelry_store=Tiệm vàng, trang sức
mobile_phone_store=Cửa hàng điện thoại
electronics_store=Điện máy
computer_store=Cửa hàng máy tính
grocery_store=Tạp hóa, thực phẩm
convenience_store=Cửa hàng tiện lợi
shopping_mall=Trung tâm thương mại
furniture_store=Nội thất
beauty_supply_store=Mỹ phẩm
bookstore=Nhà sách
pharmacy=Nhà thuốc
hospital=Bệnh viện, phòng khám
dental_clinic=Nha khoa
cosmetic_dentistry=Nha khoa
health_care=Cơ sở y tế
hotel=Khách sạn
lodging=Lưu trú
lodge=Nhà nghỉ
resort=Khu nghỉ dưỡng
hostel=Nhà trọ
holiday_rental_home=Homestay
elementary_school=Trường tiểu học
middle_school=Trường THCS
high_school=Trường THPT
preschool=Trường mầm non
day_care_preschool=Trường mầm non
school=Trường học
education=Giáo dục
college_university=Cao đẳng, đại học
language_school=Trung tâm ngoại ngữ
driving_school=Dạy lái xe
buddhist_place_of_worship=Chùa
christian_place_of_worship=Nhà thờ
roman_catholic_place_of_worship=Nhà thờ Công giáo
religious_organization=Cơ sở tôn giáo
government_office=Cơ quan nhà nước
town_hall=Ủy ban nhân dân
police_station=Công an
post_office=Bưu điện
bank_or_credit_union=Ngân hàng
bank=Ngân hàng
atm=ATM
gas_station=Trạm xăng
automotive_repair=Sửa ô tô
motorcycle_repair=Sửa xe máy
motorcycle_dealer=Cửa hàng xe máy
auto_dealer=Mua bán ô tô, xe máy
historic_site=Di tích
park=Công viên
karaoke_venue=Karaoke
gym=Phòng tập
real_estate_service=Bất động sản
real_estate_agent=Bất động sản
travel_service=Dịch vụ du lịch
tour_operator=Công ty du lịch
printing_service=In ấn
veterinarian=Thú y
building_supply_store=Vật liệu xây dựng
bridge=Cầu
river=Sông rạch'''.splitlines())
_o=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../src/osm.json'),encoding='utf8'));OSM=_o['kinds']
LABEL={'food':'Ăn uống','cafe':'Cà phê','shop':'Mua sắm','stay':'Lưu trú','health':'Y tế','edu':'Giáo dục','gov':'Hành chính','worship':'Tôn giáo','sight':'Tham quan','fun':'Giải trí','transport':'Giao thông','nature':'Thiên nhiên','bank':'Ngân hàng','beauty':'Làm đẹp','service':'Dịch vụ'}
fold=lambda s:re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s.lower().replace('đ','d')).encode('ascii','ignore').decode()).strip()
BAD=set(_o['skip'])
P=[];seen=collections.defaultdict(list)
def add(id,name,x,y,cat,sub,addr,ph,web,rank):
  w=ward(Point(x,y))
  if not w:return
  k=fold(name)
  if len(k)<2:return
  for q in seen[k]:
    if abs(q[0]-x)<.0015 and abs(q[1]-y)<.0015:return
  seen[k].append((x,y));P.append([id,nfc(name),round(x,6),round(y,6),cat,sub,addr or '',ph or '',web or '',w,rank])
for e in json.load(open(D+'/poi.json',encoding='utf8'))['elements']:
  t=e['tags'];k=next((t[a] for a in('tourism','historic','leisure','office','shop','man_made','amenity') if a in t and t[a] in OSM),None);id=e['type'][0]+str(e['id'])
  if not k or id in BAD:continue
  c=e.get('center',e);cat,sub=OSM[k]
  if k=='place_of_worship':
    f=fold(t['name']);sub='Chùa' if 'chua' in f else 'Đình' if 'dinh' in f else 'Nhà thờ' if 'nha tho' in f or 'tin lanh' in f else 'Thánh thất Cao Đài' if 'thanh that' in f else sub
  addr=nfc(' '.join(filter(None,[t.get('addr:housenumber'),t.get('addr:street')])))
  big=k in('hospital','museum','attraction','marketplace','university','townhall','bus_station','park','memorial','mall','supermarket','courthouse','conference_centre') or cat=='worship'
  add(id,t['name'],c['lon'],c['lat'],cat,sub,addr,t.get('phone') or t.get('contact:phone'),t.get('website'),1 if big else 2)
pl=load('place');pl.sort(key=lambda f:-(f['properties'].get('confidence') or 0))
for f in pl:
  p=f['properties'];cf=p.get('confidence') or 0;n=(p.get('names') or {}).get('primary')
  if not n or cf<.3 or len(n)>90:continue
  t=p.get('taxonomy') or {};k=t.get('primary') or '';h=t.get('hierarchy') or [];top=h[0] if h else ''
  cat=GROUP.get(top,'service')
  if re.search('coffee|cafe$|tea_|bubble',k):cat='cafe'
  elif re.search('worship|religious|temple',' '.join(h)):cat='worship'
  elif re.search('bank|atm$|credit_union',k):cat='bank'
  elif re.search('salon|barber|^spa$|health_spa|beauty_s|skin_care|makeup|tattoo',k):cat='beauty'
  elif re.search('gas_station|auto|motorcycle|taxi',k):cat='transport'
  elif k=='park':cat='nature'
  elif k=='bridge':cat='transport'
  if top in('cultural_and_historic','geographic_entities') and k!='bridge' and re.search(r',|^(ấp|xã|phường) ',n,re.I):continue  # tên địa danh hành chính, không phải địa điểm
  a=((p.get('addresses') or [{}])[0] or {});x,y=f['geometry']['coordinates'][:2]
  rank=2 if k in('hospital','shopping_mall','college_university','buddhist_place_of_worship') and cf>.6 else 3 if cf>.85 else 4 if cf>.6 else 5
  add(f['id'],n,x,y,cat,VI.get(k,LABEL[cat]),nfc(a.get('freeform') or ''),(p.get('phones') or [None])[0],(p.get('websites') or p.get('socials') or [None])[0],rank)
P.sort(key=lambda p:p[10]);dump('places.json',P);print('places',len(P),collections.Counter(p[4] for p in P),collections.Counter(p[9] for p in P))

# --- Ô bản đồ
shutil.rmtree(OUT+'/tiles',ignore_errors=True)
def txy(x,y,z):
  n=2**z;return (x+180)/360*n,(1-math.asinh(math.tan(math.radians(y)))/math.pi)/2*n
def tiles(name,layers,zs,bb):
  n=0;tot=0
  trees={k:STRtree([g for g,_,_ in v]) for k,v in layers.items()}
  for z in zs:
    x0,y0=map(int,txy(bb[0],bb[3],z));x1,y1=map(int,txy(bb[2],bb[1],z));N=2**z
    lat=lambda t:math.degrees(math.atan(math.sinh(math.pi*(1-2*t/N))))
    for x in range(x0,x1+1):
      for y in range(y0,y1+1):
        w,e,no,so=x/N*360-180,(x+1)/N*360-180,lat(y),lat(y+1);bx=(e-w)*.02;by=(no-so)*.02
        clip=box(w-bx,so-by,e+bx,no+by);out=[];tol=(e-w)/4096
        for k,v in layers.items():
          fs=[]
          for i in sorted(trees[k].query(clip)):
            g,p,mz=v[i]
            if z<mz:continue
            if not clip.contains(g):
              try:g=g.intersection(clip)
              except Exception:g=g.buffer(0).intersection(clip)
            if g.is_empty:continue
            if k!='building':g=g.simplify(tol)
            fs.append({'geometry':g,'properties':p})
          if fs:out.append({'name':k,'features':fs})
        b=mvt.encode(out,default_options={'quantize_bounds':(w,so,e,no),'extents':4096}) if out else b''
        os.makedirs(f'{OUT}/tiles/{name}/{z}/{x}',exist_ok=True);open(f'{OUT}/tiles/{name}/{z}/{x}/{y}.pbf','wb').write(b);n+=1;tot+=len(b)
  print(name,n,'tiles',tot//1024,'KB')
BB=(106.24,10.28,106.46,10.44);BBOX=box(*BB)
water=[];wl=[]
for f in load('water'):
  g=shape(f['geometry']);p=f['properties'];n=nfc((p.get('names')or{}).get('primary')or'')
  if 'Polygon' in g.geom_type:water.append((g.buffer(0).intersection(BBOX),{'name':n},10))
  else:wl.append((g,{'name':n,'class':p.get('class') or ''},10 if p.get('class')=='river' else 12))
land=[]
LU={'park':'park','recreation':'park','golf':'park','agriculture':'farm','horticulture':'farm','cemetery':'cemetery','education':'civic','medical':'civic','developed':'built','residential':'built','religious':'civic','military':'built'}
c=collections.Counter()
for f in load('land_use'):
  p=f['properties'];g=shape(f['geometry']);k=LU.get(p.get('subtype'));c[p.get('subtype')]+=1
  if k and 'Polygon' in g.geom_type:land.append((g.buffer(0),{'class':k},11))
print('land_use',c)
c=collections.Counter()
for f in load('land_cover'):
  p=f['properties'];g=shape(f['geometry']);c[p.get('subtype')]+=1
  if 'Polygon' in g.geom_type and p.get('subtype') in('forest','crop','grass','shrub','wetland','mangrove') and (p.get('cartography')or{}).get('max_zoom',15)>=13:
    land.insert(0,(g.buffer(0).intersection(BBOX),{'class':'tree' if p['subtype'] in('forest','mangrove') else 'farm'},10))
print('land_cover',c)
ORD=['motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','pedestrian','track','path','footway','steps','cycleway','unknown']
SEG=[f for f in load('segment') if f['properties'].get('subtype')=='road'];roads=[]
for f in SEG:
  p=f['properties'];k=p.get('class') or 'unknown'
  mz={'motorway':10,'trunk':10,'primary':10,'secondary':11,'tertiary':12}.get(k,13 if k in('unclassified','residential') else 14)
  roads.append((shape(f['geometry']),{'class':k,'rank':ORD.index(k) if k in ORD else 15,'name':nfc((p.get('names')or{}).get('primary')or'')},mz))
roads.sort(key=lambda r:-r[1]['rank'])
tiles('base',{'land':land,'water':water,'waterline':wl,'road':roads},range(10,15),BB)

# --- Nhà: dữ liệu mở gần như không có chiều cao, nên ước lượng từ mật độ xây dựng và diện tích
B=[];grid=collections.Counter();C=60
for f in load('building'):
  g=shape(f['geometry'])
  if not g.is_valid:g=g.buffer(0)
  if g.is_empty or not ward(g.representative_point()):continue
  mg=m(g);c=mg.centroid;B.append((g,mg.area,c.x,c.y,f['properties'],f['id']));grid[int(c.x//C),int(c.y//C)]+=mg.area
bl=[];real=0
for g,a,x,y,p,id in B:
  i,j=int(x//C),int(y//C);cov=sum(grid[i+u,j+v] for u in(-1,0,1) for v in(-1,0,1))/(9*C*C);r=int(id[:6],16)/0xffffff
  h=p.get('height') or (p.get('num_floors') or 0)*3.4
  if h:real+=1
  elif a<18:h=2.8
  elif a>700:h=7+r*3
  else:h=3.4*(1+(cov>.22 and r>.35)+(cov>.36)+(cov>.45 and r>.55)+(cov>.45 and r>.93)*2)+r*.9
  bl.append((g,{'h':round(h,1)},15 if a<18 else 14 if a<70 else 13))
print('buildings',len(bl),'real height',real)
b=ALL.bounds;tiles('building',{'building':bl},range(13,16),b)
dump('meta.json',{'bounds':[round(v,5) for v in b],'buildings':len(bl),'places':len(P),'base':BB})

# --- Đồ thị tìm đường
nodes={};N=[];E=[];names={'':0};NL=['']
def nid(c,xy):
  if c not in nodes:nodes[c]=len(N);N.append((round(xy[0],6),round(xy[1],6)))
  return nodes[c]
CL=ORD;raw=[]
for f in SEG:
  p=f['properties'];k=p.get('class') or 'unknown'
  if any('is_under_construction' in r['values'] for r in p.get('road_flags') or []):continue
  g=LineString([q[:2] for q in f['geometry']['coordinates']]);car=k not in('pedestrian','path','footway','steps','cycleway','track');moto=car or k in('path','track');foot=k!='motorway';fw=bw=True
  if k=='motorway':moto=False
  for r in p.get('access_restrictions') or []:
    w=r.get('when') or {};md=w.get('mode');no=r['access_type']=='denied'
    if w.get('vehicle') or w.get('during') or w.get('using'):continue
    if w.get('heading') and no and not md:
      if w['heading']=='backward':bw=False
      else:fw=False
    elif md and not w.get('heading'):
      if 'car' in md or 'motor_vehicle' in md:car=not no
      if 'motorcycle' in md or 'motor_vehicle' in md:moto=not no
      if 'foot' in md:foot=not no
    elif not md and not w.get('heading') and no and not w.get('recognized'):car=moto=foot=False
  if not(car or moto or foot):continue
  n=nfc((p.get('names')or{}).get('primary')or'')
  if n not in names:names[n]=len(NL);NL.append(n)
  fl=car|moto<<1|foot<<2|fw<<3|bw<<4|(any('is_roundabout' in r['values'] for r in p.get('road_flags') or []))<<5
  cs=sorted(p['connectors'],key=lambda c:c['at'])
  for a,b in zip(cs,cs[1:]):
    if b['at']-a['at']<1e-9:continue
    s=substring(g,a['at'],b['at'],normalized=True)
    if s.geom_type!='LineString':continue
    q=list(s.coords);u=nid(a['connector_id'],q[0]);v=nid(b['connector_id'],q[-1]);raw.append((u,v,m(s).length,CL.index(k) if k in CL else 15,fl,names[n],q[1:-1]))
par=list(range(len(N)))
def fd(a):
  while par[a]!=a:par[a]=par[par[a]];a=par[a]
  return a
for r in raw:par[fd(r[0])]=fd(r[1])
cc=collections.Counter(fd(r[0]) for r in raw);main=cc.most_common(1)[0][0];print('components',cc.most_common(4),'of',len(raw))
raw=[r for r in raw if fd(r[0])==main];used=sorted({i for r in raw for i in r[:2]});re_={o:i for i,o in enumerate(used)}
I=lambda v,o:round((v-o)*1e6)
dump('graph.json',{'names':NL,'classes':CL,'nodes':[v for i in used for v in(I(N[i][0],106),I(N[i][1],10))],
 'edges':[[re_[u],re_[v],round(l,1),k,fl,n]+[t for q in pts for t in(I(q[0],106),I(q[1],10))] for u,v,l,k,fl,n,pts in raw]})
print('graph',len(used),len(raw))

# --- Hai cầu dây văng Rạch Miễu (mô hình minh họa: mặt cầu, trụ tháp, dây văng)
WU=m(unary_union([w[0] for w in water if not w[0].is_empty]));parts=[]
def bridge(nm,pick):
  L=[m(shape(f['geometry'])) for f in SEG if ((f['properties'].get('names')or{}).get('primary') or '')==nm and pick(f)]
  L.sort(key=lambda g:-g.length);a=L[0]
  if len(L)>1:
    b=L[1];T=a.length;ax=LineString([((a.interpolate(t/40,normalized=True).x+b.interpolate(b.project(a.interpolate(t/40,normalized=True))).x)/2,(a.interpolate(t/40,normalized=True).y+b.interpolate(b.project(a.interpolate(t/40,normalized=True))).y)/2) for t in range(41)])
  else:ax=a
  over=ax.intersection(WU);over=max(getattr(over,'geoms',[over]),key=lambda g:g.length);mid=ax.project(over.interpolate(.5,normalized=True))
  T=ax.length;half=135;print(nm,'len',round(T),'water',round(over.length),'mid',round(mid))
  side=min(mid,T-mid)
  def deck(s):
    d=abs(s-mid);return 38.5 if d<half else max(1.2,38.5*(1-(d-half)/max(200,(mid if s<mid else T-mid)-half)))
  def rect(s,l,w,off=0):
    c=ax.interpolate(s);a_=ax.interpolate(max(0,s-2));b_=ax.interpolate(min(T,s+2));an=math.atan2(b_.y-a_.y,b_.x-a_.x)
    return ll(affinity.translate(affinity.rotate(box(-l/2,-w/2,l/2,w/2),an,origin=(0,0),use_radians=True),c.x-math.sin(an)*off,c.y+math.cos(an)*off))
  def put(g,b,t,k):parts.append({'type':'Feature','properties':{'b':round(b,1),'t':round(t,1),'k':k},'geometry':rnd(g,7)})
  s=6
  while s<T-6:
    h=deck(s);put(rect(s,12.4,15),h-1.8,h,'deck')
    if int(s//12)%4==0 and h>5 and abs(s-mid)>half+8:put(rect(s,2.5,11),0,h-1.8,'pier')
    s+=12
  for sg in(-1,1):
    t=mid+sg*half
    for o in(-9,9):
      put(rect(t,5,3.4,o),0,108,'tower')
      for i in range(1,10):
        reach=i*13.5;top=66+i*4.2
        for d in(-1,1):
          n=int(reach//3)
          for q in range(n):
            fr=(q+.5)/n;x=t+d*reach*fr;hb=top+(deck(t+d*reach)-top)*fr;st=(top-38)/n;put(rect(x,3.1,.5,o),hb-st/2,hb+st/2+.4,'cable')
    for hh in(34,72,102):put(rect(t,4,18),hh,hh+4,'tower')
bridge('Cầu Rạch Miễu',lambda f:shape(f['geometry']).centroid.y>10.338)
bridge('Cầu Rạch Miễu 2',lambda f:True)
dump('bridges.json',{'type':'FeatureCollection','features':parts})
