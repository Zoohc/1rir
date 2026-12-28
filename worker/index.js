// 1RIR 저장소. 기록 하나가 한 줄. 열쇠의 해시만 DB 에 있고, 열쇠를 아는 기기만 읽고 쓴다.
const ALLOW = ["https://zoohc.github.io", "http://localhost:5199"];
export default {
  async fetch(req, env) {
    const from = req.headers.get("Origin"), cors = { "Access-Control-Allow-Origin": ALLOW.includes(from) ? from : ALLOW[0], "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "POST", "Access-Control-Max-Age": "86400", "Vary": "Origin", "Cache-Control": "no-store" };
    const say = (body, status = 200) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return say({ error: "method" }, 405);
    const key = (req.headers.get("Authorization") || "").replace(/^Bearer /, ""); if (key.length < 20) return say({ error: "key" }, 401);
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)))].map((b) => b.toString(16).padStart(2, "0")).join("");
    try {
      if (!(await env.DB.prepare("SELECT 1 FROM door WHERE hash = ?1").bind(hash).first())) return say({ error: "key" }, 401);
      const since = Math.max(0, parseInt(new URL(req.url).searchParams.get("since") || "0", 10) || 0), text = await req.text();
      if (text.length > 1500000) return say({ error: "size" }, 413);
      // rows: [{id, body, mod, gone}] 나중에 고친 쪽이 남는다
      if (text.length > 2) await env.DB.prepare(`INSERT INTO rec (id, body, mod, gone, seq)
        SELECT value->>'id', value->>'body', value->>'mod', coalesce(value->>'gone', 0), (SELECT coalesce(max(seq), 0) + 1 FROM rec) FROM json_each(?1) WHERE true
        ON CONFLICT (id) DO UPDATE SET body = excluded.body, mod = excluded.mod, gone = excluded.gone, seq = excluded.seq WHERE excluded.mod > rec.mod`).bind(text).run();
      const { results } = await env.DB.prepare("SELECT id, body, mod, gone, seq FROM rec WHERE seq > ?1 ORDER BY seq").bind(since).all();
      return say({ rows: results, seq: results.length ? results[results.length - 1].seq : since });
    } catch (e) { console.error(e); return say({ error: "server" }, 500); }
  },
};
