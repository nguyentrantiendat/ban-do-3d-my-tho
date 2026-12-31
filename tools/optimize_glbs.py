"""Optimize Meshy GLB files for fast weak-device WebGL loading:
  - Back up raw GLBs to assets/meshy_raw_glbs/
  - Re-encode embedded 2K PNG textures (~5MB each) to crisp 1024x1024 JPEG (~120-250KB)
  - Strip floating bottom shard (y < -0.10) from thuKhoaHuan.glb
  - Shift each mesh's Y coordinates so minY == 0.0 (flush ground contact) and center X/Z around 0
  - Print exact normalized bounding boxes for public/models/manifest.json
"""
import io, json, os, shutil, struct
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB_MODELS = os.path.join(ROOT, "public", "models")
RAW_BACKUP = os.path.join(ROOT, "assets", "meshy_raw_glbs")
os.makedirs(RAW_BACKUP, exist_ok=True)


def read_glb(path):
    data = open(path, "rb").read()
    magic, version, length = struct.unpack("<4sII", data[:12])
    assert magic == b"glTF" and version == 2
    jlen, jtype = struct.unpack("<II", data[12:20])
    assert jtype == 0x4E4F534A
    gltf = json.loads(data[20 : 20 + jlen].decode("utf-8"))
    off = 20 + jlen
    blen, btype = struct.unpack("<II", data[off : off + 8])
    assert btype == 0x004E4942
    blob = bytearray(data[off + 8 : off + 8 + blen])
    return gltf, blob


def write_glb(path, gltf, blob):
    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4:
        jbytes += b" "
    while len(blob) % 4:
        blob.append(0)
    total = 12 + 8 + len(jbytes) + 8 + len(blob)
    out = bytearray()
    out += struct.pack("<4sII", b"glTF", 2, total)
    out += struct.pack("<II", len(jbytes), 0x4E4F534A)
    out += jbytes
    out += struct.pack("<II", len(blob), 0x004E4942)
    out += blob
    open(path, "wb").write(out)


def optimize_glb(name, tex_size=1024, jpeg_q=85, clip_y_below=None):
    src = os.path.join(PUB_MODELS, f"{name}.glb")
    bak = os.path.join(RAW_BACKUP, f"{name}.glb")
    if not os.path.exists(bak):
        shutil.copy2(src, bak)
    gltf, blob = read_glb(bak)

    # 1. Inspect & adjust vertex positions (ground minY = 0, optional shard clip)
    pos_acc_indices = set()
    idx_acc_indices = set()
    for mesh in gltf.get("meshes", []):
        for prim in mesh.get("primitives", []):
            if "POSITION" in prim.get("attributes", {}):
                pos_acc_indices.add(prim["attributes"]["POSITION"])
            if "indices" in prim:
                idx_acc_indices.add((prim["attributes"]["POSITION"], prim["indices"]))

    # Optional: zero-out triangles with any vertex below clip_y_below (for thuKhoaHuan floating base shard)
    if clip_y_below is not None:
        for p_idx, i_idx in idx_acc_indices:
            pacc = gltf["accessors"][p_idx]
            pbv = gltf["bufferViews"][pacc["bufferView"]]
            poff = pbv.get("byteOffset", 0) + pacc.get("byteOffset", 0)
            verts = np.frombuffer(blob, dtype="<f4", count=pacc["count"] * 3, offset=poff).reshape(-1, 3).copy()

            iacc = gltf["accessors"][i_idx]
            ibv = gltf["bufferViews"][iacc["bufferView"]]
            ioff = ibv.get("byteOffset", 0) + iacc.get("byteOffset", 0)
            ctype = iacc["componentType"]
            dt = {5123: "<u2", 5125: "<u4"}[ctype]
            inds = np.frombuffer(blob, dtype=dt, count=iacc["count"], offset=ioff).reshape(-1, 3).copy()

            ys = verts[inds, 1]
            keep = (ys >= clip_y_below).all(axis=1)
            # Collapse removed triangles to degenerate (0,0,0) referencing first kept vertex
            first_v = int(inds[keep][0, 0]) if keep.any() else 0
            inds[~keep] = first_v
            blob[ioff : ioff + inds.nbytes] = inds.tobytes()

            # Snap clipped vertices into kept bounds so bounding box stays exact
            kept_verts = np.unique(inds[keep])
            if len(kept_verts):
                kmin = verts[kept_verts].min(axis=0)
                kmax = verts[kept_verts].max(axis=0)
                bad_v = verts[:, 1] < clip_y_below
                verts[bad_v] = verts[first_v]
                blob[poff : poff + verts.nbytes] = verts.tobytes()
                pacc["min"] = [float(v) for v in kmin]
                pacc["max"] = [float(v) for v in kmax]

    # Compute overall min/max across all position accessors & shift so minY = 0 and X/Z centered
    gmin = np.array([1e9, 1e9, 1e9], dtype=np.float32)
    gmax = np.array([-1e9, -1e9, -1e9], dtype=np.float32)
    for p_idx in pos_acc_indices:
        pacc = gltf["accessors"][p_idx]
        pbv = gltf["bufferViews"][pacc["bufferView"]]
        poff = pbv.get("byteOffset", 0) + pacc.get("byteOffset", 0)
        verts = np.frombuffer(blob, dtype="<f4", count=pacc["count"] * 3, offset=poff).reshape(-1, 3)
        gmin = np.minimum(gmin, verts.min(axis=0))
        gmax = np.maximum(gmax, verts.max(axis=0))

    shift = np.array([(gmin[0] + gmax[0]) * 0.5, gmin[1], (gmin[2] + gmax[2]) * 0.5], dtype=np.float32)
    new_min = np.array([1e9, 1e9, 1e9], dtype=np.float32)
    new_max = np.array([-1e9, -1e9, -1e9], dtype=np.float32)
    for p_idx in pos_acc_indices:
        pacc = gltf["accessors"][p_idx]
        pbv = gltf["bufferViews"][pacc["bufferView"]]
        poff = pbv.get("byteOffset", 0) + pacc.get("byteOffset", 0)
        verts = np.frombuffer(blob, dtype="<f4", count=pacc["count"] * 3, offset=poff).reshape(-1, 3).copy()
        verts -= shift
        blob[poff : poff + verts.nbytes] = verts.tobytes()
        mn, mx = verts.min(axis=0), verts.max(axis=0)
        pacc["min"] = [float(v) for v in mn]
        pacc["max"] = [float(v) for v in mx]
        new_min = np.minimum(new_min, mn)
        new_max = np.maximum(new_max, mx)

    # 2. Re-pack buffer views cleanly while compressing embedded PNG images -> 1024px JPEG
    img_bvs = {im["bufferView"]: idx for idx, im in enumerate(gltf.get("images", [])) if "bufferView" in im}
    new_blob = bytearray()
    for bvi, bv in enumerate(gltf.get("bufferViews", [])):
        off = bv.get("byteOffset", 0)
        length = bv["byteLength"]
        raw_chunk = bytes(blob[off : off + length])
        if bvi in img_bvs:
            im = Image.open(io.BytesIO(raw_chunk)).convert("RGB")
            if max(im.size) > tex_size:
                im = im.resize((tex_size, tex_size), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, format="JPEG", quality=jpeg_q, optimize=True)
            raw_chunk = buf.getvalue()
            gltf["images"][img_bvs[bvi]]["mimeType"] = "image/jpeg"
        while len(new_blob) % 4:
            new_blob.append(0)
        bv["byteOffset"] = len(new_blob)
        bv["byteLength"] = len(raw_chunk)
        new_blob += raw_chunk

    gltf["buffers"][0]["byteLength"] = len(new_blob)
    write_glb(src, gltf, new_blob)
    sz = new_max - new_min
    print(f"{name:12s} | {os.path.getsize(bak)//1024:4d} KB -> {os.path.getsize(src)//1024:4d} KB | size(X,Y,Z)=({sz[0]:.3f}, {sz[1]:.3f}, {sz[2]:.3f}) | minY={new_min[1]:.3f}")


if __name__ == "__main__":
    # Archive broken ubnd emblem-sphere and remove from public/models/
    ubnd_pub = os.path.join(PUB_MODELS, "ubnd.glb")
    if os.path.exists(ubnd_pub):
        shutil.move(ubnd_pub, os.path.join(RAW_BACKUP, "ubnd_broken_sphere.glb"))
        print("Archived broken Meshy ubnd sphere (keeping crisp procedural UBND building).")

    optimize_glb("vinhTrang", tex_size=1024, jpeg_q=84)
    optimize_glb("diLac", tex_size=1024, jpeg_q=84)
    optimize_glb("nietBan", tex_size=1024, jpeg_q=84)
    optimize_glb("nhaTho", tex_size=1024, jpeg_q=84)
    optimize_glb("vincom", tex_size=1024, jpeg_q=84)
    optimize_glb("thuKhoaHuan", tex_size=1024, jpeg_q=84, clip_y_below=-0.10)
