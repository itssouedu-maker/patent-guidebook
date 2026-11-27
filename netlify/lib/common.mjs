import { getStore } from "@netlify/blobs";
import { createHmac, timingSafeEqual } from "node:crypto";

export const subs = () => getStore({ name: "submissions", consistency: "strong" });
export const meta = () => getStore({ name: "pwb-meta", consistency: "strong" });

export const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const env = (k) => (globalThis.Netlify?.env?.get?.(k) ?? process.env[k] ?? "");

export const safeEq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  if (x.length !== y.length) { timingSafeEqual(x, x); return false; }
  return timingSafeEqual(x, y);
};

const b64u = (s) => Buffer.from(s).toString("base64url");
const sign = (p) => createHmac("sha256", env("TOKEN_SECRET")).update(p).digest("base64url");

export function configured() {
  return !!(env("ADMIN_ID") && env("ADMIN_PASSWORD") && env("TOKEN_SECRET").length >= 16);
}
export function checkLogin(id, pw) {
  return configured() && safeEq(id, env("ADMIN_ID")) && safeEq(pw, env("ADMIN_PASSWORD"));
}
export function makeToken(hours = 12) {
  const p = b64u(JSON.stringify({ exp: Date.now() + hours * 3600e3 }));
  return p + "." + sign(p);
}
export function verifyToken(req) {
  if (!configured()) return false;
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const [p, s] = t.split(".");
  if (!p || !s || !safeEq(s, sign(p))) return false;
  try { return JSON.parse(Buffer.from(p, "base64url").toString()).exp > Date.now(); } catch { return false; }
}
