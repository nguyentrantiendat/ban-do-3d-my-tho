import osm from "./osm.json";

const CATS = new Set(["food","cafe","shop","stay","health","edu","gov","worship","sight","fun","transport","nature","bank","beauty","service"]);
const SESSION_DAYS = 30;
const CODE_MINUTES = 10;
const enc = new TextEncoder();

type Row = {
  id: string; base_id: string | null; name: string; lng: number; lat: number; cat: string; note: string;
  addr: string; phone: string; web: string; hidden: number; deleted: number; updated_at: number; synced_at: number; updated_by: string;
};
type User = { email: string; role: "super" | "admin" };
type Input = Omit<Row, "id" | "deleted" | "updated_at" | "synced_at" | "updated_by">;

class HttpError extends Error { constructor(readonly status: number, message: string) { super(message); } }
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });

async function sameSecret(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}
async function sign(env: Env, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(value)));
  return [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const superEmail = (env: Env) => env.SUPER_ADMIN.toLowerCase();
async function roleOf(email: string, env: Env): Promise<User | null> {
  if (email === superEmail(env)) return { email, role: "super" };
  return (await env.DB.prepare("SELECT 1 FROM admins WHERE email=?1").bind(email).first()) ? { email, role: "admin" } : null;
}
/** Quyền được tra lại ở mỗi yêu cầu, nên thu hồi quyền có hiệu lực ngay. */
async function currentUser(req: Request, env: Env): Promise<User | null> {
  const token = /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.get("cookie") ?? "")?.[1];
  const [who, exp, mac] = (token ?? "").split(".");
  if (!who || !mac || !(Number(exp) > Date.now()) || !(await sameSecret(mac, await sign(env, `sid.${who}.${exp}`)))) return null;
  return roleOf(decodeURIComponent(who).replaceAll("*", "."), env);
}
async function requireUser(req: Request, env: Env, role?: "super"): Promise<User> {
  const u = await currentUser(req, env);
  if (!u) throw new HttpError(401, "Bạn cần đăng nhập quản trị.");
  if (role && u.role !== role) throw new HttpError(403, "Chỉ Super Admin làm được việc này.");
  return u;
}
function emailOf(v: unknown): string {
  const e = String(v ?? "").trim().toLowerCase();
  if (e.length > 120 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e)) throw new HttpError(400, "Địa chỉ email không hợp lệ.");
  return e;
}
async function callScript(env: Env, payload: Record<string, unknown>): Promise<void> {
  const res = await fetch(env.SHEET_URL, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ key: env.SYNC_KEY, ...payload }), signal: AbortSignal.timeout(25_000),
  });
  const out = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!out?.ok) throw new Error(`Apps Script trả về ${res.status}: ${out?.error ?? "không phải JSON"}`);
}
async function sendCode(email: string, env: Env): Promise<void> {
  if (!(await roleOf(email, env))) return; // không cho biết email có quyền hay không
  const now = Date.now(), day = new Date(now).toISOString().slice(0, 10);
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
  // Mỗi email: cách nhau 60 giây, tối đa 20 mã một ngày
  const ok = await env.DB.prepare(
    `INSERT INTO login_codes VALUES (?1,?2,?3,0,?4,?5,1) ON CONFLICT(email) DO UPDATE SET hash=?2,expires_at=?3,attempts=0,sent_at=?4,day=?5,
     day_count=CASE WHEN day=?5 THEN day_count+1 ELSE 1 END WHERE sent_at < ?4-60000 AND (day<>?5 OR day_count<20) RETURNING email`,
  ).bind(email, await sign(env, `otp.${email}.${code}`), now + CODE_MINUTES * 60_000, now, day).first();
  if (!ok) throw new HttpError(429, "Mã vừa được gửi. Hãy kiểm tra hộp thư hoặc đợi một phút rồi thử lại.");
  if (env.SHEET_URL === "none") return console.log(`Mã đăng nhập thử cho ${email}: ${code}`);
  try { await callScript(env, { action: "mail", to: email, code }); }
  catch (e) {
    console.error(JSON.stringify({ event: "login_mail_failed", error: String(e) }));
    await env.DB.prepare("DELETE FROM login_codes WHERE email=?1").bind(email).run();
    throw new HttpError(502, "Chưa gửi được email. Apps Script cần được chủ tài khoản cấp quyền trước.");
  }
}

/** Tải địa điểm mới từ OpenStreetMap trong 5 phường. Kết quả ít bất thường thì giữ bản cũ. */
async function refreshOsm(env: Env): Promise<number> {
  const query = `[out:json][timeout:60];rel(id:10088783,10088904,10088905,10088908,10088909);map_to_area->.a;(${["tourism", "amenity", "historic", "leisure", "shop"].map((k) => `nwr[name][${k}](area.a);`).join("")}nwr[name][office=government](area.a););out center tags;`;
  let data: { elements?: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags: Record<string, string> }[] } | null = null;
  for (const host of ["https://overpass-api.de", "https://overpass.kumi.systems"]) {
    try {
      const r = await fetch(`${host}/api/interpreter`, { method: "POST", headers: { "user-agent": "ban-do-3d-my-tho/1.0" }, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(80_000) });
      if (r.ok) { data = await r.json(); break; }
      await r.body?.cancel();
    } catch (e) { console.error(JSON.stringify({ event: "overpass_failed", host, error: String(e) })); }
  }
  const kinds = osm.kinds as Record<string, string[]>, skip = new Set(osm.skip), rows: unknown[] = [];
  for (const e of data?.elements ?? []) {
    const t = e.tags, id = e.type[0] + e.id, at = e.center ?? e;
    const kind = ["tourism", "historic", "leisure", "office", "shop", "amenity"].map((k) => t[k]).find((v) => v && kinds[v]);
    if (!kind || skip.has(id) || at.lon == null || at.lat == null) continue;
    const [cat, sub] = kinds[kind], n = t.name.toLowerCase();
    const label = kind !== "place_of_worship" ? sub : n.includes("chùa") ? "Chùa" : n.includes("đình") ? "Đình" : n.includes("nhà thờ") || n.includes("tin lành") ? "Nhà thờ" : sub;
    const big = cat === "worship" || ["hospital", "museum", "attraction", "marketplace", "university", "townhall", "bus_station", "park", "memorial", "mall", "supermarket"].includes(kind);
    rows.push([id, t.name.normalize("NFC").trim().slice(0, 160), at.lon, at.lat, cat, label, [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "), t.phone ?? t["contact:phone"] ?? "", t.website ?? "", "", big ? 1 : 2]);
  }
  if (rows.length < 100) throw new Error(`OpenStreetMap chỉ trả ${rows.length} địa điểm, giữ bản cũ`);
  await env.DB.prepare("INSERT INTO snapshots VALUES ('osm',?1,?2,?3) ON CONFLICT(key) DO UPDATE SET value=?1,count=?2,updated_at=?3").bind(JSON.stringify(rows), rows.length, Date.now()).run();
  return rows.length;
}
async function requireSync(req: Request, env: Env) {
  if (!(await sameSecret(req.headers.get("authorization") ?? "", `Bearer ${env.SYNC_KEY}`))) throw new HttpError(401, "Sai khóa đồng bộ.");
}
async function body(req: Request, max = 64_000): Promise<Record<string, unknown>> {
  if (Number(req.headers.get("content-length") ?? max + 1) > max) throw new HttpError(413, "Dữ liệu gửi lên quá lớn.");
  const v: unknown = await req.json().catch(() => null);
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new HttpError(400, "Dữ liệu gửi lên không hợp lệ.");
  return v as Record<string, unknown>;
}

function clean(o: Record<string, unknown>): Input {
  const text = (k: string, max: number) => String(o[k] ?? "").normalize("NFC").trim().slice(0, max);
  const name = text("name", 160), lng = Number(o.lng), lat = Number(o.lat), cat = text("cat", 20), web = text("web", 500);
  if (!name) throw new HttpError(400, "Hãy nhập tên địa điểm.");
  if (!(lng > 106.2 && lng < 106.5 && lat > 10.25 && lat < 10.47)) throw new HttpError(400, "Vị trí nằm ngoài vùng bản đồ.");
  if (!CATS.has(cat)) throw new HttpError(400, "Loại địa điểm không hợp lệ.");
  if (web && !/^https?:\/\//i.test(web)) throw new HttpError(400, "Trang web phải bắt đầu bằng http:// hoặc https://");
  return {
    name, lng, lat, cat, web, note: text("note", 4000), addr: text("addr", 300), phone: text("phone", 40),
    base_id: text("base_id", 80) || null, hidden: o.hidden === true || Number(o.hidden) === 1 ? 1 : 0,
  };
}
const checkId = (id: string) => { if (!/^[\w-]{1,80}$/.test(id)) throw new HttpError(400, "Mã địa điểm không hợp lệ."); return id; };

function upsert(env: Env, id: string, p: Input, deleted: number, now: number, synced: number, by: string) {
  return env.DB.prepare(
    `INSERT INTO places (id,base_id,name,lng,lat,cat,note,addr,phone,web,hidden,deleted,updated_at,synced_at,updated_by)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)
     ON CONFLICT(id) DO UPDATE SET base_id=?2,name=?3,lng=?4,lat=?5,cat=?6,note=?7,addr=?8,phone=?9,web=?10,hidden=?11,deleted=?12,updated_at=?13,synced_at=?14,updated_by=?15`,
  ).bind(id, p.base_id, p.name, p.lng, p.lat, p.cat, p.note, p.addr, p.phone, p.web, p.hidden, deleted, now, synced, by);
}

/** Đẩy các dòng chưa đồng bộ sang Google Sheet qua Apps Script. Lỗi thì giữ lại để cron gửi lại. */
async function pushToSheet(env: Env): Promise<void> {
  if (!env.SHEET_URL.startsWith("https://script.google.com/")) return;
  const { results } = await env.DB.prepare("SELECT * FROM places WHERE synced_at < updated_at ORDER BY updated_at LIMIT 200").all<Row>();
  if (!results.length) return;
  await callScript(env, { rows: results });
  // Chỉ đánh dấu đúng phiên bản đã gửi: dòng vừa bị sửa tiếp sẽ được gửi lại
  await env.DB.batch(results.map((r) => env.DB.prepare("UPDATE places SET synced_at=?2 WHERE id=?1 AND updated_at=?2").bind(r.id, r.updated_at)));
}
const pushSafely = (env: Env) => pushToSheet(env).catch((e: unknown) => console.error(JSON.stringify({ event: "sheet_sync_failed", error: String(e) })));

async function api(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(req.url), path = url.pathname, m = req.method;
  if (path.startsWith("/api/sync")) {
    await requireSync(req, env);
    if (m === "GET") return json({ rows: (await env.DB.prepare("SELECT * FROM places ORDER BY updated_at").all<Row>()).results });
    if (m === "POST") {
      const rows = (await body(req, 2_000_000)).rows;
      if (!Array.isArray(rows) || rows.length > 500) throw new HttpError(400, "Tối đa 500 dòng mỗi lần.");
      const now = Date.now();
      const stmts = rows.map((r: Record<string, unknown>, i) => {
        try { return upsert(env, checkId(String(r.id ?? "")), clean(r), Number(r.deleted) === 1 ? 1 : 0, now, now, "Google Sheet"); }
        catch (e) { throw new HttpError(400, `Dòng ${i + 1} (${String(r?.name ?? "")}): ${(e as Error).message}`); }
      });
      if (stmts.length) await env.DB.batch(stmts);
      return json({ ok: true, count: stmts.length, updated_at: now });
    }
  }
  // Chặn yêu cầu ghi từ trang khác (bổ sung cho cookie SameSite=Strict)
  if (m !== "GET" && req.headers.get("origin") !== url.origin) throw new HttpError(403, "Nguồn yêu cầu không hợp lệ.");

  if (path === "/api/config" && m === "GET") {
    const { results } = await env.DB.prepare("SELECT key,value FROM settings").all<{ key: string; value: string }>();
    const s = Object.fromEntries(results.map((r) => [r.key, r.value]));
    return json({ googleKey: s.google_key ?? "", mapId: s.google_map_id ?? "", user: await currentUser(req, env) });
  }
  if (path === "/api/config" && m === "PUT") {
    await requireUser(req, env, "super");
    const b = await body(req), key = String(b.googleKey ?? "").trim(), mapId = String(b.mapId ?? "").trim();
    if (key && !/^[\w-]{20,80}$/.test(key)) throw new HttpError(400, "Khóa Google Maps không đúng định dạng.");
    if (mapId && !/^[\w-]{4,64}$/.test(mapId)) throw new HttpError(400, "Map ID không đúng định dạng.");
    const put = (k: string, v: string) => env.DB.prepare("INSERT INTO settings VALUES (?1,?2) ON CONFLICT(key) DO UPDATE SET value=?2").bind(k, v);
    await env.DB.batch([put("google_key", key), put("google_map_id", mapId)]);
    return json({ ok: true });
  }
  if ((path === "/api/login/code" || path === "/api/login/verify") && m === "POST") {
    const { success } = await env.LOGIN_LIMIT.limit({ key: req.headers.get("cf-connecting-ip") ?? "local" });
    if (!success) throw new HttpError(429, "Bạn thử quá nhiều lần. Hãy đợi một phút.");
    const b = await body(req), email = emailOf(b.email);
    if (path.endsWith("code")) { await sendCode(email, env); return json({ ok: true }); }
    const row = await env.DB.prepare("UPDATE login_codes SET attempts=attempts+1 WHERE email=?1 AND attempts<5 AND expires_at>?2 RETURNING hash").bind(email, Date.now()).first<{ hash: string }>();
    if (!row || !(await sameSecret(row.hash, await sign(env, `otp.${email}.${String(b.code ?? "").replace(/\s/g, "")}`)))) throw new HttpError(401, "Mã chưa đúng hoặc đã hết hạn.");
    const used = await env.DB.prepare("UPDATE login_codes SET expires_at=0 WHERE email=?1 AND hash=?2 AND expires_at>0").bind(email, row.hash).run();
    const user = used.meta.changes ? await roleOf(email, env) : null;
    if (!user) throw new HttpError(401, "Mã chưa đúng hoặc đã hết hạn.");
    const who = encodeURIComponent(email).replaceAll(".", "*"), exp = Date.now() + SESSION_DAYS * 864e5;
    return json({ user }, 200, { "set-cookie": `sid=${who}.${exp}.${await sign(env, `sid.${who}.${exp}`)}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${url.protocol === "https:" ? "; Secure" : ""}` });
  }
  if (path === "/api/admins") {
    const me = await requireUser(req, env, "super");
    if (m === "GET") return json((await env.DB.prepare("SELECT email,added_by,created_at FROM admins ORDER BY created_at").all()).results);
    const email = emailOf((await body(req)).email);
    if (email === superEmail(env)) throw new HttpError(400, "Super Admin luôn có toàn quyền, không cần thêm hay gỡ.");
    if (m === "POST") { await env.DB.prepare("INSERT OR IGNORE INTO admins VALUES (?1,?2,?3)").bind(email, me.email, Date.now()).run(); return json({ ok: true }); }
    if (m === "DELETE") { await env.DB.prepare("DELETE FROM admins WHERE email=?1").bind(email).run(); return json({ ok: true }); }
  }
  if (path === "/api/osm" && m === "GET") {
    const s = await env.DB.prepare("SELECT value,updated_at FROM snapshots WHERE key='osm'").first<{ value: string; updated_at: number }>();
    return new Response(s ? `{"updated_at":${s.updated_at},"rows":${s.value}}` : '{"updated_at":0,"rows":[]}', { headers: { "content-type": "application/json", "cache-control": "public, max-age=600" } });
  }
  if (path === "/api/osm" && m === "POST") {
    await requireUser(req, env, "super");
    try { return json({ count: await refreshOsm(env) }); }
    catch (e) { console.error(JSON.stringify({ event: "osm_refresh_failed", error: String(e) })); throw new HttpError(502, "OpenStreetMap đang bận. Dữ liệu cũ vẫn được giữ, hãy thử lại sau."); }
  }
  if (path === "/api/logout" && m === "POST") return json({ ok: true }, 200, { "set-cookie": "sid=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0" });
  if (path === "/api/places" && m === "GET") {
    const { results } = await env.DB.prepare("SELECT * FROM places WHERE deleted=0").all<Row>();
    const admin = await currentUser(req, env);
    return json(results.map(({ synced_at, deleted, updated_by, ...r }) =>
      admin ? { ...r, updated_by, synced: synced_at >= r.updated_at }
        : r.hidden ? { id: r.id, base_id: r.base_id, hidden: 1 } : r));
  }
  const id = /^\/api\/places\/([\w-]{1,80})$/.exec(path)?.[1];
  if (id && m === "PUT") {
    const me = await requireUser(req, env);
    const p = clean(await body(req)), now = Date.now();
    await upsert(env, id, p, 0, now, 0, me.email).run();
    ctx.waitUntil(pushSafely(env));
    return json({ ...p, id, updated_at: now });
  }
  if (id && m === "DELETE") {
    const me = await requireUser(req, env);
    const r = await env.DB.prepare("UPDATE places SET deleted=1, updated_at=?2, updated_by=?3 WHERE id=?1 AND deleted=0").bind(id, Date.now(), me.email).run();
    if (!r.meta.changes) throw new HttpError(404, "Không tìm thấy địa điểm.");
    ctx.waitUntil(pushSafely(env));
    return json({ ok: true });
  }
  throw new HttpError(404, "Không có đường dẫn này.");
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) {
      // Địa chỉ cũ: đưa người xem sang trang chính trên pages.dev (302 để còn đổi lại được)
      if (url.hostname.endsWith(".workers.dev")) return Response.redirect("https://mytho3dmap.pages.dev/" + url.search, 302);
      return env.ASSETS.fetch(req);
    }
    try { return await api(req, env, ctx); }
    catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(JSON.stringify({ event: "api_error", path: new URL(req.url).pathname, error: String(e) }));
      return json({ error: "Máy chủ gặp lỗi. Hãy thử lại." }, 500);
    }
  },
  async scheduled(c, env) {
    if (c.cron.startsWith("*/")) return pushToSheet(env);
    console.log(JSON.stringify({ event: "osm_refreshed", count: await refreshOsm(env) }));
  },
} satisfies ExportedHandler<Env>;
