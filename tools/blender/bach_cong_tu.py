# Nhà Bạch Công Tử. Ảnh đối chiếu: mục Ảnh Google Maps (2/2025, 7/2019), mặt bằng theo ảnh vệ tinh (mái 17 x 13 m, mặt trước quay ra Đinh Bộ Lĩnh).
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from thu_vien import *
T, Z0, H = 'vang', 1.0, 6.1          # cao độ nền, đỉnh tường
X, Y = 5.2, 7.3                       # nửa thân nhà
box('da', 0, 0, 0, 2*X+1.4, 2*Y+1.4, .18); box('chan', 0, 0, 0, 2*X+.3, 2*Y+.3, Z0)
# ô cửa: bốn mặt tường có khoét lỗ thật
def tuong(mp, nua, cs, giua=0):
    lo = [o(c, Z0+.75, 1.5, 2.35) for c in cs]; tam(T, mp, o(0, Z0, 2*nua, H-Z0), lo, .35)
    for c in cs:
        vien('trang', mp, o(c, Z0+.75, 1.5, 2.35), .14, .1, .07)
        for s in (-1, 1): chop(mp, 'chop', c+s*.38, Z0+.78, .72, 2.28, -.05, 16)
        hop(mp, 'trang', c, Z0+.6, 1.95, .14, .2, .14)
def cot_vuong(x, y):  # trụ áp tường có rãnh, đầu trụ nhiều cấp
    box(T, x, y, Z0, .62, .62, H-Z0-.3); box('trang', x, y, Z0, .76, .76, .35)
    for s in (-.16, 0, .16):
        box('trang', x, y+s, Z0+.5, .7, .07, 3.9); box('trang', x+s, y, Z0+.5, .07, .7, 3.9)
    phao('trang', x, y, H-1.15, .62, .62, [(.06, .12), (.02, .2), (.1, .12), (.16, .1)])
tuong(truoc(X), Y, [-4.9, 4.9]); tuong(truoc(-X, -1), Y, [-4.9, -1.7, 1.7, 4.9])
for s in (-1, 1): tuong(ben(s*Y, s), X, [-3.1, 0, 3.1])
box('toi', 0, 0, Z0, 2*X-1, 2*Y-1, H-Z0-.2)
for x in (-X, -1.6, 1.6, X):
    for y in (-Y, Y): cot_vuong(x, y)
for y in (-2.75, 2.75): cot_vuong(-X, y); cot_vuong(X, y)
phao('trang', 0, 0, H-.55, 2*X, 2*Y, [(.1, .12), (.05, .18), (.2, .1), (.32, .1), (.42, .12)])
n = 52
for i in range(n):  # hàng răng dưới phào
    y = -Y + (i+.5)*2*Y/n
    for s in (-1, 1): box('trang', s*(X+.2), y, H-.5, .16, .13, .16)
for i in range(36):
    x = -X + (i+.5)*2*X/36
    for s in (-1, 1): box('trang', x, s*(Y+.2), H-.5, .13, .16, .16)
# mái hắt ngói nhỏ trên cửa sổ, hai đầu có bờ trắng cuộn
def hat(mp, c, w):
    z, d = Z0+3.35, 1.15
    a, b, e, f = mp(c-w/2, z, d), mp(c+w/2, z, d), mp(c+w/2-.25, z+1.0, .05), mp(c-w/2+.25, z+1.0, .05); doc('ngoinho', a, b, e, f, .24, .045); hop(mp, 'go', c, z-.1, w, .09, .08, d)
    for p, q, g in ((a, f, -1), (b, e, 1)): ong('trang', p, q, .11, 6); add('ngoinho', [p, q, mp(c+g*(w/2-.25), z, .05)], [(0, 1, 2)])
    for s in (-.42, 0, .42): ong('go', mp(c+s*w, z-.02, d-.1), mp(c+s*w, z-.5, .05), .04)
for c in (-4.9, 4.9): hat(truoc(X), c, 4.1)
for s in (-1, 1):
    hat(ben(s*Y, s), -3.2, 3.4); hat(ben(s*Y, s), 0, 3.0); hat(ben(s*Y, s), 3.2, 3.4)
for c in (-4.9, -1.7, 1.7, 4.9): hat(truoc(-X, -1), c, 2.9)
# mái chính: ngói nâu sẫm, rui gỗ dưới diềm, nóc hoa văn trắng
mai('ngoi', 0, 0, H+.12, 13.2, 17.2, 3.5, 0, 4.5, bo='ngoi', diem='go', day=.14, song=.34)
for y in range(-20, 21):
    for s in (-1, 1): box('go', s*5.95, y*.42, H-.06, 1.2, .07, .1)
zn = H+3.62
box('trangcu', 0, 0, zn, .2, 9.3, .22)
for i in range(38): y = -4.5+i*9/37; tien('trangcu', 0, y, [(.03, zn+.2), (.11, zn+.32), (.05, zn+.45), (.09, zn+.55), (0, zn+.72)], 6)
for s in (-1, 1):  # đầu nóc cong và các bờ chảy trắng có cuộn
    for i, r in enumerate((.34, .28, .2)): tien('trangcu', 0, s*(4.6+i*.16), [(r, zn), (r*.8, zn+.35+i*.25), (0, zn+.8+i*.45)], 7)
    ong('trangcu', (0, s*4.9, zn+.5), (0, s*5.15, zn+1.8), .05)
    for e in (-1, 1):
        p, q = Vector((0, s*4.5, zn+.02)), Vector((e*6.45, s*8.45, H+.2)); ong('trangcu', p, q, .15, 6)
        for k in (.0, .08, .16, .9, .97): c = p.lerp(q, k); tien('trangcu', c.x, c.y, [(.2, c.z), (.16, c.z+.25), (.05, c.z+.42), (0, c.z+.62)], 6)
# ---- tiền sảnh nhô ra: vòm lớn giữa bốn cột cặp, sân thượng có trán tường cuộn hoa
px = X+2.1; box('da', X+1.2, 0, 0, 2.6, 6.6, Z0); mp = truoc(px)
V = vom(0, Z0, 2.3, 3.75); tam(T, mp, o(0, Z0, 5.5, 5.5), [V, vom(-2.0, Z0+1.0, .55, 2.3), vom(2.0, Z0+1.0, .55, 2.3)], .4); vien('trang', mp, V, .22, .12, .08, True)
for s in (-1, 1):
    vien('trang', mp, vom(s*2.0, Z0+1.0, .55, 2.3), .1, .08, .06)
    tam(T, ben(s*2.75, s), o(-(X+1.05)*s*s, Z0, 2.1, 5.5), [vom(-(X+1.05), Z0, 1.3, 3.5)], .35)
    for y in (1.5, 2.5): box('trang', px+.3, s*y, 0, .62, .62, Z0+.75); cot(T, px+.3, s*y, Z0+.75, 3.9, .21); tien('trang', px+.3, s*y, [(.2, Z0+3.9), (.24, Z0+3.95), (.2, Z0+4)], 12)
tam('go', truoc(X+.04), o(0, Z0, 2.2, 3.1), (), .05)
for s in (-1, 1): hop(truoc(X+.1), 'khung', s*.5, Z0+1.2, .7, 1.6, .05, .02)
phao('trang', X+1.15, 0, Z0+4.65, 2.6, 5.9, [(.05, .15), (-.02, .3), (.1, .12), (.22, .12), (.3, .12)])
box(T, X+1.3, 0, Z0+5.45, 2.3, 5.7, .7); phao('trang', X+1.3, 0, Z0+6.15, 2.3, 5.7, [(.06, .1), (.14, .1)])
for i in range(15): box('trang', px+.5, -2.6+i*.37, Z0+5.25, .12, .16, .14)
for k in range(-2, 3): tien('trang', px+.42, k*1.0, [(0, Z0+5.62), (.14, Z0+5.72), (.14, Z0+5.9), (0, Z0+6.02)], 8)
ds = [(-1.9, Z0+6.3), (1.9, Z0+6.3), (1.75, Z0+6.75), (1.25, Z0+6.95), (1.05, Z0+7.4), (.55, Z0+7.65), (0, Z0+8.0), (-.55, Z0+7.65), (-1.05, Z0+7.4), (-1.25, Z0+6.95), (-1.75, Z0+6.75)]
tam(T, truoc(px+.25), ds, [tron(0, Z0+7.0, .3, 14)], .35); vien('trang', truoc(px+.25), ds, .12, .2, .08); vien('trang', truoc(px+.25), tron(0, Z0+7.0, .3, 14), .1, .15, .1)
for s in (-1, 1):
    for i in range(5): tien('trang', px+.3, s*(.55+i*.33), [(0, Z0+6.5), (.17-.015*i, Z0+6.65), (.12, Z0+6.85), (0, Z0+6.95)], 7)
    tien('trang', px+.1, s*2.5, [(.28, Z0+6.35), (.12, Z0+6.5), (.34, Z0+6.85), (.26, Z0+7.05), (.1, Z0+7.15), (.16, Z0+7.3), (0, Z0+7.6)], 10)
    # hiên hai bên tiền sảnh
    lan_can('trang', (X+.1, s*2.9), (X+.1, s*3.4), Z0, .85)
for i in range(6): box('gachdo', px+.9+i*.34, 0, 0, .36, 5.6+i*.35, Z0-.05-i*.155)
# ---- sân: gạch, hồ sen tròn viền xanh, bồn hoa, chậu kiểng
add('da', [(X-1, -11, .05), (24, -11, .05), (24, 11, .05), (X-1, 11, .05)], [(0, 1, 2, 3)])
hx = 17.2; tien('xanhho', hx, 0, [(3.9, 0), (3.9, .62), (3.55, .62), (3.5, .3)], 28); tien('nuoc', hx, 0, [(3.55, .34), (0, .34)], 28)
R = random.Random(5)
for i in range(70):
    a, r = i*2.4, .3+math.sqrt(i/70)*3.1; x, y = hx+cos(a)*r, r*sin(a); q = .24+R.random()*.16; z = .4+R.random()*.3; tien('sen', x, y, [(q, z), (0, z-.06)], 8)
    if i % 11 == 0: tien('hong', x+.2, y, [(.03, .5), (.13, .85), (.06, 1.02), (0, .95)], 6)
for s in (-1, 1):
    for y in range(8): x = px+.4; [la('la', x+R.random()*.7, s*(3.5+(y+R.random())*.52), .2+R.random()*.75, .2, .17, 6, y*9+j) for j in range(7)]; [la('cuc', x+R.random()*.6, s*(3.5+(y+R.random())*.52), .95+R.random()*.25, .1, .07, 6, j) for j in range(2)]
    chau(px+1.6, s*3.3, 0, .85, 'hong'); chau(px+4.5, s*4.6, 0, 1.0); chau(px+7.5, s*6.5, 0, .8, 'hong')
    for e in (-1, 1): chau(hx+e*3.2, s*4.4, 0, .8)
xuat('nhaBachCongTu', {'vang': '#ecd9a8', 'trang': '#f5ecd6', 'trangcu': '#cfcbc2', 'chan': '#cbbd9d', 'chop': '#dcdad2', 'ngoi': '#6b4638', 'ngoinho': '#b0613f', 'go': '#4a382d', 'gachdo': '#b25a44', 'xanhho': '#8fb7cf', 'nuoc': '#3c5146', 'sen': '#6f9a4c', 'hong': '#d9608f', 'cuc': '#e3a72c', 'da': '#cfc5b0', 'khung': '#9a7a52'},
     kieu={'vang': 'tuong', 'ngoi': 'ngoi', 'ngoinho': 'ngoi', 'trangcu': 'o', 'hong': 'la', 'cuc': 'la'}, nhin=[((19, -17, 3.5), (1, 0, 4)), ((27, 1, 3), (0, 0, 4)), ((24, 22, 17), (2, 0, 3))])
