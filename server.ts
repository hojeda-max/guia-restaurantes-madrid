import { Database } from "bun:sqlite";
import { createHmac, timingSafeEqual, randomBytes, createHash } from "node:crypto";
import { mkdirSync } from "node:fs";

const DIR = Bun.env.DATA_DIR || "/data";
mkdirSync(DIR, { recursive: true });
const db = new Database(DIR + "/guia.sqlite", { create: true });
db.exec("PRAGMA journal_mode=WAL;");
db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
db.exec("CREATE TABLE IF NOT EXISTS restaurants (id TEXT PRIMARY KEY, data TEXT NOT NULL)");
db.exec("CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes BLOB NOT NULL, created INTEGER NOT NULL)");

const PASSWORD = Bun.env.ADMIN_PASSWORD || "";
const KEY = createHash("sha256").update("guia-madrid|" + PASSWORD + "|" + (Bun.env.SESSION_SECRET || "")).digest();
const PUBLIC = import.meta.dir + "/public";
const PAGE: string = await Bun.file(PUBLIC + "/index.html").text();
const STATIC: Record<string, string> = { "/app.js": "text/javascript; charset=utf-8", "/styles.css": "text/css; charset=utf-8" };
const LOGO_URL = "https://visitbue.com/gastronomia/images/bue-visit-foodie-buenos-aires.png";
let LOGO: Uint8Array | null = null;
async function logo() {
  if (!LOGO) { try { const r = await fetch(LOGO_URL); if (r.ok) LOGO = new Uint8Array(await r.arrayBuffer()); } catch {} }
  return LOGO;
}
const SEED: any = await Bun.file(import.meta.dir + "/seed.json").json();

const getKV = (k: string) => (db.query("SELECT v FROM kv WHERE k=?").get(k) as any)?.v;
const setKV = (k: string, v: string) => db.query("INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").run(k, v);
const newId = () => randomBytes(9).toString("base64url");

const RFIELDS = ["name", "barrio", "address", "instagram", "web", "phone", "maps", "description", "photoId"];
const LISTS = ["tipos", "estilos", "distinciones"];
const CFIELDS = ["logoId", "tagline", "notice", "eventInfo", "footer"];
const str = (v: any, max = 300) => String(v ?? "").replace(/\r\n?/g, "\n").trim().slice(0, max);
const list = (v: any) => (Array.isArray(v) ? v : String(v ?? "").split(",")).map((x: any) => str(x, 80)).filter(Boolean).slice(0, 20);

function cleanRest(b: any, base: any = {}) {
  const o: any = { ...base };
  for (const k of RFIELDS) if (k in b) o[k] = str(b[k], k === "description" ? 4000 : k === "maps" || k === "web" ? 600 : 300);
  for (const k of LISTS) if (k in b) o[k] = list(b[k]);
  if ("visible" in b) o.visible = typeof b.visible === "boolean" ? b.visible : !/^no$/i.test(str(b.visible));
  if ("order" in b && Number.isFinite(+b.order)) o.order = +b.order;
  for (const k of RFIELDS) o[k] ??= "";
  for (const k of LISTS) o[k] ??= [];
  o.visible ??= true;
  return o;
}

// seed once
if (!getKV("seeded")) {
  setKV("config", JSON.stringify(SEED.config));
  const ins = db.query("INSERT OR REPLACE INTO restaurants(id,data) VALUES(?,?)");
  SEED.restaurants.forEach((r: any, i: number) => { const { id, ...rest } = r; ins.run(id, JSON.stringify(cleanRest(rest, { order: i + 1 }))); });
  setKV("seeded", "1");
}

const config = () => ({ ...SEED.config, ...JSON.parse(getKV("config") || "{}") });
const all = () => (db.query("SELECT id,data FROM restaurants").all() as any[]).map(r => ({ ...JSON.parse(r.data), id: r.id }));
const maxOrder = () => Math.max(0, ...all().map(r => r.order || 0));

// sessions
const sign = (v: string) => createHmac("sha256", KEY).update(v).digest("base64url");
function isAdmin(req: Request) {
  if (!PASSWORD) return false;
  const m = /(?:^|;\s*)gs=([^;]+)/.exec(req.headers.get("cookie") || "");
  if (!m) return false;
  const [exp, sig] = m[1].split(".");
  if (!exp || !sig || +exp < Date.now()) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}
const attempts = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now(), list = (attempts.get(ip) || []).filter(t => now - t < 10 * 60e3);
  attempts.set(ip, list);
  return list.length >= 10;
}

const SEC = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" };
const json = (d: any, status = 200, h: any = {}) => new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC, ...h } });
const err = (m: string, s = 400) => json({ error: m }, s);
const data = (req: Request) => ({ config: config(), restaurants: all().filter(r => isAdmin(req) || r.visible !== false), admin: isAdmin(req) });

function page(req: Request) {
  const init = JSON.stringify(data(req)).replace(/</g, "\\u003c");
  return new Response(PAGE.replace("__INIT__", () => init), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...SEC,
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob: https://visitbue.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" } });
}

Bun.serve({
  port: +(Bun.env.PORT || 3000),
  maxRequestBodySize: 12 * 1024 * 1024,
  async fetch(req, server) {
    const url = new URL(req.url), p = url.pathname, M = req.method;
    try {
      if (M === "GET" && (p === "/" || p === "/index.html")) return page(req);
      if (M === "GET" && p === "/admin") return Response.redirect(url.origin + "/#admin", 302);
      if (M === "GET" && p === "/logo.png") { const l = await logo(); if (!l) return Response.redirect(LOGO_URL, 302); return new Response(l, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400", ...SEC } }); }
      if (M === "GET" && STATIC[p]) return new Response(Bun.file(PUBLIC + p), { headers: { "Content-Type": STATIC[p], "Cache-Control": "no-cache", ...SEC } });
      if (M === "GET" && p === "/health") return new Response("ok");
      if (M === "GET" && p.startsWith("/img/")) {
        const row = db.query("SELECT mime,bytes FROM images WHERE id=?").get(decodeURIComponent(p.slice(5))) as any;
        if (!row) return new Response("Not found", { status: 404 });
        return new Response(row.bytes, { headers: { "Content-Type": row.mime, "Cache-Control": "public, max-age=31536000, immutable", "Content-Security-Policy": "sandbox", ...SEC } });
      }
      if (M === "GET" && p === "/api/data") return json(data(req));
      if (!p.startsWith("/api/")) return new Response("Not found", { status: 404 });
      if (req.headers.get("x-guia") !== "1") return err("Solicitud no válida.", 403);

      if (M === "POST" && p === "/api/login") {
        const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0] || server.requestIP(req)?.address || "?";
        if (limited(ip)) return err("Demasiados intentos.", 429);
        const b: any = await req.json().catch(() => ({}));
        const given = createHash("sha256").update(String(b.password || "")).digest(), want = createHash("sha256").update(PASSWORD).digest();
        if (!PASSWORD || !timingSafeEqual(given, want)) { attempts.get(ip)!.push(Date.now()); return err("Contraseña incorrecta.", 401); }
        const exp = String(Date.now() + 30 * 864e5);
        return json({ ok: true }, 200, { "Set-Cookie": `gs=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${30 * 86400}` });
      }
      if (M === "POST" && p === "/api/logout") return json({ ok: true }, 200, { "Set-Cookie": "gs=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });

      if (!isAdmin(req)) return err("Tu sesión venció. Volvé a entrar.", 401);

      if (M === "PUT" && p === "/api/config") {
        const b: any = await req.json(), c: any = config();
        for (const k of CFIELDS) if (k in b) c[k] = str(b[k], 600);
        setKV("config", JSON.stringify(c));
        return json({ ok: true });
      }
      if (M === "POST" && p === "/api/restaurants") {
        const b: any = await req.json(); if (!str(b.name)) return err("Falta el nombre.");
        const id = newId(); db.query("INSERT INTO restaurants(id,data) VALUES(?,?)").run(id, JSON.stringify(cleanRest(b, { order: maxOrder() + 1 })));
        return json({ ok: true, id });
      }
      const rm = /^\/api\/restaurants\/([^/]+)$/.exec(p);
      if (rm) {
        const id = decodeURIComponent(rm[1]);
        const row = db.query("SELECT data FROM restaurants WHERE id=?").get(id) as any;
        if (!row) return err("Ese restaurante ya no existe.", 404);
        if (M === "DELETE") { db.query("DELETE FROM restaurants WHERE id=?").run(id); return json({ ok: true }); }
        if (M === "PUT" || M === "PATCH") {
          const b: any = await req.json(), cur = JSON.parse(row.data);
          if (M === "PUT" && !str(b.name)) return err("Falta el nombre.");
          db.query("UPDATE restaurants SET data=? WHERE id=?").run(JSON.stringify(cleanRest(b, cur)), id);
          return json({ ok: true });
        }
      }
      if (M === "POST" && p === "/api/order") {
        const b: any = await req.json(), ids: string[] = Array.isArray(b.ids) ? b.ids.map(String) : [];
        const tx = db.transaction(() => ids.forEach((id, i) => {
          const row = db.query("SELECT data FROM restaurants WHERE id=?").get(id) as any;
          if (row) db.query("UPDATE restaurants SET data=? WHERE id=?").run(JSON.stringify({ ...JSON.parse(row.data), order: i + 1 }), id);
        }));
        tx(); return json({ ok: true });
      }
      if (M === "POST" && p === "/api/import") {
        const b: any = await req.json(), rows: any[] = Array.isArray(b.rows) ? b.rows.slice(0, 2000) : [];
        const norm = (v: any) => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        let count = 0, order = maxOrder();
        const tx = db.transaction(() => {
          const byName = new Map(all().map(r => [norm(r.name), r]));
          for (const r of rows) {
            if (!str(r.name) || !str(r.barrio)) continue;
            const ex: any = byName.get(norm(r.name));
            const body: any = {}; for (const k of [...RFIELDS, ...LISTS, "visible"]) if (k in r && k !== "photoId") body[k] = r[k];
            if (ex) { const { id, ...cur } = ex; db.query("UPDATE restaurants SET data=? WHERE id=?").run(JSON.stringify(cleanRest(body, cur)), id); }
            else { const id = newId(), o = cleanRest(body, { order: ++order }); db.query("INSERT INTO restaurants(id,data) VALUES(?,?)").run(id, JSON.stringify(o)); byName.set(norm(r.name), { ...o, id }); }
            count++;
          }
        });
        tx(); return json({ ok: true, count });
      }
      if (M === "POST" && p === "/api/upload") {
        const mime = (req.headers.get("content-type") || "").split(";")[0].trim();
        if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) return err("Formato de imagen no admitido. Usá JPG o PNG.");
        const bytes = new Uint8Array(await req.arrayBuffer());
        if (!bytes.length || bytes.length > 10 * 1024 * 1024) return err("La imagen es demasiado grande.");
        const id = newId() + (mime === "image/png" ? ".png" : mime === "image/webp" ? ".webp" : ".jpg");
        db.query("INSERT INTO images(id,mime,bytes,created) VALUES(?,?,?,?)").run(id, mime, bytes, Date.now());
        return json({ ok: true, id });
      }
      return err("No encontrado.", 404);
    } catch (e: any) {
      console.error(e);
      return err("Error del servidor. Probá de nuevo.", 500);
    }
  },
});
console.log("Guía lista en el puerto " + (Bun.env.PORT || 3000));
