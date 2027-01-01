# THPT Nguyễn Đình Chiểu (Collège de Mytho). Đối chiếu Street View 9/2025: bốn tầng hành lang vòm, mái ngói đỏ. Mặt bằng chữ U theo ảnh vệ tinh.
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from thu_vien import *
T, C, B = 'vang', 3.75, 3.85   # cao tầng, rộng khoang
def hanh_lang(mp, c0, n, tang=4, mo=None, song=True):
    """một mặt nhà: n khoang vòm, hành lang sâu, tường trong có cửa sổ vòm lá sách gỗ sẫm"""
    L = n*B
    for t in range(tang):
        z = .45+t*C; lo = [vom(c0-L/2+(i+.5)*B, z+(.02 if t == 0 else .95), 2.75, 2.95 if t == 0 else 2.0, False, 6) for i in range(n)]
        tam(T, mp, o(c0, z, L, C), lo, .32)
        for i, q in enumerate(lo):
            c = c0-L/2+(i+.5)*B; vien('trang', mp, q[1:-1], .2, .07, .06, True)
            for s in (-1, 1): hop(mp, 'trang', c+s*1.62, z+(1.35 if t == 0 else 1.5), .46, .16, .12, .1)
            hop(mp, T, c-B/2, z, .5, C, .16, .1)
            tam('cuago', lambda a, b, d: mp(a, b, d-2.25), vom(c, z+(.05 if t == 0 and i % 2 else .8), 1.7, 2.5 if t == 0 and i % 2 else 1.9, False, 5), (), .05)
        hop(mp, 'trang', c0, z+C-.2, L+.2, .2, .2, .16); hop(mp, 'trang', c0, z+.82, L, .1, .1, .08) if t else None
        tam('trongtuong', lambda a, b, d: mp(a, b, d-2.3), o(c0, z, L, C), (), .05); hop(mp, 'san', c0, z-.12, L, .12, 2.3, -.05)
def tuong_so(mp, c0, n, tang=4):
    L = n*B; tam(T, mp, o(c0, .45, L, tang*C), (), .3)
    for t in range(tang):
        z = .45+t*C; hop(mp, 'trang', c0, z+C-.2, L+.2, .2, .2, .12)
        for i in range(n): c = c0-L/2+(i+.5)*B; hop(mp, 'trang', c, z+.95, 1.55, 2.0, .1, .05); hop(mp, 'cuago', c, z+1.05, 1.3, 1.8, .05, .08); hop(mp, 'trang', c, z+1.05, .07, 1.8, .05, .1)
def day(nx, ny, tang=4, ngoai='', d=None):
    """dãy nhà dài theo y, rộng nx mét; ngoai = các mặt dùng tường cửa sổ"""
    L = ny*B; h = .45+tang*C
    for s, k in ((1, 'f'), (-1, 'b')): (tuong_so if k in ngoai else hanh_lang)(truoc(s*nx/2, s), 0, ny, tang)
    for s in (-1, 1): tuong_so(ben(s*L/2, s), 0, int(nx//B), tang); [box(T, e*(nx/2-.3), s*(L/2-.15), .45, .7, .5, tang*C) for e in (-1, 1)]
    box('da', 0, 0, 0, nx+1, L+1, .45); phao('trang', 0, 0, h, nx, L, [(.15, .15), (.5, .15), (.75, .15)])
    mai('ngoi', 0, 0, h+.5, nx+2.2, L+2.2, 4.0, 0, L/2-nx/2+.5, song=.85, diem=None)
    n = max(2, round(L/22))
    for i in range(n): y = -L/2+(i+.5)*L/n; box('trang', 0, y, h+3.7, 3.2, 1.9, 1.05); [hop(truoc(s*1.62, s), 'cuago', s*y, h+4.0, 1.6, .5, .04, .03) for s in (-1, 1)]; mai('ngoi', 0, y, h+4.8, 4.0, 2.7, .8, .8, 0, song=.9, diem=None)
with khung(36.6, 6): day(12.5, 21)
# khối giữa nhô ra, trán tường tam giác có phù điêu
with khung(43.4, 6):
    hanh_lang(truoc(1.2), 0, 4); [tuong_so(ben(s*2*B, s), 0, 0) if False else tam(T, ben(s*2*B, s), o(0, .45, 2.4, 4*C), (), .3) for s in (-1, 1)]
    h = .45+4*C; phao('trang', 0, 0, h, 2.6, 4*B, [(.2, .18), (.6, .18), (.8, .16)]); q = [(-8.2, h+.5), (8.2, h+.5), (0, h+3.9)]; tam(T, truoc(1.6), q, (), .5); vien('trang', truoc(1.6), q, .3, .5, .25); doc('ngoi', (2.1, -8.6, h+.55), (-8, -8.6, h+.55), (-8, 0, h+4.15), (2.1, 0, h+4.15), .85); doc('ngoi', (2.1, 8.6, h+.55), (-8, 8.6, h+.55), (-8, 0, h+4.15), (2.1, 0, h+4.15), .85)
    tam('trang', truoc(1.72), tron(0, h+1.75, .95, 20), (), .12); tam('do', truoc(1.78), tron(0, h+1.75, .6, 16), (), .08)
    for s in (-1, 1): tam('trang', truoc(1.72), [(s*1.1, h+1.3), (s*3.4, h+1.0), (s*3.0, h+1.5), (s*1.3, h+2.1)], (), .1)
with khung(-12.5, -50, 0, pi/2): day(14.5, 32, ngoai='b' if False else 'f' if False else 'b')
with khung(-7.3, 62, 0, pi/2): day(14.5, 32, ngoai='f')
# sân trong, sân trước, cổng chữ nổi, hàng rào song trắng
add('san', [(-70, -42, .05), (30, -42, .05), (30, 54, .05), (-70, 54, .05)], [(0, 1, 2, 3)]); add('san', [(43, -40, .05), (77, -40, .05), (77, 52, .05), (43, 52, .05)], [(0, 1, 2, 3)])
g = 72; gy = -4
with khung(g, gy):
    for y in (-11.5, -5.6, 5.6): box('tru', 0, y, 0, 1.0, 1.1, 5.0)
    box('dagranit', 0, 10.2, 0, 1.2, 8.0, 5.0); box('trang', 0, 1, 5.0, 4.2, 27, .55, True); box('trang', 0, 1, 5.5, 3.6, 26.4, .18)
    for i, (t, y) in enumerate((('TRƯỜNG TRUNG HỌC PHỔ THÔNG NGUYỄN ĐÌNH CHIỂU', 1),)): chu('chudo', t, 1.7, y, 5.72, 1.0, 1, .12, 1.0)
    for a, b in ((-11, -6.2), (-5, 5)):
        for i in range(round((b-a)/.22)+1): y = a+(b-a)*i/round((b-a)/.22); ong('trang', (0, y, .1), (0, y, 1.9), .028, 4)
        for z in (.15, 1.0, 1.85): ong('trang', (0, a, z), (0, b, z), .04, 4)
    R = random.Random(3)
    for i in range(9): y = -11+i*3; ong('trang', (1.2, y, 5.6), (1.2, y, 8.0), .03, 4); add(('co', 'co2', 'co3')[i % 3], [(1.2, y, 8), (1.25, y+.5, 7.85), (1.2, y+1.0, 7.95), (1.2, y+1.0, 7.25), (1.15, y+.5, 7.15), (1.2, y, 7.3)], [(0, 1, 4, 5), (1, 2, 3, 4)])
for a, b in ((-40, -17), (15.5, 50)):
    n = round((b-a)/3.2)
    for i in range(n+1): y = a+(b-a)*i/n; box(T, g, y, 0, .4, .4, 1.9); tien('trang', g, y, [(.16, 1.9), (.22, 2.1), (0, 2.35)], 8)
    box('trang', g, (a+b)/2, 0, .3, b-a, .45); box('trang', g, (a+b)/2, 1.5, .1, b-a, .08, True)
    for i in range(round((b-a)/.24)): box('trang', g, a+.12+i*.24, .45, .07, .09, 1.3)
for i in range(13): y = -38+i*7.4; (abs(y-gy) > 15) and [la('la', g-3.2+(j % 3)*.5, y+(j//3)*.5, .5+(j % 4)*.28, .42, .34, 7, j) for j in range(9)]
xuat('thptNguyenDinhChieu', {'vang': '#e9d9ae', 'trang': '#f2ecdd', 'ngoi': '#a55d48', 'trongtuong': '#d9c89a', 'cuago': '#3c332c', 'san': '#bdb7a9', 'da': '#b0a999', 'do': '#b3362c', 'chudo': '#c02a24', 'tru': '#b9825f', 'dagranit': '#9b7f66', 'co': '#c9302a', 'co2': '#e2b730', 'co3': '#4f9a4a'},
     2048, {'vang': 'tuong', 'ngoi': 'ngoi', 'san': 'gach'}, nhin=[((100, 16, 3), (40, 0, 8)), ((120, 90, 70), (0, 0, 0))])
