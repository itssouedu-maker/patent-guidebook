import { meta, json, checkLogin, makeToken, adminCfg, setupAdmin, envState } from "../lib/common.mjs";

export default async (req, context) => {
  if (req.method === "GET") {
    const c = await adminCfg();
    return json({ ok: true, setup: !c, mode: c ? c.mode : "none", env: envState() });
  }
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  let b = {};
  try { b = await req.json(); } catch {}

  if (b.action === "setup") {
    const id = String(b.id || "").trim(), pw = String(b.password || "");
    if (id.length < 3 || pw.length < 8) return json({ ok: false, error: "weak" }, 400);
    if (!(await setupAdmin(id, pw))) return json({ ok: false, error: "already" }, 409);
    return json({ ok: true, token: await makeToken(12) });
  }

  if (!(await adminCfg())) return json({ ok: false, error: "setup_needed" }, 409);
  const ip = (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "unknown";
  const m = meta(), key = "fail/" + ip;
  const f = (await m.get(key, { type: "json" })) || { n: 0, t: 0 };
  if (f.n >= 5 && Date.now() - f.t < 5 * 60e3) return json({ ok: false, error: "locked" }, 429);
  if (!(await checkLogin(b.id || "", b.password || ""))) {
    const n = Date.now() - f.t < 5 * 60e3 ? f.n + 1 : 1;
    await m.setJSON(key, { n, t: Date.now() });
    return json({ ok: false, error: "wrong" }, 401);
  }
  await m.delete(key);
  return json({ ok: true, token: await makeToken(12) });
};

export const config = { path: "/api/admin-login" };
