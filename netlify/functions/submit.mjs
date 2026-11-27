import { subs, meta, json } from "../lib/common.mjs";

const MAX = 200 * 1024;
const cut = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  const raw = await req.text();
  if (Buffer.byteLength(raw) > MAX) return json({ ok: false, error: "too_large" }, 413);
  let b;
  try { b = JSON.parse(raw); } catch { return json({ ok: false, error: "bad_json" }, 400); }
  if (!b || !["student", "mentor"].includes(b.kind) || !UUID.test(b.clientId || ""))
    return json({ ok: false, error: "bad_request" }, 400);
  const st = b.student || {};
  const student = { name: cut(st.name, 20).trim(), univ: cut(st.univ, 30).trim(), team: cut(st.team, 30).trim() };
  if (b.kind === "student" && (student.name.length < 2 || !student.univ))
    return json({ ok: false, error: "student_required" }, 400);

  const m = meta(), rk = "rl/" + b.clientId + "/" + b.kind;
  const last = await m.get(rk);
  if (last && Date.now() - Number(last) < 10000) return json({ ok: false, error: "too_fast" }, 429);
  await m.set(rk, String(Date.now()));

  const serverTime = new Date().toISOString();
  const id = serverTime.replace(/[:.]/g, "-") + "_" + Math.random().toString(36).slice(2, 8);
  const rec = { ...b, student, id, serverTime, title: cut(b.title, 200), ideaOne: cut(b.ideaOne, 500) };
  await subs().setJSON("sub/" + id, rec);
  return json({ ok: true, id, serverTime });
};

export const config = { path: "/api/submit" };
