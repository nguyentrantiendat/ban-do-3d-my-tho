"""Ảnh nền vệ tinh Sentinel-2 (Copernicus, miễn phí): trung vị nhiều ngày ít mây, đúng tọa độ web mercator.
python tools/build_satellite.py <thư mục tạm>  -> <thư mục tạm>/s2.npz"""
import sys,json,urllib.request,math,numpy as np,rasterio
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_bounds
from rasterio.enums import Resampling
T=sys.argv[1];BB=(106.24,10.28,106.46,10.44);R=6378137
X=lambda l:math.radians(l)*R;Y=lambda l:R*math.log(math.tan(math.pi/4+math.radians(l)/2))
b=(X(BB[0]),Y(BB[1]),X(BB[2]),Y(BB[3]));w=2816;h=round(w*(b[3]-b[1])/(b[2]-b[0]));tr=from_bounds(*b,w,h)
q={"collections":["sentinel-2-l2a"],"bbox":list(BB),"datetime":"2025-10-01T00:00:00Z/2026-12-30T00:00:00Z","query":{"eo:cloud_cover":{"lt":22}},"limit":60,"sortby":[{"field":"properties.eo:cloud_cover","direction":"asc"}]}
fs=json.load(urllib.request.urlopen(urllib.request.Request("https://earth-search.aws.element84.com/v1/search",json.dumps(q).encode(),{"content-type":"application/json"}),timeout=60))["features"]
fs=[f for f in fs if f["bbox"][0]<106.2][:7]
env=rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY=4,GDAL_HTTP_RETRY_DELAY=1)
st=[]
with env:
  for f in fs:
    a=f["assets"];o=[]
    for k in("blue","green","red","nir","scl"):
      with rasterio.open(a[k]["href"]) as s,WarpedVRT(s,crs="EPSG:3857",transform=tr,width=w,height=h,resampling=Resampling.nearest if k=="scl" else Resampling.cubic) as v:o.append(v.read(1).astype('f4'))
    bad=np.isin(o[4],[0,1,3,8,9,10]);x=np.stack(o[:4]);x[:,bad|(x[0]==0)]=np.nan;off=1000 if not f["properties"].get("earthsearch:boa_offset_applied") else 0
    st.append(x-off);print(f["id"],'mây',round(bad.mean()*100,1),'offset',off,flush=True)
m=np.nanmedian(np.stack(st),0);np.savez_compressed(T+'/s2.npz',m=np.nan_to_num(m).astype('i2'));print(m.shape,np.isnan(m).mean(),[np.nanpercentile(c,[2,50,98]).round() for c in m])
