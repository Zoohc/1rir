// 기록을 짧은 글 하나로. 주소 뒤(#r=)에 붙이거나 복사해서 붙여넣는다. 주소의 # 뒤는 서버로 가지 않는다.
import type { Kind, Session } from "./coach";
type Row = [string, number, number, string, 0 | 1, [string, ...(string | number)[]][]];
const pipe = async (b: Uint8Array, s: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
const sum = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(36); };
export async function pack(ss: Session[]): Promise<string> {
  const rows = ss.map((s): Row => [s.id, Math.round(s.start / 6e4), Math.round(((s.end ?? s.start) - s.start) / 6e4), s.name, s.ref ? 1 : 0, s.ex.map((x) => { const o: [string, ...(string | number)[]] = [x.ex]; let last = "", at = 0; for (const q of x.sets) { const k = `${q.kind}${q.kg ?? 0}x${q.reps ?? 0}${s.ref ? "" : "r" + q.rir}`; if (k === last) (o[at] as number)++; else { o.push(k, 1); at = o.length - 1; last = k; } } return o; })]);
  const j = JSON.stringify(rows), z = await pipe(new TextEncoder().encode(j), new CompressionStream("deflate-raw")); let b = ""; for (const c of z) b += String.fromCharCode(c);
  return `${sum(j)}.${btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}
/** 글 어디에 섞여 있어도 찾는다. 없으면 null, 잘렸으면 오류 */
export async function unpack(text: string): Promise<Session[] | null> {
  const m = text.replace(/\s+/g, "").match(/(?:#r=)?([0-9a-z]{4,8})\.([A-Za-z0-9_-]{200,})/); if (!m) return null;
  const b = atob(m[2].replace(/-/g, "+").replace(/_/g, "/")), j = new TextDecoder().decode(await pipe(Uint8Array.from(b, (c) => c.charCodeAt(0)), new DecompressionStream("deflate-raw"))); if (sum(j) !== m[1]) throw Error("잘린 글");
  return (JSON.parse(j) as Row[]).map(([id, a, n, name, ref, ex]) => ({ id, day: "", name, start: a * 6e4, end: (a + n) * 6e4, cond: 3, sore: [], ...(ref ? { ref: true } : {}), ex: ex.map(([e, ...q], i) => { const sets: Session["ex"][0]["sets"] = []; for (let k = 0; k < q.length; k += 2) { const t = String(q[k]).match(/^(.)([\d.]+)x(\d+)(?:r(\d+))?$/)!; for (let c = 0; c < +q[k + 1]; c++) sets.push({ kind: t[1] as Kind, kg: +t[2], reps: +t[3], rir: +(t[4] ?? 1), done: true, lo: 0, hi: 0 }); } return { uid: `${e}_${a.toString(36)}${i}`, ex: e, sets }; }) }));
}
