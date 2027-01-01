# Dựng Chợ Mỹ Tho bằng Blender rồi xuất public/models/choMyTho.glb.
# Chạy: /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/blender/cho_my_tho.py
# Hệ trục khi dựng: e = đông (đường Trưng Trắc), n = bắc, u = cao, mét. Hàm P đổi sang trục Blender để khớp bộ nạp .glb của bản đồ.
import bpy, math, random, os
from mathutils import Vector
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public', 'models', 'choMyTho.glb')
SIZE = 2048
random.seed(27)
bpy.ops.wm.read_factory_settings(use_empty=True)
P = lambda e, n, u: Vector((n, -e, u))
parts = {}

def add(mat, verts, faces):
    v, f = parts.setdefault(mat, ([], []))
    o = len(v)
    v.extend(P(*p) for p in verts)
    f.extend(tuple(o + i for i in q) for q in faces)

def box(mat, e, n, u, se, sn, su, bottom=False):
    a, b, c = se / 2, sn / 2, su
    v = [(e-a, n-b, u), (e+a, n-b, u), (e+a, n+b, u), (e-a, n+b, u), (e-a, n-b, u+c), (e+a, n-b, u+c), (e+a, n+b, u+c), (e-a, n+b, u+c)]
    f = [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    if bottom: f.append((3, 2, 1, 0))
    add(mat, v, f)

def hip(mat, e, n, u, se, sn, h, along='e', inset=None, eave=.22):
    """Mái bốn dốc, có viền diềm mái dày eave."""
    a, b = se / 2, sn / 2
    r = inset if inset is not None else min(a, b)
    ra, rb = (max(a - r, 0), 0) if along == 'e' else (0, max(b - r, 0))
    v = [(e-a, n-b, u), (e+a, n-b, u), (e+a, n+b, u), (e-a, n+b, u), (e-ra, n-rb, u+h), (e+ra, n+rb, u+h)]
    if along == 'e': f = [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)]
    else: f = [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)]
    add(mat, v, f)
    box('trim', e, n, u - eave, se, sn, eave, True)
    # bờ nóc và bờ chảy
    tops = [Vector(v[4]), Vector(v[5])]
    for i, t in ((0, 0), (1, 1 if along == 'e' else 0), (2, 1), (3, 0 if along == 'e' else 1)): bar('ridge', Vector(v[i]), tops[t], .16)
    if (tops[0] - tops[1]).length > .1: bar('ridge', tops[0], tops[1], .2)

def bar(mat, p, q, r):
    d = (q - p).normalized()
    s = d.cross(Vector((0, 0, 1)))
    s = s.normalized() * r if s.length > .01 else Vector((r, 0, 0))
    w = s.cross(d).normalized() * r
    v = [p-s, p+s, p+w*1.2, q-s, q+s, q+w*1.2]
    add(mat, [tuple(x) for x in v], [(0, 2, 5, 3), (2, 1, 4, 5), (0, 1, 2), (3, 5, 4)])

# ---- thân nhà lồng: hàng cột, vòm tối bên trong, tường lan can trắng
E, N = 26, 21
box('dark', 0, 0, 0, E*2 - 3, N*2 - 3, 4.4)
box('floor', 0, 0, 0, E*2 + 1, N*2 + 1, .22)
def side(fn, L, skip):
    k = round(L * 2 / 4.4); w = L * 2 / k
    for i in range(k + 1): fn('wall', -L + i*w, .5, .55, 0, 4.4)
    for i in range(k):
        m = -L + (i + .5) * w
        if abs(m) < skip: continue
        z = random.random()
        fn('shutter' + str(random.randrange(3)) if z < .45 else 'stall', m, w - .55, .12, .22, 3.1 if z < .45 else .95, -.7 if z < .45 else -.2)
        if z >= .45:
            for j in range(5): fn('goods' + str(random.randrange(5)), m + (j - 2) * w * .17, w * .15, .7, 1.17, .16 + random.random() * .3, -.25)
        fn('awn' + str(random.randrange(4)), m, w - .1, None, 0, 0)
def ns(s):
    def fn(mat, at, w, d, u, h, off=0):
        if d is None:
            y0, y1 = s*(N + .25), s*(N + 2.5)
            v = [(at-w/2, y0, 3.75), (at+w/2, y0, 3.75), (at+w/2, y1, 3.05), (at-w/2, y1, 3.05), (at-w/2, y1, 2.75), (at+w/2, y1, 2.75)]
            add(mat, v, [(0, 1, 2, 3), (3, 2, 5, 4)])
        else: box(mat, at, s*(N + off), u, w, d, h)
    return fn
def ew(s):
    def fn(mat, at, w, d, u, h, off=0):
        if d is None:
            x0, x1 = s*(E + .25), s*(E + 2.3)
            v = [(x0, at-w/2, 3.75), (x0, at+w/2, 3.75), (x1, at+w/2, 3.05), (x1, at-w/2, 3.05), (x1, at-w/2, 2.75), (x1, at+w/2, 2.75)]
            add(mat, v, [(0, 1, 2, 3), (3, 2, 5, 4)])
        else: box(mat, s*(E + off), at, u, d, w, h)
    return fn
for s in (-1, 1):
    side(ns(s), E, 3.2)
    side(ew(s), N, 8.6)
    box('wall', 0, s*N, 4.3, E*2 + .7, .6, 1.75); box('trim', 0, s*N, 6.0, E*2 + 1, .85, .16)
    box('wall', s*E, 0, 4.3, .6, N*2 - .6, 1.75); box('trim', s*E, 0, 6.0, .85, N*2 - .85, .16)
    box('band', 0, s*(N + .32), 4.55, E*2, .06, .32); box('band', s*(E + .32), 0, 4.55, .06, N*2, .32)
    # cửa phụ mặt bắc, nam
    box('wall', 0, s*(N + .8), 4.0, 7.2, 2.2, 3.1); box('trim', 0, s*(N + .8), 7.1, 7.6, 2.6, .18)
    for x in (-3.3, 3.3): box('wall', x, s*(N + 1.6), 0, .6, .6, 4.1)
    for x in (-1.9, 0, 1.9): box('glass', x, s*(N + 1.93), 5.0, 1.2, .06, 1.3)

# ---- mái chính, tầng thông gió giữa chợ
hip('tile', 0, 0, 5.7, E*2 - 1.4, N*2 - 1.4, 5.6, 'e', 19)
box('louvre', 0, 0, 8.6, 27, 11.5, 2.9)
for i in range(13):
    for s in (-1, 1): box('wall', -13.2 + i*2.2, s*5.8, 9.2, .28, .14, 2.3)
for i in range(6):
    for s in (-1, 1): box('wall', s*13.55, -5.5 + i*2.2, 9.2, .14, .28, 2.3)
hip('tile', 0, 0, 11.6, 30, 14.2, 2.9, 'e', 6.4)

# ---- pin mặt trời trên mái dốc phía nam
k = 5.6 / 19
for i in range(15):
    for j in range(5):
        x, y = -16.4 + i*2.34, -(N - .7) + 3.0 + j*2.15
        if abs(x) > (E - .7) - (y + N - .7) - 1.6: continue
        z = lambda q: 5.7 + (q + N - .7) * k + .16
        add('solar', [(x-1.1, y-1.0, z(y-1.0)), (x+1.1, y-1.0, z(y-1.0)), (x+1.1, y+1.0, z(y+1.0)), (x-1.1, y+1.0, z(y+1.0))], [(0, 1, 2, 3)])

# ---- hai cổng cao hai tầng: Trưng Trắc (đông) và Nguyễn Huệ (tây)
for s in (-1, 1):
    e = s * (E - 1.2)
    box('wall', e, 0, 4.2, 8.4, 16.4, 5.0)
    for y in (-7.8, -3.2, 3.2, 7.8): box('wall', s*(E + 2.6), y, 0, .8, .8, 4.3)
    box('trim', e, 0, 4.2, 9.0, 17.0, .24, True); box('trim', e, 0, 9.0, 8.9, 16.9, .24)
    for y in (-6.2, -2.1, 2.1, 6.2):
        box('frame', s*(E + 3.0), y, 6.55, .16, 2.5, 2.05); box('glass', s*(E + 3.05), y, 6.7, .16, 2.15, 1.75)
        box('frame', s*(E + 3.1), y, 6.7, .16, .1, 1.75)
    for y in (-1, 1):
        for x in (-2.4, .4): box('frame', e + x, y*8.2, 6.55, 1.8, .12, 2.05); box('glass', e + x, y*8.24, 6.7, 1.5, .12, 1.75)
    box('sign', s*(E + 3.06), 0, 4.62, .14, 12.4, 1.55)
    hip('tile', e, 0, 9.35, 11.2, 19.2, 3.1, 'n', 5.6)

# ---- chữ nổi CHỢ MỸ THO
def text(s):
    c = bpy.data.curves.new('chu', 'FONT'); c.body = 'CHỢ MỸ THO'; c.size = 1.5; c.extrude = .05; c.align_x = 'CENTER'; c.space_character = 1.12; c.resolution_u = 2
    o = bpy.data.objects.new('chu', c); bpy.context.collection.objects.link(o)
    o.location = P(s*(E + 3.18), 0, 4.88); o.rotation_euler = (math.pi/2, 0, 0 if s > 0 else math.pi)
    return o
objs = [text(-1), text(1)]

# ---- vật liệu: màu vẽ bằng nút, nhân bóng khuất AO rồi nướng vào một ảnh
def rgb(h): return [((int(h[i:i+2], 16)/255 + .055)/1.055)**2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16)/255/12.92 for i in (1, 3, 5)] + [1]
COL = {'wall': '#ece3cd', 'trim': '#f6f1e3', 'dark': '#2c2924', 'floor': '#a29b8d', 'band': '#a9362a', 'ridge': '#9c4a35', 'louvre': '#4a443d', 'glass': '#5b7582', 'frame': '#f3eee0',
       'sign': '#f8f3e4', 'solar': '#26374f', 'tile': '#b0573d', 'text': '#c32222', 'stall': '#8b6a47', 'shutter0': '#7fa08f', 'shutter1': '#8c9aa3', 'shutter2': '#b9ad93',
       'awn0': '#3f7f6d', 'awn1': '#3a6ea0', 'awn2': '#b9b4a6', 'awn3': '#c2623c', 'goods0': '#d99a2b', 'goods1': '#5f9440', 'goods2': '#c8452f', 'goods3': '#e3d4a4', 'goods4': '#8f4a86'}
img = bpy.data.images.new('choMyTho', SIZE, SIZE)
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); L = t.links.new
    def N_(k, **kw):
        q = n.new(k)
        for a, b in kw.items(): setattr(q, a, b)
        return q
    def ma(op, a, b=None):
        q = N_('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: L(v, q.inputs[i])
        return q.outputs[0]
    geo = N_('ShaderNodeNewGeometry'); xyz = N_('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'], xyz.inputs[0])
    noi = N_('ShaderNodeTexNoise'); noi.inputs['Scale'].default_value = .7; noi.inputs['Detail'].default_value = 6; L(geo.outputs['Position'], noi.inputs['Vector'])
    k = ma('ADD', .84, ma('MULTIPLY', noi.outputs[0], .32))  # loang nhẹ do mưa nắng
    if name == 'tile':
        nr = N_('ShaderNodeSeparateXYZ'); L(geo.outputs['True Normal'], nr.inputs[0])
        g = ma('GREATER_THAN', ma('ABSOLUTE', nr.outputs[0]), ma('ABSOLUTE', nr.outputs[1]))
        ax = ma('ADD', ma('MULTIPLY', g, xyz.outputs[1]), ma('MULTIPLY', ma('SUBTRACT', 1, g), xyz.outputs[0]))
        wave = ma('ABSOLUTE', ma('SINE', ma('MULTIPLY', ax, math.pi/.42)))
        row = ma('FRACT', ma('MULTIPLY', xyz.outputs[2], 1/.14))
        k = ma('MULTIPLY', k, ma('ADD', .6, ma('ADD', ma('MULTIPLY', wave, .34), ma('MULTIPLY', row, .16))))
    if name in ('louvre',) or name.startswith('shutter'):
        k = ma('MULTIPLY', k, ma('ADD', .7, ma('MULTIPLY', ma('FRACT', ma('MULTIPLY', xyz.outputs[2], 4.5)), .4)))
    if name.startswith('awn'):
        k = ma('MULTIPLY', k, ma('ADD', .82, ma('MULTIPLY', ma('GREATER_THAN', ma('SINE', ma('MULTIPLY', ma('ADD', xyz.outputs[0], xyz.outputs[1]), 9)), 0), .22)))
    if name == 'solar':
        gx = ma('GREATER_THAN', ma('FRACT', ma('MULTIPLY', xyz.outputs[1], 1.35)), .08)
        k = ma('MULTIPLY', k, ma('ADD', .85, ma('MULTIPLY', gx, .2)))
    if name in ('wall', 'sign'):  # vệt ố chân tường
        k = ma('MULTIPLY', k, ma('ADD', .86, ma('MULTIPLY', ma('MINIMUM', 1, ma('MULTIPLY', xyz.outputs[2], .8)), .14)))
    ao = N_('ShaderNodeAmbientOcclusion', samples=16); ao.inputs['Distance'].default_value = 3.2
    k = ma('MULTIPLY', k, ma('ADD', .38, ma('MULTIPLY', ao.outputs['AO'], .62)))
    mx = N_('ShaderNodeVectorMath', operation='SCALE'); mx.inputs[0].default_value = rgb(COL[name])[:3]; L(k, mx.inputs['Scale'])
    em = N_('ShaderNodeEmission'); L(mx.outputs[0], em.inputs[0]); out = N_('ShaderNodeOutputMaterial'); L(em.outputs[0], out.inputs[0])
    im = N_('ShaderNodeTexImage', image=img); n.active = im; im.select = True
    return m

for name, (v, f) in parts.items():
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], f); me.materials.append(material(name))
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); objs.append(o)
tm = material('text')
for o in objs[:2]: o.data.materials.append(tm)
bpy.context.view_layer.update()
for o in bpy.data.objects: o.select_set(True)
bpy.context.view_layer.objects.active = objs[-1]
bpy.ops.object.convert(target='MESH'); bpy.ops.object.join()
o = bpy.context.view_layer.objects.active; o.name = 'choMyTho'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0012, area_weight=0); bpy.ops.object.mode_set(mode='OBJECT')

sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
sc.world = bpy.data.worlds.new('w')
bpy.ops.object.bake(type='EMIT', margin=6)
o.data.materials.clear()
m = bpy.data.materials.new('choMyTho'); m.use_nodes = True; bs = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED')
ti = m.node_tree.nodes.new('ShaderNodeTexImage'); ti.image = img; m.node_tree.links.new(ti.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .85
o.data.materials.append(m)
for p in o.data.polygons: p.material_index = 0; p.use_smooth = False
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='WEBP', export_image_quality=82, use_selection=True, export_apply=True)
print('TRI', sum(len(p.vertices) - 2 for p in o.data.polygons), 'KB', os.path.getsize(OUT)//1024)

# ---- ảnh xem thử
shot = os.environ.get('XEM_THU')
if shot:
    sc.world.use_nodes = True; bg = sc.world.node_tree.nodes.get('Background') or sc.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.55, .7, .9, 1); bg.inputs[1].default_value = .8
    ld = bpy.data.lights.new('s', 'SUN'); ld.energy = 3.2; lo = bpy.data.objects.new('s', ld); lo.rotation_euler = (math.radians(48), 0, math.radians(35)); bpy.context.collection.objects.link(lo)
    cd = bpy.data.cameras.new('c'); cd.lens = 32; co = bpy.data.objects.new('c', cd); bpy.context.collection.objects.link(co); sc.camera = co
    sc.render.resolution_x, sc.render.resolution_y = 1200, 750; sc.view_settings.view_transform = 'Standard'
    for i, (a, t) in enumerate([((62, -48, 34), (0, 0, 4)), ((48, 14, 3.5), (20, -2, 6))]):
        co.location = P(*a); co.rotation_euler = (P(*t) - P(*a)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{shot}{i}.png'; bpy.ops.render.render(write_still=True)
