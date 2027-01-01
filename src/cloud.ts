// 내 Cloudflare D1 과 맞추기. 세트를 누를 때마다 바뀐 줄만 올리고, 켤 때와 다시 볼 때 내려받는다.
// 인터넷이 없으면 이 기기에 두었다가 연결되면 올린다. 열쇠는 이 기기에만 있고 서버에는 해시만 있다.
import { useSyncExternalStore } from "react";
import { MATE, NS, WORKER } from "./site";
import * as S from "./store";
import type { Session } from "./coach";

export type Cloud = "off" | "on" | "busy" | "wait" | "key";
interface Mark { since: number; sig: Record<string, string>; first?: boolean }
interface Row { id: string; body: string | null; mod: number; gone: number; seq?: number }
const KEY = `${NS}-key`, MARK = `${NS}-mark`, SETUP = "@setup", NOW = "@active";
let at: Cloud = (() => { try { return MATE || localStorage.getItem(`${NS}-key`) ? "busy" : "off"; } catch { return "off"; } })(); const subs = new Set<() => void>(), say = (c: Cloud) => { if (c !== at) { at = c; subs.forEach((f) => f()); } };
export const useCloud = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => at);
/** 연결 글: 1RIRDB + 주소의 계정 이름 + Z9 + 열쇠. 글자와 숫자뿐이라 복사해도 망가지지 않는다 */
const code = (t: string) => { const m = t.replace(/\s+/g, "").match(/1RIRDB([a-z0-9]+(?:Z8[a-z0-9]+)*)Z9([A-Za-z0-9]{32})/); return m ? { url: /^localhost/.test(m[1]) ? "http://localhost:8787/" : `https://${WORKER}.${m[1].replace(/Z8/g, "-")}.workers.dev/`, key: m[2], text: m[0] } : null; };
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* 가득 참 */ } };
export const linkText = () => { const t = get(KEY); return t && `${location.origin}${import.meta.env.BASE_URL}#k=${t}`; };
const mark = (): Mark => { try { return JSON.parse(get(MARK) ?? "") as Mark; } catch { return { since: 0, sig: {}, first: true }; } };
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length.toString(36); };

export const isLink = (t: string) => !!code(t);
/** 이미 이 글로 연결돼 있나 */
export const same = (t: string) => !!code(t) && code(t)!.text === get(KEY);
/** 이 앱이 쓰는 저장 프로그램의 계정 이름 */
const HOME = import.meta.env.VITE_HOME ?? "jakejoo112", base = () => code(`1RIRDB${HOME.replace(/-/g, "Z8")}Z9${"0".repeat(32)}`)!.url;
/** 사람 확인 위젯의 공개 번호. 서버에 닿지 않으면 오류 */
export const site = async (): Promise<string | null> => { const r = await fetch(base(), { signal: AbortSignal.timeout(15000) }); return r.ok ? ((await r.json()) as { site: string | null }).site : null; };
export type Entry = "ok" | "pass" | "human" | "net";
/** 비밀번호는 이 기기에서 바로 풀 수 없는 값으로 바꿔 보내고, 어디에도 저장하지 않는다. 맞으면 이 기기만의 열쇠를 받는다 */
export async function login(id: string, pass: string, human: string | null): Promise<Entry> {
  id = id.trim().toLowerCase(); pass = pass.trim(); if (!id || !pass) return "pass"; const e = new TextEncoder();
  const raw = await crypto.subtle.importKey("raw", e.encode(pass), "PBKDF2", false, ["deriveBits"]), b = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: e.encode("1rir:" + id), iterations: 300000 }, raw, 256));
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", tag = `1RIRDB${HOME.replace(/-/g, "Z8")}Z9`; let key = [...b].map((x) => A[x % 62]).join("");
  if (human !== null) { let r: Response; try { r = await fetch(base() + "login", { method: "POST", body: JSON.stringify({ id, key, human }), signal: AbortSignal.timeout(20000) }); } catch { return "net"; }
    const j = (await r.json().catch(() => ({}))) as { key?: string; error?: string }; if (!j.key) return j.error === "pass" ? "pass" : j.error === "human" ? "human" : "net"; key = j.key; }
  const ok = await join(tag + key); return ok ? (reached() ? "ok" : "net") : "pass";
}
/** 지금 상태를 줄로 */
const rows = (st: S.State): Map<string, string | null> => {
  const m = new Map<string, string | null>(st.sessions.map((s) => [s.id, JSON.stringify(s)]));
  for (const id of st.gone ?? []) m.set(id, null);
  m.set(SETUP, JSON.stringify({ routine: st.routine, custom: st.custom, ban: st.ban, settings: st.settings, deload: st.deload, sets: st.sets })); m.set(NOW, JSON.stringify(st.active)); return m;
};
function take(got: Row[], k: Mark) {
  if (!got.length) return; const mine = rows(S.get()), ss: Session[] = [], gone: string[] = []; let setup: Partial<S.State> | null = null, act: Session | null | undefined;
  for (const r of got) {
    const own = mine.get(r.id), clean = k.first || own === undefined || hash(own ?? "") === k.sig[r.id];
    if (r.id === SETUP) { if (clean && r.body) { const q = JSON.parse(r.body) as S.State; setup = S.upgrade({ ...q, routine: S.whole(q.routine) }); } }
    else if (r.id === NOW) { if (r.body && (k.first ? !S.get().active : clean)) act = JSON.parse(r.body); }
    else if (r.gone) gone.push(r.id);
    else if (r.body && own !== null) { const far = JSON.parse(r.body) as Session, mine = own ? (JSON.parse(own) as Session) : null; if (mine && own !== r.body && (mine.mod ?? 0) > (far.mod ?? 0)) { k.sig[r.id] = ""; continue; } if (clean) ss.push(far); }
    k.sig[r.id] = hash(r.body ?? "");
  }
  // 처음 붙을 때: 이 브라우저에 따로 들어와 있던 같은 날 같은 운동은 DB 쪽 하나만 남긴다
  if (k.first) { const same = (s: Session) => s.start + s.ex.map((x) => x.ex + x.sets.map((q) => `${q.kg}x${q.reps}`).join()).join(), far = new Map(ss.map((s) => [same(s), s.id])), twin = new Set(S.get().sessions.filter((s) => { const id = far.get(same(s)); return id && id !== s.id; }).map((s) => s.id)); if (twin.size) S.set((s) => ({ sessions: s.sessions.filter((z) => !twin.has(z.id)) })); }
  const st = S.get(), dead = new Set([...(st.gone ?? []), ...gone]), by = new Map(st.sessions.map((s) => [s.id, s])); for (const s of ss) by.set(s.id, s);
  S.set(() => ({ ...(setup ?? {}), ...(act !== undefined ? { active: act } : {}), gone: [...dead], sessions: [...by.values()].filter((s) => !dead.has(s.id)).sort((a, b) => a.start - b.start) }));
}
async function call(send: Row[], since: number, last = false): Promise<{ rows: Row[]; seq: number }> {
  const c = code(get(KEY) ?? "")!, body = send.length ? JSON.stringify(send) : "";
  const r = await fetch(`${c.url}?since=${since}`, { method: "POST", headers: { Authorization: `Bearer ${c.key}` }, body, keepalive: last && body.length < 6e4, signal: last ? undefined : AbortSignal.timeout(20000) });
  if (r.status === 401) throw Error("key"); if (!r.ok) throw Error("server " + r.status); const j = (await r.json()) as { rows: Row[]; seq: number; more?: string | null };
  for (let n = j.more; n; ) { const q = await fetch(`${c.url}?since=${j.seq}&after=${encodeURIComponent(n)}`, { method: "POST", headers: { Authorization: `Bearer ${c.key}` }, signal: AbortSignal.timeout(20000) }); if (!q.ok) throw Error("server " + q.status); const m = (await q.json()) as typeof j; j.rows.push(...m.rows); j.seq = m.seq; n = m.more; }
  return j;
}
let run: Promise<unknown> = Promise.resolve(), retry = 0, t = 0;
const forget = () => { try { localStorage.removeItem(KEY); localStorage.removeItem(MARK); } catch { /* 없음 */ } };
const sync = (pull: boolean) => (run = run.then(async () => {
  if (!code(get(KEY) ?? "")) return; const k = mark(); clearTimeout(retry);
  // 받았다고 적혀 있는데 이 기기에 없는 기록이 있으면 처음부터 다시 받는다
  if (!k.first) { const have = rows(S.get()), lost = Object.keys(k.sig).filter((id) => !have.has(id)); if (lost.length) { for (const id of lost) delete k.sig[id]; k.since = 0; pull = true; } }
  try {
    if (pull || k.first) { say("busy"); const g = await call([], k.since); take(g.rows, k); k.since = g.seq; delete k.first; put(MARK, JSON.stringify(k)); }
    const now = Date.now(), out: Row[] = []; for (const [id, body] of rows(S.get())) if (k.sig[id] !== hash(body ?? "")) out.push({ id, body, mod: now, gone: body === null ? 1 : 0 });
    for (let i = 0, n = 0; i < out.length; i = n) { let size = 0; for (n = i; n < out.length && (n === i || size + (out[n].body?.length ?? 0) < 4e5); n++) size += out[n].body?.length ?? 0; const part = out.slice(i, n); say("busy"); const g = await call(part, k.since); for (const r of part) k.sig[r.id] = hash(r.body ?? ""); take(g.rows.filter((r) => !part.some((p) => p.id === r.id && p.mod === r.mod)), k); k.since = g.seq; put(MARK, JSON.stringify(k)); }
    say("on");
  } catch (e) { const m = (e as Error).message;
    // 끊긴 열쇠는 버린다. 남겨 두면 다시 붙어 보느라 로그인 창이 계속 새로 그려진다. 기록은 그대로 둔다
    if (m === "key") forget(); say(m === "key" ? "key" : "wait"); if (m !== "key") retry = window.setTimeout(() => sync(true), 30000); }
}));
/** 연결됐는지, 서버에 닿지 못했는지 */
export const reached = () => at === "on";
/** 연결 글이면 연결하고 true. 틀린 열쇠면 false, 연결 글이 아니면 null */
export async function join(text: string): Promise<boolean | null> {
  const c = code(text); if (!c) return null; const old = get(KEY); if (old !== c.text) { put(KEY, c.text); try { localStorage.removeItem(MARK); } catch { /* 없음 */ } }
  await sync(true); if ((at as Cloud) === "key") { if (old && old !== c.text) put(KEY, old); say(get(KEY) ? "wait" : "off"); if (get(KEY)) sync(true); return false; } return true;
}
/** 다 올렸는지 확인한 뒤 이 기기에서 열쇠와 기록을 지운다. 아직 못 올린 것이 있으면 false */
export async function logout(clear: () => Promise<void>): Promise<boolean> {
  clearTimeout(t); t = 0; await sync(true); if ((at as Cloud) !== "on") return false; const k = mark(); for (const [id, body] of rows(S.get())) if (k.sig[id] !== hash(body ?? "")) return false;
  forget(); await clear(); S.reset(); say("off"); return true;
}
export function start() {
  let last = S.get(); S.watch(() => { if (S.get() === last) return; last = S.get(); clearTimeout(t); t = window.setTimeout(() => { t = 0; sync(false); }, 800); });
  // 친구 판은 로그인이 없다. 처음 열 때 이 기기만의 열쇠를 만들고, 서버는 열쇠마다 기록을 따로 둔다
  if (MATE && !get(KEY)) { const A = "ABCDEFGHIJKLMNOPQRSTUVWXYabcdefghijklmnopqrstuvwxyz0123456789", b: string[] = []; while (b.length < 32) for (const x of crypto.getRandomValues(new Uint8Array(48))) if (x < 244 && b.length < 32) b.push(A[x % 61]); put(KEY, `1RIRDB${HOME.replace(/-/g, "Z8")}Z9${b.join("")}`); }
  if (get(KEY)) { say("busy"); sync(true); }
  addEventListener("online", () => sync(true));
  document.addEventListener("visibilitychange", () => { if (!get(KEY)) return; if (document.visibilityState === "visible") sync(true); else if (t) { clearTimeout(t); t = 0; sync(false); } });
}
export const again = () => sync(true);
