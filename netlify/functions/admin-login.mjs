import { meta, json, checkLogin, makeToken, configured } from "../lib/common.mjs";

export default async (req, context) => {
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  if (!configured()) return json({ ok: false, error: "not_configured" }, 503);
  const ip = (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "unknown";
  const m = meta(), key = "fail/" + ip;
  const f = (await m.get(key, { type: "json" })) || { n: 0, t: 0 };
  if (f.n >= 5 && Date.now() - f.t < 5 * 60e3) return json({ ok: false, error: "locked" }, 429);
  let b = {};
  try { b = await req.json(); } catch {}
  if (!checkLogin(b.id || "", b.password || "")) {
    const n = Date.now() - f.t < 5 * 60e3 ? f.n + 1 : 1;
    await m.setJSON(key, { n, t: Date.now() });
    return json({ ok: false, error: "wrong" }, 401);
  }
  await m.delete(key);
  return json({ ok: true, token: makeToken(12) });
};

export const config = { path: "/api/admin-login" };
