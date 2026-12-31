"""Cắt chiều cao nhà đo từ vệ tinh (Google Open Buildings 2.5D Temporal, CC BY 4.0, năm 2023) cho vùng Mỹ Tho.
python tools/build_heights.py <thư mục tạm>  →  heights.npz (dm, lưới UTM 48N, 2 m)"""
import json,sys,urllib.request
import numpy as np,rasterio
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds
S=sys.argv[1];B='https://storage.googleapis.com/open-buildings-temporal-data/'
api='https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o?prefix=v1/manifests/&maxResults=1000&fields=items(name),nextPageToken'
names=[];t=''
while 1:
  d=json.load(urllib.request.urlopen(api+t));names+=[i['name'] for i in d['items']]
  if not d.get('nextPageToken'):break
  t='&pageToken='+d['nextPageToken']
x0,y0,x1,y1=transform_bounds('EPSG:4326','EPSG:32648',106.27,10.30,106.43,10.42);w,h=round((x1-x0)/2),round((y1-y0)/2)
out=np.zeros((2,h,w),'f4');n=0
for m in [k for k in names if '32648_2023' in k]:
  man=json.load(urllib.request.urlopen(B+m));pre=man['uriPrefix'].replace('gs://open-buildings-temporal-data/','/vsicurl/'+B)
  for ts in man['tilesets']:
    for s in ts['sources']:
      a=s['affineTransform'];X,Y=a['translateX'],a['translateY'];u=pre+s['uris'][0]
      if X>x1 or X+12500<x0 or Y<y0 or Y-12500>y1:continue
      with rasterio.open(u) as r:
        b=r.bounds
        if b.left>x1 or b.right<x0 or b.bottom>y1 or b.top<y0:continue
        if not n:print(u,r.descriptions,r.res,r.dtypes)
        L,R,Bm,T=max(b.left,x0),min(b.right,x1),max(b.bottom,y0),min(b.top,y1)
        c0,c1,r0,r1=round((L-x0)/2),round((R-x0)/2),round((y1-T)/2),round((y1-Bm)/2)
        if c1<=c0 or r1<=r0:continue
        v=np.nan_to_num(r.read([2,3],window=from_bounds(L,Bm,R,T,r.transform),out_shape=(2,r1-r0,c1-c0),boundless=False))
        out[:,r0:r1,c0:c1]=np.maximum(out[:,r0:r1,c0:c1],v);n+=1
print('mảnh',n,'cao nhất',out[0].max(),'phủ',(out[1]>.3).mean())
np.savez_compressed(S+'/heights.npz',h=out,b=[x0,y0,x1,y1])
