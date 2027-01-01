# Bảo tàng Đồng Tháp cơ sở 1 (Bảo tàng Tiền Giang cũ). Đối chiếu mục Ảnh Google Maps 3/2026, 5/2026, 10/2026 và ảnh vệ tinh.
# Trục thế giới: x = đông, y = bắc. Gốc (654, 882).
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from thu_vien import *
K = lambda x, y: (x-654, y-882)
T, Z0, H = 'tr', 1.1, 6.0
def cua_so(mp, c, z=Z0+1.0, w=1.2, h=2.4, mat='chop'): vien('tr2', mp, o(c, z, w, h), .16, .1, .1); hop(mp, mat, c, z, w, h, .05, .04); [hop(mp, 'khung', c, z+h*k, w, .05, .05, .07) for k in (.33, .66)]; hop(mp, 'khung', c, z, .05, h, .05, .07); hop(mp, 'tr2', c, z+h+.3, w+.6, .16, .2, .18)
# (a) Dinh Đốc Phủ Sứ: trắng, hành lang vòm phía đông bắc, đầu hồi có trán tường phía đông nam
with khung(*K(643.7, 910.5), 0, -48.6*pi/180):
    box('da', 0, 0, 0, 20.6, 28.6, Z0); X, Y = 9.6, 13.6; box('toi', -1, -1, Z0, 2*X-5, 2*Y-6, H-Z0-.3)
    m = ben(Y); n = 5; B = 2*X/n; lo = [vom(-X+(i+.5)*B, Z0, 2.5, 4.0, False, 9) for i in range(n)]; tam(T, m, o(0, Z0, 2*X, H-Z0), lo, .45)
    for q in lo: vien('tr2', m, q, .22, .12, .1, True)
    for i in range(n+1): x = -X+i*B; hop(m, 'tr2', x, Z0, .62, H-Z0-.1, .2, .16); hop(m, 'tr2', x, 3.8, .8, .2, .3, .26)
    tam(T, ben(Y-2.8), o(0, Z0, 2*X, H-Z0), (), .3); [cua_so(ben(Y-2.8), -X+(i+.5)*B) for i in range(n)]
    m = truoc(X); tam(T, m, o(0, Z0, 2*Y, H-Z0), (), .4); [cua_so(m, -11+i*3.66) for i in range(7)]
    for i in range(8): hop(m, 'tr2', -12.9+i*3.68, Z0, .5, H-Z0-.1, .15, .12)
    for m, k, w in ((truoc(-X, -1), 7, Y), (ben(-Y, -1), 5, X)): tam(T, m, o(0, Z0, 2*w, H-Z0), (), .4); [cua_so(m, -w+(i+.5)*2*w/k) for i in range(k)]
    phao('tr2', 0, 0, H-.25, 2*X, 2*Y, [(.1, .15), (.3, .15), (.5, .15)])
    for i in range(40):
        for s in (-1, 1): box('tr2', s*(X+.3), -Y+(i+.5)*2*Y/40, H-.42, .25, .2, .2)
    mai('ngoi', 0, 0, H+.22, 2*X+2.4, 2*Y+2.4, 4.6, 5.2, 0 if False else 0.01, song=.45, diem='tr2')
    # trán tường trắng đầu hồi và hàng hoa sắt trên nóc
    zz = H+2.2; q = [(-3.6, zz), (3.6, zz), (0, zz+2.5)]; tam(T, truoc(X-1.3), q, [tron(0, zz+.85, .45, 14)], .3); vien('tr2', truoc(X-1.3), q, .22, .3, .2); tam('da', truoc(X-1.4), tron(0, zz+.85, .45, 14), (), .05)
    for s in (-1, 1): doc('ngoi', (X-.9, s*4.1, zz-.1), (2.5, s*4.1, zz-.1), (2.5, 0, zz+2.75), (X-.9, 0, zz+2.75), .45)
    for i in range(32): x = -5+i*13/31; ong('tr2', (x, 0, H+4.8), (x, 0, H+5.45), .02, 3)
    ong('tr2', (-5, 0, H+5.2), (8, 0, H+5.2), .025, 3)
    for i in range(6): box('da', -2, Y+.9+i*.34, 0, 5, .36, Z0-.05-i*.18)
    # khối sảnh phía tây bắc: cửa vòm kính cao hai tầng
    with khung(-16.5, 4):
        box(T, 0, 0, 0, 13, 20, 7.0); phao('tr2', 0, 0, 7, 13, 20, [(.15, .15), (.5, .2), (.35, .25)]); mai('ngoi', 0, 0, 7.6, 14, 21, 3.4, song=.45, diem=None)
        for mp, c in ((ben(10), 0), (truoc(-6.5, -1), 4), (truoc(-6.5, -1), -4)):
            V = vom(c, .6, 4.6, 5.6, False, 14); vien('tr2', mp, V, .35, .25, .2); tam('kinh', mp, V, (), .03, .05)
            for i in range(1, 6): hop(mp, 'tr2', c-2.3+i*.77, .6, .07, 5.5-abs(i-3)*.55, .06, .12)
            for i in range(1, 7): hop(mp, 'tr2', c, .6+i*.72, 4.5, .07, .06, .12)
            for s in (-1, 1): hop(mp, 'tr2', c+s*3.2, 0, .6, 7, .25, .2)
# (b) nhà lục giác mái ngói giữa hồ, cầu cong, hòn non bộ
with khung(*K(666.8, 887.5)):
    r = 8.2; tien('da', 0, 0, [(r, 0), (r, .55), (r-.35, .55), (r-.35, .2)], 28); tien('nuoc', 0, 0, [(r-.3, .25), (0, .25)], 28)
    for i in range(56): a = i/56*2*pi; ong('tr2', (cos(a)*(r-.17), sin(a)*(r-.17), .55), (cos(a)*(r-.17), sin(a)*(r-.17), 1.4), .03, 4)
    for z in (.95, 1.42):
        for i in range(28): a, b = i/28*2*pi, (i+1)/28*2*pi; ong('tr2', ((r-.17)*cos(a), (r-.17)*sin(a), z), ((r-.17)*cos(b), (r-.17)*sin(b), z), .035, 4)
    tien('tr2', 0, 0, [(3.5, 1.35), (3.5, 1.6), (0, 1.6)], 6); P = [(3.2*cos(i*pi/3), 3.2*sin(i*pi/3)) for i in range(6)]
    for i, (x, y) in enumerate(P):
        tien('tr2', x*.8, y*.8, [(.24, 0), (.24, 1.4)], 8); box('xanhla', x, y, 1.6, .24, .24, 2.9); a, b = P[i], P[(i+1) % 6]
        if i != 4:
            for z in (1.75, 2.15, 2.6): ong('xanhla', (*a, z), (*b, z), .045, 4)
            for k in range(1, 9): c = Vector(a).lerp(Vector(b), k/9); ong('xanhla', (c.x, c.y, 1.75), (c.x, c.y, 2.6), .03, 4)
        ong('xanhla', (*a, 4.4), (*b, 4.4), .1, 4); doc('ngoi', (a[0]*1.42, a[1]*1.42, 4.25), (b[0]*1.42, b[1]*1.42, 4.25), (0, 0, 6.9), (0, 0, 6.9), .4); ong('bo', (a[0]*1.42, a[1]*1.42, 4.28), (0, 0, 6.95), .1)
    tien('bo', 0, 0, [(.3, 6.8), (.14, 7.1), (.22, 7.3), (0, 7.7)], 8)
    a0 = 4.5*pi/3; c, s = cos(a0), sin(a0)
    for i in range(10):
        t0, t1 = i/10, (i+1)/10; f = lambda t: (2.8+t*6.2, .55+1.05*(1-t)+.5*sin(t*pi)*.8); (d0, z0), (d1, z1) = f(t0), f(t1); add('da', [(c*d0-s*.9, s*d0+c*.9, z0), (c*d0+s*.9, s*d0-c*.9, z0), (c*d1+s*.9, s*d1-c*.9, z1), (c*d1-s*.9, s*d1+c*.9, z1)], [(0, 1, 2, 3)])
        for e in (-.9, .9): ong('tr2', (c*d0-s*e, s*d0+c*e, z0), (c*d0-s*e, s*d0+c*e, z0+.85), .04, 4); ong('tr2', (c*d0-s*e, s*d0+c*e, z0+.85), (c*d1-s*e, s*d1+c*e, z1+.85), .05, 4)
    R = random.Random(8)
    for i in range(26): q = R.random()**.7; a = R.random()*6.28; h = 3.6*(1-q)+.5; tien('nonbo', -5+cos(a)*q*1.4, 3+sin(a)*q*1.1, [(.55+.25*q, .2), (.5, h*.4), (.32+R.random()*.2, h*.75), (0, h)], 6)
# (c) khối trưng bày: tháp giữa cong kính, trán tròn phù điêu vàng, hai cánh tường ố có huy hiệu
with khung(*K(644, 859.6), 0, 41.4*pi/180):
    D = 7; box('da', 0, 0, 0, 15, 47, .7)
    for s in (-1, 1):
        with khung(0, s*14.5):
            L = 17; box('cu', 0, 0, .7, 2*D, L, 8.6); phao('cu', 0, 0, 9.3, 2*D, L, [(.5, .5), (.4, .5)]); box('xam', 0, 0, 10.3, 2*D-3, L-3, .15)
            for sm in (1, -1):
                mp = truoc(sm*D, sm)
                for i in range(4): hop(mp, 'truc', -L/2+.35+i*(L-.7)/3, .7, .42, 9.0, .6, .5)
                for i in range(3):
                    c = -L/2+.35+(i+.5)*(L-.7)/3
                    for z in (3.5, 7.4): hop(mp, 'kinh', c, z, 4.5, 1.5, .05, .04); [hop(mp, 'tr2', c-2.25+k*.9, z, .07, 1.5, .05, .08) for k in range(6)]; [hop(mp, 'tr2', c, z+e, 4.6, .09, .06, .09) for e in (0, .75, 1.45)]
                    for z in (2.1, 6.15):
                        tam('vangdong', mp, tron(c, z, .62, 16), (), .1, .1)
                        for k in range(8): tam('vangdong', mp, tron(c+cos(k*pi/4)*.72, z+sin(k*pi/4)*.72*.9, .2, 7), (), .08, .08)
                        hop(mp, 'cu', c, z+1.15, 4.6, .15, .2, .15)
            box('cu', 0, 0, 10.4, 8, L-4, 2.4); phao('cu', 0, 0, 12.8, 8, L-4, [(.7, .3)]); [box('truc', e*4.4, y, 10.3, .35, .35, 2.5) for e in (-1, 1) for y in (-5, 0, 5)]
    box('cu', 0, 0, .7, 2*D+1, 12, 15.3); F = D+.5; m = truoc(F+1.2)
    for s in (-1, 1): box('cu', F+.6, s*4.9, .7, 2.6, 1.5, 15.3)
    for z, h in ((5.0, 3.4), (9.8, 3.4)):  # hai dải kính cong
        n = 8; pt = [(F+.1+1.9*sin((i+.5)/(n+1)*pi), -4.1+8.2*i/n) for i in range(n+1)]
        for (x0, y0), (x1, y1) in zip(pt, pt[1:]):
            add('kinh', [(x0, y0, z), (x1, y1, z), (x1, y1, z+h), (x0, y0, z+h)], [(0, 1, 2, 3)]); ong('tr2', (x0, y0, z), (x0, y0, z+h), .05, 4)
            for e in (0, h/3, 2*h/3, h): ong('tr2', (x0+.02, y0, z+e), (x1+.02, y1, z+e), .045, 4)
            add('cu', [(x0+.12, y0, z-1.0), (x1+.12, y1, z-1.0), (x1+.12, y1, z), (x0+.12, y0, z), (F, y0, z), (F, y1, z), (F, y0, z-1), (F, y1, z-1)], [(0, 1, 2, 3), (3, 2, 5, 4), (0, 1, 7, 6)])
            add('cu', [(x0+.12, y0, z+h), (x1+.12, y1, z+h), (F, y1, z+h), (F, y0, z+h)], [(0, 1, 2, 3)])
    box('cu', F-.3, 0, 13.2, 1.2, 8.4, 2.8); tam('cu', truoc(F+1.4), [(-4.1, 15.6)]+[(3.1*cos(pi-i/14*pi), 15.6+2.9*sin(i/14*pi)) for i in range(15)]+[(4.1, 15.6), (4.1, 15.0), (-4.1, 15.0)], (), 1.6)
    Q = [(2.3*cos(pi-i/14*pi), 15.7+2.1*sin(i/14*pi)) for i in range(15)]; tam('vangdong', truoc(F+1.47), Q, (), .1); vien('tr2', truoc(F+1.47), Q, .25, .2, .12)
    hop(truoc(F), 'toi', 0, .9, 7.4, 3.0, .05, .05); [hop(truoc(F), 'tr2', -3.7+i*1.48, .9, .1, 3.0, .08, .12) for i in range(6)]; [box('truc', F+1.5, y, .7, .45, .45, 3.6) for y in (-3.6, 3.6)]; box('cu', F+1.1, 0, 4.0, 3.4, 9, .3, True)
    for i in range(5): box('bac', F+2.9+i*.36, 0, 0, .38, 8.2, .7-i*.14)
    for y in (-16, -11, -7.5, 7.5, 11, 16): chau(D+3.4, y, 0, 1.2)
# (d) cổng ngói và súng thần công trước dinh
with khung(*K(684, 920), 0, -.06):
    for x in (-5.5, -2.2, 2.2, 5.5): box(T, x, 0, 0, .7, .7, 3.6); box('tr2', x, 0, 3.6, .9, .9, .2, True)
    mai('ngoi', -3.85, 0, 3.9, 5.2, 3, 1.5, song=.4, diem='tr2'); mai('ngoi', 3.85, 0, 3.9, 5.2, 3, 1.5, song=.4, diem='tr2'); mai('ngoi', 0, 0, 4.9, 5.6, 3.4, 1.9, song=.4, diem='tr2')
    for x in (-1, 1): box(T, x*2.2, 0, 3.6, .7, .7, 1.2)
for i, (x, y) in enumerate(((663, 912), (667, 908), (671, 904))):
    with khung(*K(x, y), 0, .5): box('nonbo', 0, 0, 0, 2.6, 1.5, .8); box('sat', .1, 0, .8, 1.3, .8, .45); ong('sat', (-1.5, 0, 1.25), (1.9, 0, 1.85), .3, 10); tien('sat', 0, 0, [(0, 0), (0, 0)], 3)
xuat('baoTangTienGiang', {'tr': '#f1efe8', 'tr2': '#faf8f2', 'cu': '#e2ddcd', 'ngoi': '#bd6a47', 'bo': '#b0603f', 'chop': '#aeb9bd', 'da': '#b5aa97', 'kinh': '#40566a', 'khung': '#f4f2ec', 'truc': '#8f3f2c', 'vangdong': '#cf9f45', 'xam': '#6d7274', 'nuoc': '#55654a', 'nonbo': '#7b7468', 'xanhla': '#2f5c4a', 'bac': '#b56a5e', 'sat': '#4a3f38'},
     kieu={'cu': 'o', 'tr': 'tuong', 'tr2': 'tuong', 'ngoi': 'ngoi', 'da': 'da', 'nonbo': 'da', 'nuoc': 'la'}, nhin=[((26, 28, 2.5), (-14, 24, 4)), ((24, 1, 2.5), (-6, -20, 8)), ((50, 50, 50), (0, 0, 0))])
