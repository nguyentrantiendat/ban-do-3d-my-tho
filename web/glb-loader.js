// Nạp mô hình .glb tối ưu xuất từ Meshy/Blender (streaming theo khoảng cách, frustum culling & đồng bộ ánh sáng mặt trời)
import {Group,DirectionalLight,HemisphereLight,AmbientLight,NoColorSpace,Frustum,Sphere} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

export function createGlbManager(scene, onSwap) {
  const root = new Group();
  root.name = 'glb-landmarks-root';
  const sunL = new DirectionalLight(0xfff5e6, 2.25);
  const hemiL = new HemisphereLight(0x9bc4e6, 0x625747, 1.15);
  const ambL = new AmbientLight(0xffffff, 0.22);
  root.add(sunL, hemiL, ambL);
  scene.add(root);

  const loader = new GLTFLoader();
  const entries = new Map();
  const tmpSph = new Sphere();
  let ready = false;
  let lastU = null;

  fetch('/models/manifest.json?v=' + __V__)
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (!data?.models) return;
      for (const [id, cfg] of Object.entries(data.models)) {
        if (!cfg?.url) continue;
        entries.set(id, { id, ...cfg, lodDist: cfg.lodDist || 1400, st: 0, obj: null, rad: cfg.rad || Math.max(...(Array.isArray(cfg.scale) ? cfg.scale : [cfg.scale || 20])) * 0.75 + 12 });
      }
      ready = entries.size > 0;
      if (lastU) syncSun(lastU);
    })
    .catch(() => {});

  function update(camX, camY, zoom, frustum) {
    if (!ready || zoom < 13.6) {
      root.visible = false;
      return;
    }
    root.visible = true;
    for (const e of entries.values()) {
      const d = Math.hypot(e.x - camX, e.y - camY);
      if (e.obj) {
        let vis = d < e.lodDist * 1.2;
        if (vis && frustum) {
          tmpSph.center.set(e.x, e.y, (e.z || 0) + 10);
          tmpSph.radius = e.rad;
          vis = frustum.intersectsSphere(tmpSph);
        }
        e.obj.visible = vis;
      }
      if (e.st === 0 && d < e.lodDist) {
        e.st = 1;
        loader.load(
          e.url + '?v=' + __V__,
          gltf => {
            const o = gltf.scene;
            o.position.set(e.x, e.y, e.z || 0);
            // Meshy/glTF (Y-up, front=+Z, right=+X) -> Map (Z-up, front=+X, right=+Y) xoay theo rotZ
            o.rotation.set(Math.PI / 2, 0, (e.rotZ || 0) + Math.PI / 2, 'ZYX');
            if (Array.isArray(e.scale)) o.scale.set(e.scale[0], e.scale[1], e.scale[2]);
            else { const s = e.scale || 1; o.scale.set(s, s, s); }
            o.traverse(n => {
              if (n.isMesh && n.material) {
                n.frustumCulled = false;
                const mats = Array.isArray(n.material) ? n.material : [n.material];
                for (const m of mats) {
                  // Đồng bộ không gian màu với khung vẽ sRGB của MapLibre + giảm độ bóng nhựa mặc định
                  if (m.map) { m.map.colorSpace = NoColorSpace; m.map.anisotropy = 4; m.map.needsUpdate = true; }
                  if (e.tint && m.color) m.color.set(e.tint);
                  if ('roughness' in m) m.roughness = Math.max(m.roughness ?? 0.8, 0.76);
                  if ('metalness' in m) m.metalness = Math.min(m.metalness ?? 0.05, 0.08);
                  m.needsUpdate = true;
                }
              }
            });
            root.add(o);
            e.obj = o;
            e.st = 2;
            onSwap?.(e.id, true);
          },
          undefined,
          () => { e.st = -1; }
        );
      }
    }
  }

  function syncSun(u) {
    lastU = u;
    const s = u.uSun.value;
    sunL.position.set(s.x * 500, s.y * 500, Math.max(50, s.z * 500));
    sunL.color.copy(u.uSunC.value).multiplyScalar(1.9);
    sunL.intensity = 0.35 + 2.15 * u.uDay.value;
    hemiL.color.copy(u.uSky.value);
    hemiL.groundColor.setRGB(0.32 + 0.16 * u.uDay.value, 0.29 + 0.15 * u.uDay.value, 0.24 + 0.12 * u.uDay.value);
    hemiL.intensity = 0.42 + 0.78 * u.uDay.value;
    ambL.intensity = 0.16 + 0.14 * u.uDay.value;
  }

  return { update, syncSun, hasModels: () => ready, countVisible: () => [...entries.values()].filter(e => e.obj && e.obj.visible).length };
}
