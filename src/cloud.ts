// 내 Cloudflare D1 과 맞추기. 세트를 누를 때마다 바뀐 줄만 올리고, 켤 때와 다시 볼 때 내려받는다.
// 인터넷이 없으면 이 기기에 두었다가 연결되면 올린다. 열쇠는 이 기기에만 있고 서버에는 해시만 있다.
import { useSyncExternalStore } from "react";
import * as S from "./store";
import type { Session } from "./coach";

export type Cloud = "off" | "on" | "busy" | "wait" | "key";
interface Mark { since: number; sig: Record<string, string>; first?: boolean }
interface Row { id: string; body: string | null; mod: number; gone: number; seq?: number }
const KEY = "1rir-key", MARK = "1rir-mark", SETUP = "@setup", NOW = "@active";
let at: Cloud = "off"; const subs = new Set<() => void>(), say = (c: Cloud) => { if (c !== at) { at = c; subs.forEach((f) => f()); } };
export const useCloud = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => at);
/** 연결 글: 1RIRDB + 주소의 계정 이름 + Z9 + 열쇠. 글자와 숫자뿐이라 복사해도 망가지지 않는다 */
const code = (t: string) => { const m = t.replace(/\s+/g, "").match(/1RIRDB([a-z0-9]+(?:Z8[a-z0-9]+)*)Z9([A-Za-z0-9]{32})/); return m ? { url: /^localhost/.test(m[1]) ? "http://localhost:8787/" : `https://one-rir.${m[1].replace(/Z8/g, "-")}.workers.dev/`, key: m[2], text: m[0] } : null; };
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* 가득 참 */ } };
export const linkText = () => { const t = get(KEY); return t && `${location.origin}${import.meta.env.BASE_URL}#k=${t}`; };
const mark = (): Mark => { try { return JSON.parse(get(MARK) ?? "") as Mark; } catch { return { since: 0, sig: {}, first: true }; } };
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length.toString(36); };

export const isLink = (t: string) => !!code(t);
/** 이미 이 글로 연결돼 있나 */
export const same = (t: string) => !!code(t) && code(t)!.text === get(KEY);
/** 아이폰 사파리. 여기서 홈 화면에 추가하면 앱은 저장 공간이 따로라, 연결을 주소에 실어 보낸다 */
export const inSafari = /iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator as { standalone?: boolean }).standalone && !matchMedia("(display-mode: standalone)").matches;
export const carry = () => { const l = linkText(); if (!inSafari || !l) return; document.querySelector("link[rel=manifest]")?.remove(); history.replaceState(null, "", l); };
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
    if (r.id === SETUP) { if (clean && r.body) setup = JSON.parse(r.body); }
    else if (r.id === NOW) { if (r.body && (k.first ? !S.get().active : clean)) act = JSON.parse(r.body); }
    else if (r.gone) gone.push(r.id);
    else if (r.body && own !== null) { const far = JSON.parse(r.body) as Session, mine = own ? (JSON.parse(own) as Session) : null; if (mine && own !== r.body && (mine.mod ?? 0) > (far.mod ?? 0)) { k.sig[r.id] = ""; continue; } if (clean) ss.push(far); }
    k.sig[r.id] = hash(r.body ?? "");
  }
  const st = S.get(), dead = new Set([...(st.gone ?? []), ...gone]), by = new Map(st.sessions.map((s) => [s.id, s])); for (const s of ss) by.set(s.id, s);
  S.set(() => ({ ...(setup ?? {}), ...(act !== undefined ? { active: act } : {}), gone: [...dead], sessions: [...by.values()].filter((s) => !dead.has(s.id)).sort((a, b) => a.start - b.start) }));
}
async function call(send: Row[], since: number, last = false): Promise<{ rows: Row[]; seq: number }> {
  const c = code(get(KEY) ?? "")!, body = send.length ? JSON.stringify(send) : "";
  const r = await fetch(`${c.url}?since=${since}`, { method: "POST", headers: { Authorization: `Bearer ${c.key}` }, body, keepalive: last && body.length < 6e4, signal: last ? undefined : AbortSignal.timeout(20000) });
  if (r.status === 401) throw Error("key"); if (!r.ok) throw Error("server " + r.status); return r.json();
}
let run: Promise<unknown> = Promise.resolve(), retry = 0, t = 0;
const sync = (pull: boolean) => (run = run.then(async () => {
  if (!code(get(KEY) ?? "")) return; const k = mark(); clearTimeout(retry);
  try {
    if (pull || k.first) { say("busy"); const g = await call([], k.since); take(g.rows, k); k.since = g.seq; delete k.first; put(MARK, JSON.stringify(k)); }
    const now = Date.now(), out: Row[] = []; for (const [id, body] of rows(S.get())) if (k.sig[id] !== hash(body ?? "")) out.push({ id, body, mod: now, gone: body === null ? 1 : 0 });
    for (let i = 0, n = 0; i < out.length; i = n) { let size = 0; for (n = i; n < out.length && (n === i || size + (out[n].body?.length ?? 0) < 4e5); n++) size += out[n].body?.length ?? 0; const part = out.slice(i, n); say("busy"); const g = await call(part, k.since); for (const r of part) k.sig[r.id] = hash(r.body ?? ""); take(g.rows.filter((r) => !part.some((p) => p.id === r.id && p.mod === r.mod)), k); k.since = g.seq; put(MARK, JSON.stringify(k)); }
    say("on");
  } catch (e) { const m = (e as Error).message; say(m === "key" ? "key" : "wait"); if (m !== "key") retry = window.setTimeout(() => sync(true), 30000); }
}));
/** 연결 글이면 연결하고 true. 틀린 열쇠면 false, 연결 글이 아니면 null */
export async function join(text: string): Promise<boolean | null> {
  const c = code(text); if (!c) return null; const old = get(KEY); if (old !== c.text) { put(KEY, c.text); try { localStorage.removeItem(MARK); } catch { /* 없음 */ } }
  await sync(true); if ((at as Cloud) === "key") { if (old) put(KEY, old); else localStorage.removeItem(KEY); say("off"); return false; } return true;
}
export function start() {
  let last = S.get(); S.watch(() => { if (S.get() === last) return; last = S.get(); clearTimeout(t); t = window.setTimeout(() => { t = 0; sync(false); }, 800); });
  if (get(KEY)) { carry(); say("busy"); sync(true); }
  addEventListener("online", () => sync(true));
  document.addEventListener("visibilitychange", () => { if (!get(KEY)) return; if (document.visibilityState === "visible") sync(true); else if (t) { clearTimeout(t); t = 0; sync(false); } });
}
export const again = () => sync(true);
