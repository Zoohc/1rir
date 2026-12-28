// 1RIR 저장소. 기록 하나가 한 줄. 열쇠의 해시만 DB 에 있고, 열쇠를 아는 기기만 읽고 쓴다.
const ALLOW = ["https://zoohc.github.io", "http://localhost:5199"];
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
/** 로그인: 사람 확인(Turnstile)을 통과해야 비밀번호를 본다. 맞으면 이 기기만의 새 열쇠를 준다 */
async function login(req, env, say) {
  try {
    const { id, key, human } = await req.json().catch(() => ({}));
    if (typeof id !== "string" || typeof key !== "string" || key.length !== 32) return say({ error: "pass" }, 401);
    if (!env.TURNSTILE) return say({ error: "setup" }, 503);
    if (typeof human !== "string" || !human || human.length > 2048) return say({ error: "human" }, 403);
    const v = await (await fetch(env.VERIFY || "https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret: env.TURNSTILE, response: human, remoteip: req.headers.get("CF-Connecting-IP") || undefined }) })).json();
    if (!v.success || !ALLOW.some((a) => new URL(a).hostname === v.hostname)) return say({ error: "human" }, 403);
    // CLAIM 으로 올린 곳은 맨 처음 들어온 사람이 정한 아이디와 비밀번호가 계정이 된다. 그 뒤로는 새 계정을 받지 않는다
    if (env.CLAIM && /^[^\s]{1,40}$/.test(id)) await env.DB.prepare("INSERT INTO who (id, hash) SELECT ?1, ?2 WHERE NOT EXISTS (SELECT 1 FROM who)").bind(id, await sha(key)).run();
    if (!(await env.DB.prepare("SELECT 1 FROM who WHERE id = ?1 AND hash = ?2").bind(id, await sha(key)).first())) return say({ error: "pass" }, 401);
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYabcdefghijklmnopqrstuvwxyz0123456789", b = []; while (b.length < 32) for (const x of crypto.getRandomValues(new Uint8Array(48))) if (x < 244 && b.length < 32) b.push(A[x % 61]);
    const mine = b.join(""); await env.DB.prepare("INSERT INTO door (hash, name) VALUES (?1, ?2)").bind(await sha(mine), "device " + new Date().toISOString().slice(0, 16)).run();
    return say({ key: mine });
  } catch (e) { console.error(e); return say({ error: "server" }, 500); }
}
export default {
  async fetch(req, env) {
    const from = req.headers.get("Origin"), cors = { "Access-Control-Allow-Origin": ALLOW.includes(from) ? from : ALLOW[0], "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Max-Age": "86400", "Vary": "Origin", "Cache-Control": "no-store" };
    const say = (body, status = 200) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method === "GET") return say({ site: env.SITE || null, open: !!env.CLAIM && !(await env.DB.prepare("SELECT 1 FROM who LIMIT 1").first()) });
    if (req.method !== "POST") return say({ error: "method" }, 405);
    if (new URL(req.url).pathname === "/login") return login(req, env, say);
    const key = (req.headers.get("Authorization") || "").replace(/^Bearer /, ""); if (key.length < 20) return say({ error: "key" }, 401);
    const hash = await sha(key);
    try {
      if (!(await env.DB.prepare("SELECT 1 FROM door WHERE hash = ?1").bind(hash).first())) return say({ error: "key" }, 401);
      const since = Math.max(0, parseInt(new URL(req.url).searchParams.get("since") || "0", 10) || 0), text = await req.text();
      if (text.length > 1500000) return say({ error: "size" }, 413);
      // rows: [{id, body, mod, gone}] 나중에 고친 쪽이 남는다
      if (text.length > 2) await env.DB.prepare(`INSERT INTO rec (id, body, mod, gone, seq)
        SELECT value->>'id', value->>'body', value->>'mod', coalesce(value->>'gone', 0), (SELECT coalesce(max(seq), 0) + 1 FROM rec) FROM json_each(?1) WHERE true
        ON CONFLICT (id) DO UPDATE SET body = excluded.body, mod = excluded.mod, gone = excluded.gone, seq = excluded.seq WHERE excluded.mod > rec.mod`).bind(text).run();
      // 몇 년 치도 가볍게, 400줄씩 나눠 준다
      const after = new URL(req.url).searchParams.get("after"), { results } = await env.DB.prepare("SELECT id, body, mod, gone, seq FROM rec WHERE seq > ?1 OR (seq = ?1 AND ?2 IS NOT NULL AND id > ?2) ORDER BY seq, id LIMIT 400").bind(since, after).all(), end = results[results.length - 1];
      return say({ rows: results, seq: end ? end.seq : since, more: results.length === 400 ? end.id : null });
    } catch (e) { console.error(e); return say({ error: "server" }, 500); }
  },
};
