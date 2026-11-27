import { subs, json, verifyToken } from "../lib/common.mjs";

export default async (req) => {
  if (!(await verifyToken(req))) return json({ ok: false, error: "unauthorized" }, 401);
  const s = subs();
  if (req.method === "POST") {
    let b = {};
    try { b = await req.json(); } catch {}
    if (b.action === "delete" && /^[\w-]+$/.test(b.id || "")) { await s.delete("sub/" + b.id); return json({ ok: true }); }
    return json({ ok: false, error: "bad_request" }, 400);
  }
  if (req.method !== "GET") return json({ ok: false, error: "method" }, 405);
  const since = new URL(req.url).searchParams.get("since") || "";
  const sinceKey = since ? "sub/" + since.replace(/[:.]/g, "-") : "";
  const { blobs } = await s.list({ prefix: "sub/" });
  const keys = blobs.map((x) => x.key).filter((k) => !sinceKey || k > sinceKey);
  const items = (await Promise.all(keys.map((k) => s.get(k, { type: "json" })))).filter(Boolean);
  items.sort((a, b) => (a.serverTime < b.serverTime ? 1 : -1));
  return json({ ok: true, items, now: new Date().toISOString() });
};

export const config = { path: "/api/admin-list" };
