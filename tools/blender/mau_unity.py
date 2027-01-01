"""Chuyển người, xe, ô tô và chợ (.glb) thành khối + ảnh cho game Unity. Người được tạo dáng lái, ngồi sau, đứng, đi.
Chạy: /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/blender/mau_unity.py"""
import bpy, os, struct, numpy as np
from mathutils import Vector
G = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
M, D = G + '/public/models/', G + '/unity/Assets/'
NGUOI = {'trai-hoodie': 1.76, 'co-bui-toc': 1.68, 'co-california': 1.7, 'trai-mu-len': 1.7}
XE = ['click', 'vision', 'sh']
OTO = {'corolla': 4.6, 'hrv': 4.4, 'tai-ngan': 5.6}
DI = 8
ra = []

def nap(tep):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=M + tep)
    return [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.vertices) > 50][0]

def anh(ob, ten, c):
    for n in ob.data.materials[0].node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image and any(l.to_socket.name == 'Base Color' for l in n.outputs[0].links):
            i = n.image
            if max(i.size) > c: i.scale(c, c)
            i.filepath_raw = D + 'Anh/' + ten + '.png'; i.file_format = 'PNG'; i.save(); return
    raise SystemExit('thiếu ảnh ' + ten)

def lay(ob):
    """đỉnh theo góc mặt: vị trí, pháp tuyến (thế giới), uv, tam giác"""
    bpy.context.view_layer.update()
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); m.calc_loop_triangles()
    W = np.array(e.matrix_world); R = np.linalg.inv(W[:3, :3]).T
    co = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]
    li = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', li)
    no = np.empty(len(m.loops) * 3); m.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3) @ R.T
    no /= np.linalg.norm(no, axis=1)[:, None] + 1e-9
    uv = np.empty(len(m.loops) * 2); m.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    t = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('loops', t)
    e.to_mesh_clear(); return co[li], no, uv, t

def them(ten, p, n, uv, t, muot=True):
    if muot:  # gộp đỉnh trùng chỗ để bóng mượt qua đường cắt ảnh
        _, k = np.unique(np.round(p, 3), axis=0, return_inverse=True); k = np.asarray(k).reshape(-1); T = t.reshape(-1, 3)
        f = np.cross(p[T[:, 1]] - p[T[:, 0]], p[T[:, 2]] - p[T[:, 0]]); S = np.zeros((k.max() + 1, 3))
        for a in range(3): np.add.at(S, k[T[:, a]], f)
        n = S[k]; n = n / (np.linalg.norm(n, axis=1)[:, None] + 1e-12)
    v = np.zeros((len(p), 15), np.float32); v[:, :3] = p; v[:, 3:5] = uv; v[:, 7:10] = n; v[:, 11:] = 1
    u, inv = np.unique(np.round(v, 4), axis=0, return_inverse=True)
    ra.append((ten, u.astype(np.float32), np.asarray(inv).reshape(-1)[t].astype(np.int32)))

doi = lambda a: np.stack([-a[:, 1], a[:, 0], a[:, 2]], 1)  # người: mặt nhìn -Y của Blender -> +x bản đồ

for ten, cao in NGUOI.items():
    ob = nap('pho/nguoi/' + ten + '.glb'); anh(ob, ten, 512)
    arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; sc = bpy.context.scene
    B = lambda n: arm.pose.bones[n]
    at = lambda b: arm.matrix_world @ b.head
    act = {a.name.split('_')[0].split('.')[0]: a for a in bpy.data.actions}
    def dang(k, f=0.):
        ad = arm.animation_data or arm.animation_data_create()
        for tr in ad.nla_tracks: tr.mute = True
        a = act[k]; ad.action = a
        if getattr(ad, 'action_slot', 1) is None and a.slots: ad.action_slot = a.slots[0]
        r = a.frame_range; x = r[0] + (r[1] - r[0]) * f; sc.frame_set(int(x), subframe=x - int(x)); bpy.context.view_layer.update()
    def nham(b, c, x, y, z):  # hướng theo trục glTF (x trái, y lên, z trước)
        bpy.context.view_layer.update(); R = arm.matrix_world.to_3x3()
        d = (at(c) - at(b)).normalized(); q = d.rotation_difference(Vector((x, -z, y)).normalized()).to_matrix()
        m = b.matrix.copy(); h = m.translation.copy(); r = (R.inverted() @ q @ R) @ m.to_3x3(); m = r.to_4x4(); m.translation = h; b.matrix = m
        bpy.context.view_layer.update()
    dang('dung'); p, *_ = lay(ob); s = cao / (p[:, 2].max() - p[:, 2].min())
    def luu(ten2, ngoi=False):
        p, n, uv, t = lay(ob); h = at(B('Hips')); z0 = h.z if ngoi else p[:, 2].min()
        p = (doi(p) - np.array([-h.y, h.x, z0])) * s; n = doi(n)
        if ngoi:
            m = (abs(p[:, 0]) < .1) & (abs(p[:, 1]) < .14); p[:, 2] += min(.2, -.75 * min(0, p[m, 2].min()))
        them(ten2, p, n, uv, t)
    luu(ten + '_dung')
    if ten != 'trai-hoodie':
        for i in range(DI): dang('di', i / DI); luu(f'{ten}_di{i}')
    for lai in ((True, False) if ten == 'trai-hoodie' else (True, False)):
        dang('dung'); ad = arm.animation_data
        bpy.context.view_layer.update(); ghi = {b.name: b.matrix_basis.copy() for b in arm.pose.bones}; ad.action = None
        for b in arm.pose.bones: b.matrix_basis = ghi[b.name]
        for S, k in (('Left', 1), ('Right', -1)):
            nham(B(S + 'UpLeg'), B(S + 'Leg'), k * .3, -.3, 1); nham(B(S + 'Leg'), B(S + 'Foot'), 0, -1, -.05); nham(B(S + 'Foot'), B(S + 'ToeBase'), k * .1, -.15, 1)
            if lai: nham(B(S + 'Arm'), B(S + 'ForeArm'), k * .35, -1, .55); nham(B(S + 'ForeArm'), B(S + 'Hand'), k * .02, -.12, 1)
            else: nham(B(S + 'Arm'), B(S + 'ForeArm'), k * .2, -1, .2); nham(B(S + 'ForeArm'), B(S + 'Hand'), -k * .1, -.35, 1)
        luu(ten + ('_lai' if lai else '_sau'), True)
HA = 1.3
ghe = {}
for ten in XE:
    ob = nap('pho/xe/' + ten + '.glb'); anh(ob, ten, 512); p, n, uv, t = lay(ob); lo, hi = p[:, 2].min(), p[:, 2].max()
    if p[p[:, 2] > hi - (hi - lo) * .12, 0].mean() < 0: p[:, :2] *= -1; n[:, :2] *= -1
    p[:, 2] -= lo; ghe[ten] = float(p[(p[:, 0] > -.45) & (p[:, 0] < -.12) & (abs(p[:, 1]) < .1), 2].max()); them(ten, p, n, uv, t)
for ten, dai in OTO.items():
    ob = nap('pho/oto/' + ten + '.glb'); anh(ob, ten, 512); p, n, uv, t = lay(ob); q, w = doi(p), doi(n)
    if np.ptp(q[:, 1]) > np.ptp(q[:, 0]): q, w = np.stack([-q[:, 1], q[:, 0], q[:, 2]], 1), np.stack([-w[:, 1], w[:, 0], w[:, 2]], 1)
    else: q[:, :2] *= -1; w[:, :2] *= -1
    a, b = q.min(0), q.max(0); q -= np.array([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]]); them(ten, q * dai / (b[0] - a[0]), w, uv, t)
# chợ đặt đúng chỗ như public/models/manifest.json
ob = nap('choMyTho.glb'); anh(ob, 'choMyTho', 2048); p, n, uv, t = lay(ob)
c, s = np.cos(-.06), np.sin(-.06); R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
CHO = os.environ.get('CHO', 'doi'); q, w = (p, n) if CHO == 'xy' else (doi(p), doi(n)); them('choMyTho', q @ R.T + np.array([869, 253, 0]), w @ R.T, uv, t, False)
# Cầu Quay: bỏ phần dốc hai đầu (game có dốc riêng) và dây đèn; hạ HA như tools/unity/xuat_khu_pho.mjs
ob = [nap('cauQuay.glb'), bpy.data.objects.get('cauQuay')][1]; anh(ob, 'cauQuay', 1024); p, n, uv, t = lay(ob); q, w = doi(p), doi(n)
T = t.reshape(-1, 3); t = T[(abs(q[T][:, :, 0]) < 32.4).all(1)].reshape(-1); c, s = np.cos(-.08), np.sin(-.08); R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
them('cauQuay', q @ R.T + np.array([942.5, 93.5, -HA]), w @ R.T, uv, t, False)
with open(D + 'DuLieu/mau.bytes', 'wb') as f:
    f.write(struct.pack('<i', len(ra)))
    for ten, v, i in ra: b = ten.encode(); f.write(struct.pack('<i', len(b)) + b + struct.pack('<ii', len(v), len(i)) + v.tobytes() + i.tobytes())
for ten, v, i in ra: print('MAU', ten, len(v), len(i) // 3, np.round(v[:, :3].min(0), 2), np.round(v[:, :3].max(0), 2))
print('GHE', ghe)
