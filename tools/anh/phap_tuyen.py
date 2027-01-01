# Tạo normal map (_n.webp) từ độ sáng của ảnh vân: phần tối coi là lõm. Dùng cho web và Unity. Chạy: python3 tools/anh/phap_tuyen.py
import os
import numpy as np
from PIL import Image, ImageFilter
for ten, manh, co in (('shophouse_atlas', 3.2, 1024), ('roofs_atlas', 4.0, 768), ('landmarks_atlas', 3.0, 768)):
    im = Image.open(f'public/textures/{ten}.webp').convert('L').resize((co, co), Image.LANCZOS)
    a = sum(k*np.asarray(im.filter(ImageFilter.GaussianBlur(r)), dtype=float)/255 for r, k in ((.7, .6), (2.2, .4)))
    gx = (np.roll(a, -1, 1)-np.roll(a, 1, 1))*manh; gy = (np.roll(a, -1, 0)-np.roll(a, 1, 0))*manh   # trục y ảnh hướng xuống
    n = np.stack([-gx, gy, np.ones_like(a)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    o = Image.fromarray(np.uint8(np.clip(n*.5+.5, 0, 1)*255+.5)); o.save(f'public/textures/{ten}_n.webp', quality=72, method=6)
    if os.path.isdir('unity/Assets/Anh') and ten != 'landmarks_atlas': o.save(f'unity/Assets/Anh/{ten}_n.png')
