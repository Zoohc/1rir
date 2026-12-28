// 친구용 저장소. 로그인이 없다. 기기가 만든 32자 열쇠의 해시가 곧 주인이고, 주인마다 자기 기록만 읽고 쓴다.
const ALLOW = ["https://zoohc.github.io", "http://localhost:5199"], MOST = 50, ROWS = 20000;
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
export default {
  async fetch(req, env) {
    const from = req.headers.get("Origin"), cors = { "Access-Control-Allow-Origin": ALLOW.includes(from) ? from : ALLOW[0], "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Max-Age": "86400", "Vary": "Origin", "Cache-Control": "no-store" };
    const say = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return say({ ok: true });
    const key = (req.headers.get("Authorization") || "").replace(/^Bearer /, ""); if (!/^[A-Za-z0-9]{32}$/.test(key)) return say({ error: "key" }, 401);
    try {
      const me = await sha(key), q = new URL(req.url).searchParams, since = Math.max(0, parseInt(q.get("since") || "0", 10) || 0), after = q.get("after"), text = await req.text();
      if (text.length > 1500000) return say({ error: "size" }, 413);
      if (text.length > 2) {
        // 무료 한도를 남이 써 버리지 못하게 사람 수와 한 사람의 줄 수를 막는다
        await env.DB.prepare("INSERT INTO own (id, since) SELECT ?1, ?2 WHERE (SELECT count(*) FROM own) < ?3 ON CONFLICT (id) DO NOTHING").bind(me, new Date().toISOString().slice(0, 16), MOST).run();
        if (!(await env.DB.prepare("SELECT 1 FROM own WHERE id = ?1 AND (SELECT count(*) FROM rec WHERE own = ?1) < ?2").bind(me, ROWS).first())) return say({ error: "full" }, 507);
        await env.DB.prepare(`INSERT INTO rec (own, id, body, mod, gone, seq)
          SELECT ?2, value->>'id', value->>'body', value->>'mod', coalesce(value->>'gone', 0), (SELECT coalesce(max(seq), 0) + 1 FROM rec WHERE own = ?2) FROM json_each(?1) WHERE true
          ON CONFLICT (own, id) DO UPDATE SET body = excluded.body, mod = excluded.mod, gone = excluded.gone, seq = excluded.seq WHERE excluded.mod > rec.mod`).bind(text, me).run();
      }
      const { results } = await env.DB.prepare("SELECT id, body, mod, gone, seq FROM rec WHERE own = ?3 AND (seq > ?1 OR (seq = ?1 AND ?2 IS NOT NULL AND id > ?2)) ORDER BY seq, id LIMIT 400").bind(since, after, me).all(), end = results[results.length - 1];
      return say({ rows: results, seq: end ? end.seq : since, more: results.length === 400 ? end.id : null });
    } catch (e) { console.error(e); return say({ error: "server" }, 500); }
  },
};
