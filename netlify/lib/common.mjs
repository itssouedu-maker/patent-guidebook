import { getStore } from "@netlify/blobs";
import { createHmac, timingSafeEqual, scryptSync, randomBytes } from "node:crypto";

export const subs = () => getStore({ name: "submissions", consistency: "strong" });
export const meta = () => getStore({ name: "pwb-meta", consistency: "strong" });

export const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const env = (k) => {
  let v = "";
  try { v = globalThis.Netlify?.env?.get?.(k) || ""; } catch {}
  return v || process.env[k] || "";
};

export const safeEq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  if (x.length !== y.length) { timingSafeEqual(x, x); return false; }
  return timingSafeEqual(x, y);
};

export const envState = () => ({ id: !!env("ADMIN_ID"), pw: !!env("ADMIN_PASSWORD"), secret: !!env("TOKEN_SECRET") });
const envMode = () => !!(env("ADMIN_ID") && env("ADMIN_PASSWORD"));

/* 관리자 계정: 환경변수가 있으면 그것을, 없으면 처음 설정한 값(해시)을 Blobs에 저장해 씀 */
export async function adminCfg() {
  if (envMode()) return { mode: "env" };
  const c = await meta().get("admin/cfg", { type: "json" });
  return c ? { mode: "blob", ...c } : null;
}
export async function setupAdmin(id, pw) {
  if (envMode()) return false;
  const m = meta();
  if (await m.get("admin/cfg")) return false;
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(String(pw), salt, 32).toString("hex");
  await m.setJSON("admin/cfg", { id: String(id), salt, hash, at: new Date().toISOString() });
  return true;
}
export async function checkLogin(id, pw) {
  const c = await adminCfg();
  if (!c) return false;
  if (c.mode === "env") return safeEq(id, env("ADMIN_ID")) & safeEq(pw, env("ADMIN_PASSWORD")) ? true : false;
  const h = scryptSync(String(pw), c.salt, 32).toString("hex");
  return (safeEq(id, c.id) & safeEq(h, c.hash)) ? true : false;
}

async function secret() {
  const e = env("TOKEN_SECRET");
  if (e.length >= 16) return e;
  const m = meta();
  let s = await m.get("admin/secret");
  if (!s) { s = randomBytes(32).toString("hex"); await m.set("admin/secret", s); }
  return s;
}
const b64u = (s) => Buffer.from(s).toString("base64url");

export async function makeToken(hours = 12) {
  const p = b64u(JSON.stringify({ exp: Date.now() + hours * 3600e3 }));
  return p + "." + createHmac("sha256", await secret()).update(p).digest("base64url");
}
export async function verifyToken(req) {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const [p, s] = t.split(".");
  if (!p || !s) return false;
  const sig = createHmac("sha256", await secret()).update(p).digest("base64url");
  if (!safeEq(s, sig)) return false;
  try { return JSON.parse(Buffer.from(p, "base64url").toString()).exp > Date.now(); } catch { return false; }
}
