"""Generate optimized photorealistic WebP textures and orthographic architectural blueprints for My Tho 3D Map.

Produces:
  - public/textures/shophouse_atlas.webp  (1024x1024, 4x2 Mekong shophouse upper & ground facade atlas)
  - public/textures/bark_atlas.webp       (512x512, 2-column fissured broadleaf + ringed coconut palm bark)
  - public/data/ground.webp               (realistic natural color-graded & micro-textured terrain from Sentinel-2 mask)
  - assets/blueprints/*_3view_blueprint.png (orthographic Plan / Front / Side blueprints from Street View measurements)
"""
import os, math, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX_DIR = os.path.join(ROOT, "public", "textures")
BP_DIR = os.path.join(ROOT, "assets", "blueprints")
REF_DIR = os.path.join(ROOT, "assets", "references")
os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(BP_DIR, exist_ok=True)

rng = np.random.default_rng(2026)


def fbm_noise(h, w, scales=(4, 8, 16, 32, 64), weights=(0.38, 0.26, 0.18, 0.11, 0.07), seed=1):
    """Tileable multi-octave smooth value noise in [0, 1]."""
    r = np.random.default_rng(seed)
    out = np.zeros((h, w), dtype=np.float32)
    for sc, wt in zip(scales, weights):
        gh, gw = max(2, h // sc), max(2, w // sc)
        grid = r.random((gh, gw), dtype=np.float32)
        im = Image.fromarray((grid * 255).astype(np.uint8), "L").resize((w, h), Image.Resampling.BICUBIC)
        out += (np.asarray(im, dtype=np.float32) / 255.0) * wt
    out = (out - out.min()) / max(1e-5, out.max() - out.min())
    return out


def extract_plaster_grain(size=256):
    """Extract real stucco micro-grain from the AI-generated landmarks_atlas.webp."""
    src = Image.open(os.path.join(TEX_DIR, "landmarks_atlas.webp")).convert("RGB")
    # Sample clean ochre stucco patch from top-left quadrant bottom half
    patch = src.crop((40, 290, 470, 480)).resize((size, size), Image.Resampling.LANCZOS)
    arr = np.asarray(patch, dtype=np.float32) / 255.0
    lum = 0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]
    # Center grain around 1.0
    grain = lum / max(0.05, float(lum.mean()))
    grain = np.clip(grain, 0.80, 1.18)
    return grain


def build_shophouse_atlas():
    """Create a crisp 1024x1024 4x2 photorealistic My Tho shophouse facade atlas."""
    W, H = 1024, 1024
    tw, th = 256, 512  # 4 columns x 2 rows (each cell = 1 story ~4m wide x 3.5m high tiled cleanly)
    # Use 4 columns x 2 rows -> each cell is 256x512? No: 1024/4 = 256 wide, 1024/2 = 512 tall!
    # In shader, each tile represents 1 horizontal bay (~3.2m) x 1 story (~3.4m), so aspect ~1:1 -> let's draw 2 windows per upper tile!
    canvas = Image.new("RGB", (W, H), (235, 228, 212))
    grain_base = extract_plaster_grain(256)
    grain512 = np.asarray(
        Image.fromarray(np.clip((grain_base - 0.7) / 0.6 * 255, 0, 255).astype(np.uint8), "L").resize((tw, th), Image.Resampling.BICUBIC),
        dtype=np.float32,
    ) / 255.0 * 0.6 + 0.7

    def plaster_tile(base_rgb, streak_strength=0.10, seed=10):
        n = fbm_noise(th, tw, scales=(8, 16, 32, 64), seed=seed)
        # Subtle vertical tropical rainwater weathering streaks near top and under ledges
        streak = fbm_noise(th, tw, scales=(4, 8, 16), seed=seed + 77)
        y_grad = np.linspace(0, 1, th, dtype=np.float32)[:, None]
        dirt = 1.0 - streak_strength * (np.exp(-y_grad * 5.0) * (0.5 + 0.7 * streak) + np.exp(-(1.0 - y_grad) * 7.0) * 0.45)
        mod = grain512 * (0.93 + 0.14 * n) * dirt
        arr = np.clip(np.asarray(base_rgb, dtype=np.float32)[None, None, :] * mod[..., None], 0, 255).astype(np.uint8)
        return Image.fromarray(arr, "RGB")

    def draw_glass_rect(draw, x0, y0, x1, y1, tint=(38, 66, 92), warm_interior=False, frame=(235, 234, 228), mullions=(2, 2)):
        # Outer shadow recessed frame
        draw.rectangle([x0 - 4, y0 - 4, x1 + 4, y1 + 4], fill=(max(0, tint[0] - 20), max(0, tint[1] - 20), max(0, tint[2] - 20)))
        draw.rectangle([x0, y0, x1, y1], fill=frame)
        gx0, gy0, gx1, gy1 = x0 + 5, y0 + 5, x1 - 5, y1 - 5
        # Sky/interior vertical gradient inside glass
        for y in range(gy0, gy1):
            t = (y - gy0) / max(1, gy1 - gy0)
            if warm_interior:
                c = (
                    int(tint[0] * (1 - t) + 175 * t),
                    int(tint[1] * (1 - t) + 135 * t),
                    int(tint[2] * (1 - t) + 88 * t),
                )
            else:
                # Realistic sky reflection on top, darker interior depth at bottom
                sky_r, sky_g, sky_b = 148, 186, 214
                c = (
                    int(sky_r * (1 - t * 0.72) + tint[0] * (t * 0.72)),
                    int(sky_g * (1 - t * 0.72) + tint[1] * (t * 0.72)),
                    int(sky_b * (1 - t * 0.72) + tint[2] * (t * 0.72)),
                )
            draw.line([(gx0, y), (gx1, y)], fill=c)
        # Diagonal subtle glass reflection sheen
        draw.polygon([(gx0 + 4, gy0 + 4), (gx0 + int((gx1 - gx0) * 0.55), gy0 + 4), (gx0 + 4, gy0 + int((gy1 - gy0) * 0.45))], fill=(185, 214, 232))
        # Mullions
        cols, rows = mullions
        for i in range(1, cols):
            mx = gx0 + int((gx1 - gx0) * i / cols)
            draw.rectangle([mx - 2, gy0, mx + 2, gy1], fill=frame)
        for j in range(1, rows):
            my = gy0 + int((gy1 - gy0) * j / rows)
            draw.rectangle([gx0, my - 2, gx1, my + 2], fill=frame)

    def draw_louvered_shutter(draw, x0, y0, x1, y1, color=(122, 134, 142), slat_dark=(68, 76, 84), arch=False):
        if arch:
            r = (x1 - x0) // 2
            draw.pieslice([x0 - 4, y0 - 4, x1 + 4, y0 + 2 * r + 4], 180, 360, fill=(242, 236, 222))
            draw.rectangle([x0 - 4, y0 + r, x1 + 4, y1 + 4], fill=(242, 236, 222))
            draw.pieslice([x0, y0, x1, y0 + 2 * r], 180, 360, fill=color)
            draw.rectangle([x0, y0 + r, x1, y1], fill=color)
            top_slat = y0 + r + 8
            # Fanlight radial lines in arch
            cx, cy = (x0 + x1) // 2, y0 + r
            for a_deg in range(200, 350, 22):
                rad = math.radians(a_deg)
                draw.line([(cx, cy), (cx + int(math.cos(rad) * (r - 2)), cy + int(math.sin(rad) * (r - 2)))], fill=slat_dark, width=2)
        else:
            draw.rectangle([x0 - 4, y0 - 4, x1 + 4, y1 + 4], fill=(240, 236, 226))
            draw.rectangle([x0, y0, x1, y1], fill=color)
            top_slat = y0 + 8
        # Horizontal wooden louvers
        for sy in range(top_slat, y1 - 8, 9):
            draw.rectangle([x0 + 8, sy, x1 - 8, sy + 3], fill=slat_dark)
            draw.line([(x0 + 8, sy + 4), (x1 - 8, sy + 4)], fill=(min(255, color[0] + 18), min(255, color[1] + 18), min(255, color[2] + 18)), width=1)
        # Center vertical meeting stile
        mx = (x0 + x1) // 2
        draw.rectangle([mx - 3, y0 + (r if arch else 4), mx + 3, y1 - 4], fill=(min(255, color[0] + 14), min(255, color[1] + 14), min(255, color[2] + 14)))

    # =========================================================================
    # TOP ROW (y = 0..512): UPPER-STORY FACADES (4 authentic My Tho styles)
    # =========================================================================
    # Style 0 (Col 0): French-colonial ochre-yellow stucco + grey arched louvers (from sv_shophouses_trees.png!)
    t0 = plaster_tile((236, 212, 162), streak_strength=0.11, seed=101)
    d = ImageDraw.Draw(t0)
    # Top cornice & terracotta-red accent stripe + bottom slab band
    d.rectangle([0, 0, tw, 24], fill=(246, 238, 218))
    d.rectangle([0, 24, tw, 36], fill=(196, 134, 108))
    d.rectangle([0, 36, tw, 44], fill=(166, 148, 114))  # shadow under cornice
    d.rectangle([0, th - 26, tw, th], fill=(242, 232, 210))
    d.rectangle([0, th - 32, tw, th - 26], fill=(185, 164, 126))
    # Subtle pilasters at left/right edges
    d.rectangle([0, 36, 14, th - 26], fill=(244, 230, 198))
    d.rectangle([tw - 14, 36, tw, th - 26], fill=(244, 230, 198))
    # Two arched louvered windows
    for wx in (26, 142):
        draw_louvered_shutter(d, wx, 96, wx + 88, 392, color=(158, 168, 174), slat_dark=(82, 92, 98), arch=True)
        # Window sill + AO shadow
        d.rectangle([wx - 8, 392, wx + 96, 406], fill=(244, 236, 218))
        d.rectangle([wx - 6, 406, wx + 94, 418], fill=(178, 158, 122))
    canvas.paste(t0, (0, 0))

    # Style 1 (Col 1): Pale blue-grey Mekong shophouse + recessed white windows + wrought-iron balcony
    t1 = plaster_tile((206, 218, 228), streak_strength=0.10, seed=202)
    d = ImageDraw.Draw(t1)
    d.rectangle([0, 0, tw, 28], fill=(238, 242, 245))
    d.rectangle([0, 28, tw, 40], fill=(150, 164, 176))
    d.rectangle([0, th - 32, tw, th], fill=(234, 238, 242))
    d.rectangle([0, th - 40, tw, th - 32], fill=(152, 165, 176))
    # Recessed balcony window pair
    draw_glass_rect(d, 34, 96, 222, 368, tint=(42, 68, 92), frame=(242, 244, 246), mullions=(3, 3))
    # Sunshade concrete hood above
    d.rectangle([20, 74, 236, 94], fill=(238, 242, 245))
    d.rectangle([22, 94, 234, 108], fill=(134, 148, 160))
    # Dark wrought-iron balcony railing across lower third
    d.rectangle([18, 342, 238, 350], fill=(42, 48, 56))
    d.rectangle([18, 456, 238, 470], fill=(228, 233, 238))
    for rx in range(26, 234, 16):
        d.rectangle([rx, 350, rx + 4, 456], fill=(48, 54, 62))
    d.rectangle([18, 450, 238, 456], fill=(42, 48, 56))
    canvas.paste(t1, (tw, 0))

    # Style 2 (Col 2): Modern Vietnamese cream-ivory townhouse with dark aluminum glass & ceramic trim
    t2 = plaster_tile((240, 236, 226), streak_strength=0.07, seed=303)
    d = ImageDraw.Draw(t2)
    # Stone/ceramic horizontal accent band
    d.rectangle([0, 0, tw, 30], fill=(214, 206, 194))
    d.rectangle([0, 30, tw, 40], fill=(162, 156, 146))
    # Warm wood-tone or beige tile vertical accent column
    d.rectangle([0, 40, 34, th - 26], fill=(198, 184, 164))
    for ty in range(40, th - 26, 28):
        d.line([(0, ty), (34, ty)], fill=(172, 160, 144), width=1)
    # Sleek modern dark aluminum reflective window
    draw_glass_rect(d, 48, 110, 234, 348, tint=(32, 54, 74), frame=(54, 60, 66), mullions=(3, 2))
    # Concrete sunshade eyebrow & ledge
    d.rectangle([42, 92, 240, 110], fill=(246, 243, 236))
    d.rectangle([44, 110, 238, 120], fill=(168, 162, 152))
    # Subtle glass balcony balustrade below
    d.rectangle([44, 366, 238, 458], fill=(142, 174, 192))
    d.rectangle([44, 362, 238, 370], fill=(70, 76, 82))
    d.rectangle([0, th - 28, tw, th], fill=(224, 218, 208))
    canvas.paste(t2, (tw * 2, 0))

    # Style 3 (Col 3): Warm peach-beige Vietnamese house with traditional dark-green shutters & breeze blocks
    t3 = plaster_tile((236, 216, 196), streak_strength=0.11, seed=404)
    d = ImageDraw.Draw(t3)
    d.rectangle([0, 0, tw, 24], fill=(244, 236, 224))
    d.rectangle([0, 24, tw, 36], fill=(176, 152, 134))
    # Decorative concrete breeze blocks (bong gio) band above window
    d.rectangle([28, 56, 228, 102], fill=(222, 206, 188))
    for bx in range(36, 224, 24):
        d.ellipse([bx, 64, bx + 16, 94], fill=(112, 98, 86))
    # Twin green wooden louvered shutters
    for wx in (26, 142):
        draw_louvered_shutter(d, wx, 126, wx + 88, 396, color=(58, 112, 82), slat_dark=(30, 62, 44), arch=False)
        d.rectangle([wx - 6, 396, wx + 94, 410], fill=(240, 232, 220))
        d.rectangle([wx - 4, 410, wx + 92, 420], fill=(172, 150, 132))
    d.rectangle([0, th - 26, tw, th], fill=(214, 194, 174))
    canvas.paste(t3, (tw * 3, 0))

    # =========================================================================
    # BOTTOM ROW (y = 512..1024): GROUND-FLOOR SHOPFRONTS (4 authentic styles)
    # =========================================================================
    # Shop 0 (Col 0): Heritage yellow-ochre colonnade + arched grey shutter doors
    g0 = plaster_tile((234, 208, 158), streak_strength=0.12, seed=505)
    d = ImageDraw.Draw(g0)
    d.rectangle([0, 0, tw, 28], fill=(242, 228, 196))
    d.rectangle([0, 28, tw, 42], fill=(162, 142, 108))
    for wx in (20, 136):
        draw_louvered_shutter(d, wx, 72, wx + 100, th - 26, color=(150, 160, 166), slat_dark=(76, 84, 92), arch=True)
    # Dark granite street plinth along bottom
    d.rectangle([0, th - 28, tw, th], fill=(92, 94, 96))
    canvas.paste(g0, (0, th))

    # Shop 1 (Col 1): Modern glass retail shopfront with warm lit interior + ceramic tiled piers
    g1 = plaster_tile((232, 230, 224), streak_strength=0.06, seed=606)
    d = ImageDraw.Draw(g1)
    # Signboard header fascia strip (neutral slate-cream, tinted by shader per building)
    d.rectangle([0, 0, tw, 68], fill=(56, 72, 88))
    d.rectangle([0, 68, tw, 82], fill=(38, 46, 54))
    # Tiled side piers
    for px0, px1 in ((0, 26), (tw - 26, tw)):
        d.rectangle([px0, 82, px1, th], fill=(198, 192, 182))
        for ty in range(82, th, 32):
            d.line([(px0, ty), (px1, ty)], fill=(164, 158, 148), width=1)
    # Large glass shopfront window with warm interior depth
    draw_glass_rect(d, 26, 86, tw - 26, th - 24, tint=(78, 66, 54), warm_interior=True, frame=(66, 72, 78), mullions=(3, 2))
    # Interior warm shelf silhouettes
    d.rectangle([42, 260, 110, 440], fill=(128, 96, 68))
    d.rectangle([146, 280, 212, 440], fill=(116, 88, 64))
    d.rectangle([0, th - 24, tw, th], fill=(118, 116, 112))
    canvas.paste(g1, (tw, th))

    # Shop 2 (Col 2): Traditional Vietnamese rolling/folding metal door + recessed shop bay
    g2 = plaster_tile((230, 222, 206), streak_strength=0.10, seed=707)
    d = ImageDraw.Draw(g2)
    # Awning header strip
    d.rectangle([0, 0, tw, 58], fill=(186, 86, 64))
    for sx in range(0, tw, 32):
        d.rectangle([sx, 0, sx + 16, 58], fill=(238, 232, 222))
    d.rectangle([0, 58, tw, 76], fill=(96, 66, 56))
    # Recessed folding steel door
    d.rectangle([24, 78, tw - 24, th - 20], fill=(142, 154, 160))
    for ry in range(86, th - 20, 12):
        d.line([(26, ry), (tw - 26, ry)], fill=(104, 116, 122), width=2)
    for rx in range(28, tw - 24, 24):
        d.line([(rx, 78), (rx, th - 20)], fill=(90, 102, 108), width=2)
    d.rectangle([0, th - 22, tw, th], fill=(124, 122, 118))
    canvas.paste(g2, (tw * 2, th))

    # Shop 3 (Col 3): Commercial/industrial corrugated steel cladding with louvers & concrete plinth
    g3 = plaster_tile((216, 220, 224), streak_strength=0.08, seed=808)
    d = ImageDraw.Draw(g3)
    for rx in range(0, tw, 12):
        d.rectangle([rx, 0, rx + 5, th - 72], fill=(200, 205, 210))
        d.line([(rx + 6, 0), (rx + 6, th - 72)], fill=(232, 236, 240), width=1)
    # High ventilation louvers
    d.rectangle([30, 54, tw - 30, 134], fill=(82, 92, 100))
    for ly in range(62, 130, 10):
        d.line([(34, ly), (tw - 34, ly)], fill=(138, 148, 156), width=2)
    # Industrial sliding door
    d.rectangle([58, 224, tw - 58, th - 16], fill=(112, 134, 152))
    d.rectangle([64, 230, tw - 64, th - 22], outline=(72, 90, 106), width=3)
    # Lower concrete wall plinth
    d.rectangle([0, th - 72, tw, th], fill=(154, 154, 150))
    canvas.paste(g3, (tw * 3, th))

    out_path = os.path.join(TEX_DIR, "shophouse_atlas.webp")
    canvas.save(out_path, "WEBP", quality=88, method=6)
    print("shophouse_atlas.webp:", os.path.getsize(out_path), "bytes")


def build_bark_atlas():
    """Create 512x512 2-column realistic bark atlas: left = tropical broadleaf bark, right = ringed coconut palm trunk."""
    W, H = 512, 512
    half = 256
    # Left: Fissured brown-grey tropical broadleaf bark
    n_v = fbm_noise(H, half, scales=(4, 8, 16, 32), seed=11)
    # Stretch noise vertically for bark ridges
    ridge = np.asarray(
        Image.fromarray((fbm_noise(H // 4, half, scales=(2, 4, 8), seed=12) * 255).astype(np.uint8), "L").resize((half, H), Image.Resampling.BICUBIC),
        dtype=np.float32,
    ) / 255.0
    bark_h = 0.55 * ridge + 0.45 * n_v
    dark = np.array([72, 56, 44], dtype=np.float32)
    mid = np.array([118, 96, 76], dtype=np.float32)
    lichen = np.array([132, 136, 112], dtype=np.float32)
    left = dark[None, None, :] + (mid - dark)[None, None, :] * np.clip(bark_h * 1.25, 0, 1)[..., None]
    moss_mask = np.clip((fbm_noise(H, half, scales=(16, 32), seed=13) - 0.62) * 2.5, 0, 0.35)[..., None]
    left = left * (1 - moss_mask) + lichen[None, None, :] * moss_mask

    # Right: Ringed grey-brown coconut palm trunk
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    x = np.linspace(0, 1, half, dtype=np.float32)[None, :]
    n_p = fbm_noise(H, half, scales=(4, 8, 16), seed=14)
    # Horizontal leaf-scar rings slightly wavy
    rings = 0.5 + 0.5 * np.sin((y * 28.0 + 0.14 * np.sin(x * math.tau * 2.0) + 0.35 * n_p) * math.tau)
    rings = np.power(rings, 0.55)
    p_dark = np.array([96, 84, 70], dtype=np.float32)
    p_light = np.array([164, 148, 128], dtype=np.float32)
    right = p_dark[None, None, :] + (p_light - p_dark)[None, None, :] * (0.25 + 0.75 * rings * (0.8 + 0.4 * n_p))[..., None]

    arr = np.concatenate([left, right], axis=1)
    out = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")
    out_path = os.path.join(TEX_DIR, "bark_atlas.webp")
    out.save(out_path, "WEBP", quality=86, method=6)
    print("bark_atlas.webp:", os.path.getsize(out_path), "bytes")


def upgrade_ground_texture():
    """Upgrade flat cartoon ground.webp into realistic natural Mekong terrain while preserving exact Sentinel-2 masks."""
    g_path = os.path.join(ROOT, "public", "data", "ground.webp")
    bak_path = os.path.join(REF_DIR, "ground_original.webp")
    if not os.path.exists(bak_path):
        shutil.copy2(g_path, bak_path)

    src = Image.open(bak_path).convert("RGB")
    arr = np.asarray(src, dtype=np.float32) / 255.0
    H, W = arr.shape[:2]
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

    # Identify exact land-cover masks from the Sentinel-2 derived ground image
    water_mask = np.clip((b - r - 0.14) / 0.35, 0.0, 1.0)
    veg_raw = np.clip((g - r * 0.88 - 0.02) / 0.28, 0.0, 1.0) * (1.0 - water_mask)
    dense_veg = np.clip((g - b - 0.22) / 0.18, 0.0, 1.0) * veg_raw
    urban_mask = np.clip(1.0 - water_mask - veg_raw, 0.0, 1.0)

    # Multi-scale organic detail noise (so ground looks like real satellite grass, soil, and concrete)
    n1 = fbm_noise(H // 4, W // 4, scales=(2, 4, 8, 16), seed=42)
    n1 = np.asarray(Image.fromarray((n1 * 255).astype(np.uint8), "L").resize((W, H), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
    fine = rng.normal(0.0, 0.028, (H, W)).astype(np.float32)

    # Realistic natural Mekong Delta palette (desaturated, sunlit tropical earth, lush deep olive-emerald foliage, natural alluvial water)
    urban_col = np.array([0.74, 0.72, 0.67], dtype=np.float32)   # warm realistic concrete/paving/earth
    grass_col = np.array([0.46, 0.56, 0.34], dtype=np.float32)   # sunlit tropical grass & garden turf
    canopy_col = np.array([0.24, 0.39, 0.21], dtype=np.float32)  # lush Mekong orchard & tree canopy
    river_col = np.array([0.36, 0.44, 0.43], dtype=np.float32)   # subtle alluvial Mekong water underlay

    # Mix smoothly
    veg_col = grass_col * (1.0 - dense_veg[..., None]) + canopy_col * dense_veg[..., None]
    out = (
        urban_col * urban_mask[..., None]
        + veg_col * veg_raw[..., None]
        + river_col * water_mask[..., None]
    )

    # Apply realistic micro-variation (stronger on vegetation/orchards for dappled canopy look, subtle on paved urban ground)
    var_amp = (0.08 * urban_mask + 0.22 * veg_raw + 0.04 * water_mask)[..., None]
    out *= 1.0 + (n1[..., None] - 0.5) * var_amp + fine[..., None] * (0.4 + 0.9 * veg_raw[..., None])

    im = Image.fromarray(np.clip(out * 255.0, 0, 255).astype(np.uint8), "RGB")
    im.save(g_path, "WEBP", quality=76, method=6)
    print("upgraded ground.webp:", os.path.getsize(g_path), "bytes")


def build_orthographic_blueprints():
    """Generate clean CAD-grade 3-view orthographic blueprint sheets (Plan, Front Elevation, Side Elevation)
    for the remaining 4 flagship My Tho landmarks based on Street View proportions and metric footprints."""
    W, H = 1920, 1080
    try:
        font_title = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 28)
        font_sub = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", 18)
        font_lbl = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 20)
        font_dim = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", 15)
    except Exception:
        font_title = font_sub = font_lbl = font_dim = ImageFont.load_default()

    def base_sheet(title, subtitle, specs):
        im = Image.new("RGB", (W, H), (250, 251, 252))
        d = ImageDraw.Draw(im)
        # Subtle architectural grid
        for x in range(40, W - 40, 32):
            d.line([(x, 86), (x, H - 64)], fill=(235, 240, 246), width=1)
        for y in range(86, H - 64, 32):
            d.line([(40, y), (W - 40, y)], fill=(235, 240, 246), width=1)
        # Outer CAD border & title block
        d.rectangle([32, 24, W - 32, H - 24], outline=(42, 62, 84), width=2)
        d.rectangle([32, 24, W - 32, 86], fill=(24, 42, 62))
        d.text((54, 34), title, fill=(255, 255, 255), font=font_title)
        d.text((54, 64), subtitle, fill=(176, 206, 232), font=font_dim)
        # Panel frames: Left Plan, Top-Right Front Elevation, Bottom-Right Side Elevation
        d.rectangle([48, 102, 748, H - 82], outline=(140, 158, 176), width=2)
        d.rectangle([768, 102, W - 48, 560], outline=(140, 158, 176), width=2)
        d.rectangle([768, 578, W - 48, H - 82], outline=(140, 158, 176), width=2)
        d.text((64, 112), "FLOOR PLAN (MẶT BẰNG)", fill=(24, 42, 62), font=font_lbl)
        d.text((784, 112), "FRONT ELEVATION (MẶT ĐỨNG)", fill=(24, 42, 62), font=font_lbl)
        d.text((784, 588), "SIDE ELEVATION (MẶT BÊN)", fill=(24, 42, 62), font=font_lbl)
        # Footer spec bar
        d.rectangle([32, H - 66, W - 32, H - 24], fill=(240, 244, 248), outline=(42, 62, 84), width=1)
        d.text((52, H - 54), specs, fill=(36, 52, 68), font=font_dim)
        return im, d

    def dim_h(d, x0, x1, y, label):
        c = (56, 86, 118)
        d.line([(x0, y), (x1, y)], fill=c, width=2)
        d.line([(x0, y - 7), (x0, y + 7)], fill=c, width=2)
        d.line([(x1, y - 7), (x1, y + 7)], fill=c, width=2)
        d.text(((x0 + x1) // 2 - 28, y - 20), label, fill=c, font=font_dim)

    def dim_v(d, x, y0, y1, label):
        c = (56, 86, 118)
        d.line([(x, y0), (x, y1)], fill=c, width=2)
        d.line([(x - 7, y0), (x + 7, y0)], fill=c, width=2)
        d.line([(x - 7, y1), (x + 7, y1)], fill=c, width=2)
        d.text((x + 8, (y0 + y1) // 2 - 8), label, fill=c, font=font_dim)

    # 1. CHUA VINH TRANG
    im, d = base_sheet(
        "CHÙA VĨNH TRÀNG — 3-VIEW ORTHOGRAPHIC ARCHITECTURAL BLUEPRINT",
        "Ấp Mỹ An, đường Nguyễn Trung Trực, Mỹ Tho | Derived from Google Maps Street View 360° & Metric Footprint",
        "DIMENSIONS: 62.0m (L) × 24.0m (W) × 14.5m (H) | MATERIALS: Ochre Franco-Asian Stucco, Turquoise Mosaic, Dark Basalt Plinth, Terracotta Clay Roof Tiles | LOW-POLY TARGET: <2,800 tris",
    )
    # Plan (center ~400, 540)
    cx, cy = 400, 540
    d.rectangle([cx - 125, cy - 300, cx + 125, cy + 280], fill=(238, 222, 186), outline=(50, 44, 38), width=2)
    # Roof bays in plan
    for ry0, ry1, col in ((cy - 280, cy - 130, (186, 94, 62)), (cy - 110, cy + 30, (196, 102, 68)), (cy + 50, cy + 160, (192, 98, 64))):
        d.rectangle([cx - 118, ry0, cx + 118, ry1], fill=col, outline=(72, 36, 24), width=2)
        d.line([(cx, ry0 + 18), (cx, ry1 - 18)], fill=(232, 206, 152), width=3)
    # Courtyard + Front Franco-Asian facade + projecting double-flight stone stair terrace
    d.rectangle([cx - 60, cy - 120, cx + 60, cy - 40], fill=(162, 186, 146), outline=(70, 90, 62), width=2)
    d.rectangle([cx - 125, cy + 168, cx + 125, cy + 258], fill=(242, 218, 166), outline=(50, 44, 38), width=2)
    d.rectangle([cx - 64, cy + 258, cx + 64, cy + 318], fill=(138, 134, 126), outline=(45, 44, 42), width=2)
    dim_h(d, cx - 125, cx + 125, cy - 332, "24.0 m")
    dim_v(d, cx + 148, cy - 300, cy + 318, "62.0 m")
    # Front Elevation
    fx, fy = 1320, 495
    d.line([(820, fy), (1820, fy)], fill=(60, 60, 60), width=2)
    # Layered terracotta temple roofs behind
    d.polygon([(fx - 310, fy - 185), (fx + 310, fy - 185), (fx + 220, fy - 305), (fx - 220, fy - 305)], fill=(184, 88, 56), outline=(66, 32, 20), width=2)
    # Main ochre Franco-Asian facade
    d.rectangle([fx - 300, fy - 185, fx + 300, fy - 42], fill=(238, 212, 154), outline=(56, 48, 38), width=2)
    # Dark basalt plinth
    d.rectangle([fx - 306, fy - 42, fx + 306, fy], fill=(104, 102, 98), outline=(40, 40, 40), width=2)
    # Turquoise mosaic frieze band
    d.rectangle([fx - 300, fy - 178, fx + 300, fy - 166], fill=(56, 152, 146))
    # 7 cusped arched bays with wrought-iron grilles
    for i in range(-3, 4):
        ax = fx + i * 78
        d.rectangle([ax - 24, fy - 146, ax + 24, fy - 42], fill=(42, 40, 36), outline=(186, 128, 72), width=2)
        d.pieslice([ax - 24, fy - 166, ax + 24, fy - 122], 180, 360, fill=(42, 40, 36), outline=(186, 128, 72), width=2)
    # Stepped gilded pediment crests on roofline
    for cx_c, w_c, h_c in ((fx, 110, 62), (fx - 190, 76, 42), (fx + 190, 76, 42)):
        d.polygon([(cx_c - w_c, fy - 185), (cx_c + w_c, fy - 185), (cx_c + w_c // 2, fy - 185 - h_c), (cx_c, fy - 185 - h_c - 22), (cx_c - w_c // 2, fy - 185 - h_c)], fill=(224, 186, 102), outline=(88, 66, 28), width=2)
    # Projecting balustraded terrace
    d.rectangle([fx - 150, fy - 76, fx + 150, fy], fill=(116, 112, 106), outline=(45, 44, 42), width=2)
    d.rectangle([fx - 150, fy - 96, fx + 150, fy - 76], fill=(246, 240, 224), outline=(120, 96, 60), width=2)
    dim_v(d, fx + 340, fy - 305, fy, "14.5 m")
    # Side Elevation
    sx, sy = 1320, 940
    d.line([(820, sy), (1820, sy)], fill=(60, 60, 60), width=2)
    d.rectangle([sx - 420, sy - 140, sx + 340, sy], fill=(238, 214, 162), outline=(56, 48, 38), width=2)
    for rx0, rx1, rh in ((sx - 410, sx - 200, 128), (sx - 180, sx + 40, 140), (sx + 60, sx + 230, 120)):
        d.polygon([(rx0 - 16, sy - 140), (rx1 + 16, sy - 140), (rx1 - 24, sy - 140 - rh), (rx0 + 24, sy - 140 - rh)], fill=(184, 88, 56), outline=(66, 32, 20), width=2)
    d.rectangle([sx + 340, sy - 76, sx + 410, sy], fill=(116, 112, 106), outline=(45, 44, 42), width=2)
    dim_h(d, sx - 420, sx + 410, sy + 24, "62.0 m")
    im.save(os.path.join(BP_DIR, "vinh_trang_3view_blueprint.png"))

    # 2. NHA THO CHANH TOA MY THO
    im, d = base_sheet(
        "NHÀ THỜ CHÁNH TÒA MỸ THO — 3-VIEW ORTHOGRAPHIC ARCHITECTURAL BLUEPRINT",
        "32 Hùng Vương, Mỹ Tho | Corrected Attached Square Neo-Romanesque Bell Tower & Rocky Grotto from Street View",
        "DIMENSIONS: 38.0m (L) × 22.0m (W) × 24.5m (Bell Tower H) | MATERIALS: Butter-Yellow Stucco, Crisp White Pilasters, Terracotta Clay Roof, Varnished Wood Doors | LOW-POLY TARGET: <2,400 tris",
    )
    cx, cy = 400, 540
    # Basilica nave + attached north (left) square bell tower + right rocky grotto
    d.rectangle([cx - 110, cy - 230, cx + 110, cy + 210], fill=(244, 224, 174), outline=(52, 46, 38), width=2)
    d.rectangle([cx - 98, cy - 210, cx + 98, cy + 160], fill=(166, 92, 66), outline=(66, 36, 26), width=2)
    d.line([(cx, cy - 210), (cx, cy + 160)], fill=(245, 240, 232), width=3)
    d.rectangle([cx - 178, cy + 95, cx - 108, cy + 168], fill=(248, 234, 192), outline=(44, 40, 36), width=2)
    d.ellipse([cx + 125, cy + 110, cx + 215, cy + 200], fill=(224, 224, 220), outline=(90, 92, 96), width=2)
    d.text((cx - 174, cy + 174), "Bell Tower", fill=(40, 54, 68), font=font_dim)
    d.text((cx + 132, cy + 206), "Jesus Grotto", fill=(40, 54, 68), font=font_dim)
    dim_h(d, cx - 178, cx + 110, cy - 260, "28.5 m (incl. tower)")
    dim_v(d, cx + 230, cy - 230, cy + 210, "38.0 m")
    # Front Elevation
    fx, fy = 1350, 505
    d.line([(820, fy), (1820, fy)], fill=(60, 60, 60), width=2)
    # Attached 3-tier square bell tower on LEFT
    tx0, tx1 = fx - 310, fx - 215
    d.rectangle([tx0, fy - 335, tx1, fy], fill=(244, 224, 174), outline=(56, 48, 38), width=2)
    for tier_y in (fy - 120, fy - 235, fy - 335):
        d.rectangle([tx0 - 6, tier_y, tx1 + 6, tier_y + 12], fill=(252, 249, 242), outline=(120, 114, 102), width=1)
    d.pieslice([tx0 + 24, fy - 305, tx1 - 24, fy - 255], 180, 360, fill=(64, 56, 52))
    d.rectangle([tx0 + 24, fy - 280, tx1 - 24, fy - 245], fill=(64, 56, 52))
    # Main symmetrical butter-yellow Neo-Romanesque facade
    d.rectangle([fx - 215, fy - 220, fx + 215, fy], fill=(244, 224, 174), outline=(56, 48, 38), width=2)
    d.polygon([(fx - 215, fy - 220), (fx + 215, fy - 220), (fx, fy - 305)], fill=(244, 224, 174), outline=(56, 48, 38), width=2)
    d.line([(fx, fy - 305), (fx, fy - 350)], fill=(255, 252, 245), width=6)
    d.line([(fx - 18, fy - 336), (fx + 18, fy - 336)], fill=(255, 252, 245), width=6)
    # Central projecting arched portico + double wood door
    d.pieslice([fx - 56, fy - 186, fx + 56, fy - 74], 180, 360, fill=(138, 66, 40), outline=(252, 248, 240), width=4)
    d.rectangle([fx - 56, fy - 130, fx + 56, fy], fill=(138, 66, 40), outline=(252, 248, 240), width=3)
    # Flanking rose medallions
    for rx in (fx - 140, fx + 140):
        d.ellipse([rx - 26, fy - 194, rx + 26, fy - 142], fill=(252, 249, 242), outline=(146, 134, 114), width=2)
    # Rocky white Jesus grotto on RIGHT
    d.polygon([(fx + 235, fy), (fx + 355, fy), (fx + 340, fy - 145), (fx + 295, fy - 185), (fx + 250, fy - 130)], fill=(230, 232, 230), outline=(110, 114, 118), width=2)
    dim_v(d, fx + 382, fy - 335, fy, "24.5 m")
    # Side Elevation
    sx, sy = 1320, 940
    d.line([(820, sy), (1820, sy)], fill=(60, 60, 60), width=2)
    d.rectangle([sx - 340, sy - 160, sx + 280, sy], fill=(244, 224, 174), outline=(56, 48, 38), width=2)
    d.polygon([(sx - 345, sy - 160), (sx + 285, sy - 160), (sx + 265, sy - 250), (sx - 325, sy - 250)], fill=(166, 92, 66), outline=(66, 36, 26), width=2)
    d.rectangle([sx + 170, sy - 330, sx + 260, sy], fill=(248, 230, 182), outline=(56, 48, 38), width=2)
    for wx in range(sx - 300, sx + 140, 66):
        d.rectangle([wx, sy - 120, wx + 28, sy - 40], fill=(74, 92, 106), outline=(252, 248, 240), width=2)
    dim_h(d, sx - 340, sx + 280, sy + 24, "38.0 m")
    im.save(os.path.join(BP_DIR, "nha_tho_3view_blueprint.png"))

    # 3. UBND TINH (23 Duong 30/4)
    im, d = base_sheet(
        "UBND TỈNH (23 ĐƯỜNG 30/4) — 3-VIEW ORTHOGRAPHIC ARCHITECTURAL BLUEPRINT",
        "23 Đường 30 Tháng 4, Mỹ Tho | 2-Story White Modernist-Colonial Colonnade, Terracotta Hip Roof & West Wing",
        "DIMENSIONS: 36.0m (W) × 16.0m (D) × 12.2m (H) + West Wing | MATERIALS: Pure White Painted Stucco, Terracotta Clay Hip Roof, Tinted Glass, Salmon Brick Wall | LOW-POLY TARGET: <1,800 tris",
    )
    cx, cy = 400, 540
    d.rectangle([cx - 210, cy - 110, cx + 210, cy + 90], fill=(184, 92, 58), outline=(66, 34, 22), width=2)
    d.line([(cx - 120, cy - 10), (cx + 120, cy - 10)], fill=(242, 234, 220), width=3)
    d.rectangle([cx - 65, cy + 90, cx + 65, cy + 145], fill=(248, 246, 242), outline=(60, 64, 68), width=2)
    dim_h(d, cx - 210, cx + 210, cy - 140, "36.0 m")
    dim_v(d, cx + 235, cy - 110, cy + 145, "21.0 m")
    fx, fy = 1320, 505
    d.line([(820, fy), (1820, fy)], fill=(60, 60, 60), width=2)
    d.rectangle([fx - 360, fy - 180, fx + 360, fy], fill=(248, 247, 243), outline=(58, 62, 66), width=2)
    d.polygon([(fx - 384, fy - 180), (fx + 384, fy - 180), (fx + 270, fy - 245), (fx - 270, fy - 245)], fill=(184, 92, 58), outline=(66, 34, 22), width=2)
    for col_x in range(fx - 340, fx + 345, 68):
        d.rectangle([col_x - 6, fy - 180, col_x + 6, fy], fill=(252, 252, 250), outline=(140, 144, 148), width=1)
        if col_x < fx + 320:
            d.rectangle([col_x + 10, fy - 160, col_x + 58, fy - 104], fill=(56, 72, 84))
            d.rectangle([col_x + 10, fy - 76, col_x + 58, fy - 12], fill=(56, 72, 84))
    d.rectangle([fx - 110, fy - 128, fx + 110, fy - 102], fill=(202, 42, 36))
    d.ellipse([fx - 24, fy - 266, fx + 24, fy - 218], fill=(224, 178, 52), outline=(188, 38, 32), width=4)
    dim_v(d, fx + 402, fy - 245, fy, "12.2 m")
    sx, sy = 1320, 940
    d.line([(820, sy), (1820, sy)], fill=(60, 60, 60), width=2)
    d.rectangle([sx - 180, sy - 180, sx + 180, sy], fill=(248, 247, 243), outline=(58, 62, 66), width=2)
    d.polygon([(sx - 205, sy - 180), (sx + 205, sy - 180), (sx + 100, sy - 245), (sx - 100, sy - 245)], fill=(184, 92, 58), outline=(66, 34, 22), width=2)
    d.rectangle([sx + 180, sy - 105, sx + 260, sy - 90], fill=(248, 247, 243), outline=(58, 62, 66), width=2)
    d.rectangle([sx + 244, sy - 90, sx + 256, sy], fill=(248, 247, 243), outline=(58, 62, 66), width=1)
    dim_h(d, sx - 180, sx + 260, sy + 24, "21.0 m")
    im.save(os.path.join(BP_DIR, "ubnd_3view_blueprint.png"))

    # 4. TUONG DAI THU KHOA HUAN
    im, d = base_sheet(
        "TƯỢNG ĐÀI THỦ KHOA HUÂN — 3-VIEW ORTHOGRAPHIC ARCHITECTURAL BLUEPRINT",
        "87 Đường 30/4, Công viên Lạc Hồng, Mỹ Tho | Riverfront Monument from Sept 2025 Street View",
        "DIMENSIONS: 6.4m Base × 12.6m Total Height | MATERIALS: Polished Red-Brown Granite Pedestal, Pale Warm-Grey Carved Stone Statue, Brass Incense Urn | LOW-POLY TARGET: <1,200 tris",
    )
    cx, cy = 400, 540
    for r, col in ((185, (196, 200, 204)), (140, (92, 140, 82)), (112, (162, 74, 56)), (88, (148, 64, 48)), (62, (132, 56, 42))):
        d.rectangle([cx - r, cy - r, cx + r, cy + r], fill=col, outline=(48, 44, 42), width=2)
    d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], fill=(196, 194, 186), outline=(58, 56, 54), width=2)
    d.ellipse([cx - 14, cy + 72, cx + 14, cy + 100], fill=(214, 174, 72), outline=(88, 66, 24), width=2)
    dim_h(d, cx - 140, cx + 140, cy - 210, "6.4 m")
    for panel_cx, panel_y, is_side in ((1320, 515, False), (1320, 950, True)):
        d.line([(820, panel_y), (1820, panel_y)], fill=(60, 60, 60), width=2)
        # 3-stepped red granite base
        for i in range(3):
            w = 132 - i * 16
            d.rectangle([panel_cx - w, panel_y - (i + 1) * 14, panel_cx + w, panel_y - i * 14], fill=(160, 74, 56), outline=(64, 30, 24), width=2)
        # Tapered truncated pyramid pedestal
        d.polygon([(panel_cx - 80, panel_y - 42), (panel_cx + 80, panel_y - 42), (panel_cx + 58, panel_y - 168), (panel_cx - 58, panel_y - 168)], fill=(144, 62, 46), outline=(60, 26, 20), width=2)
        # Brass incense urn
        if not is_side:
            d.ellipse([panel_cx - 16, panel_y - 72, panel_cx + 16, panel_y - 44], fill=(218, 176, 68), outline=(92, 68, 22), width=2)
        else:
            d.ellipse([panel_cx + 86, panel_y - 72, panel_cx + 114, panel_y - 44], fill=(218, 176, 68), outline=(92, 68, 22), width=2)
        # Carved grey stone scholar statue (ao dai + crossed arms + turban)
        sw = 32 if not is_side else 22
        d.polygon([(panel_cx - sw, panel_y - 168), (panel_cx + sw, panel_y - 168), (panel_cx + int(sw * 1.15), panel_y - 295), (panel_cx - int(sw * 1.15), panel_y - 295)], fill=(192, 190, 182), outline=(64, 64, 62), width=2)
        # Crossed arms silhouette
        if not is_side:
            d.rectangle([panel_cx - 46, panel_y - 292, panel_cx + 46, panel_y - 266], fill=(182, 180, 172), outline=(64, 64, 62), width=2)
        else:
            d.rectangle([panel_cx + 14, panel_y - 290, panel_cx + 38, panel_y - 266], fill=(182, 180, 172), outline=(64, 64, 62), width=2)
        # Head & scholar turban
        d.ellipse([panel_cx - 16, panel_y - 336, panel_cx + 16, panel_y - 300], fill=(196, 194, 186), outline=(64, 64, 62), width=2)
        d.ellipse([panel_cx - 18, panel_y - 344, panel_cx + 18, panel_y - 324], fill=(172, 170, 162), outline=(64, 64, 62), width=2)
        dim_v(d, panel_cx + 175, panel_y - 344, panel_y, "12.6 m")
    im.save(os.path.join(BP_DIR, "thu_khoa_huan_3view_blueprint.png"))
    print("Generated 4 CAD-grade orthographic 3-view blueprints in assets/blueprints/")


if __name__ == "__main__":
    build_shophouse_atlas()
    build_bark_atlas()
    upgrade_ground_texture()
    build_orthographic_blueprints()
