import { MATE, NS } from "./site";
import { useSyncExternalStore } from "react";
import { FREE, LIBRARY, LOADS, PART_OF, PARTS, OLD, ROUTINE, newItem, type Day, type Exercise, type Item } from "./data";
import { added, bodyNow, bodyOf, loadOf, weight } from "./body";
import { readDocs, type Doc } from "./legacy";
import { activeMs, e1rm, learning, needDeload, past, plan, range, RIR, round, type Feel, type Kind, type Session, type SetLog } from "./coach";

export interface Settings { theme: "black" | "white"; /** 자극 부위를 색으로 */ tint?: boolean; unit: "kg" | "lb"; rest: { w: number; t: number; m: number }; sound: boolean; remind: { hour: number; min: number }; nick: string; /** 몸무게 kg. body0 은 처음 적은 값으로, 그 전의 기록에 쓴다 */ body?: number; body0?: number }
export interface State { v: 1; routine: Day[]; custom: Exercise[]; sessions: Session[]; active: Session | null; ban: string[]; settings: Settings; deload: boolean; seen: string[]; /** 기본 세트 구성의 판 */ sets?: number; /** 지운 기록. 다른 기기의 파일에서 되살아나지 않게 */ gone?: string[] }
const KEY = NS;
const fresh = (): State => ({ v: 1, sets: 3, routine: ROUTINE(), custom: [], sessions: [], active: null, ban: MATE ? [] : ["leg_extension"], deload: false, seen: [], settings: { theme: "black", unit: "kg", rest: { w: 60, t: 120, m: 90 }, sound: true, remind: { hour: 19, min: 0 }, nick: "" } });
/** 손대지 않은 옛 기본 세트만 새 기준으로 */
/** 3판: 옛 기본 루틴에서 온 자리는 세트만 새 기준으로 줄이고, 바꿔 넣은 종목은 그대로 둔다. 세트 수를 고치거나 종목을 더한 날은 건드리지 않는다 */
const slim = (r: Day[]): Day[] => {
  const base = ROUTINE(), slot = (i: Item) => i.uid.replace(/_[a-z0-9]+$/, ""), sig = (i: Item) => `${slot(i)} ${i.w}${i.t}${i.m}`, pure = (d?: Day) => !!d && !!OLD[d.id] && d.items.map(sig).join() === OLD[d.id];
  // 팔을 옮기므로 상체와 하체가 둘 다 기본일 때만 함께 바꾼다
  const ok = (id: string) => pure(r.find((d) => d.id === id)), go = new Set([["ua", "la"], ["ub", "lb"]].filter(([a, b]) => ok(a) && ok(b)).flat()), had = new Map(r.filter((d) => go.has(d.id)).flatMap((d) => d.items.map((i) => [`${d.id[1]}${slot(i)}`, i] as const)));
  return r.map((d) => { const b = go.has(d.id) && base.find((q) => q.id === d.id); return b ? { ...d, items: b.items.map((i) => { const mine = had.get(`${d.id[1]}${i.ex}`); return mine ? { ...i, uid: mine.uid, ex: mine.ex } : i; }) } : d; });
};
export const upgrade = (s: State): State => {
  if (s.sets === 3) return s; if (s.sets === 2) return { ...s, sets: 3, routine: slim(s.routine), custom: (s.custom ?? []).map((e) => (e.load !== "dumbbell" && e.step % 5 === 2.5 ? { ...e, step: 5 } : e)) }; // 원판 5kg 단위
  const old: Record<string, [string, Partial<Item>]> = { machine_press: ["2,1,2", { w: 1 }], smith_ohp: ["2,1,1", { w: 1 }], rdl: ["2,1,2", { m: 1 }] };
  return upgrade({ ...s, sets: 2, routine: s.routine.map((d) => ({ ...d, items: d.items.map((i) => { const o = old[i.ex]; return o && `${i.w},${i.t},${i.m}` === o[0] ? { ...i, ...o[1] } : i; }) })) });
};
// localStorage 는 5MB 쯤에서 가득 찬다. 넘치면 최근 300번만 두고, 전체는 disk.ts 가 IndexedDB 에 쓴다
let cut = false, over = false; interface Kept extends State { part?: boolean }
const save = () => { const put = (s: Kept) => localStorage.setItem(KEY, JSON.stringify(s)); if (!over) try { put(cut ? { ...state, part: true } : state); return; } catch { over = true; } try { put({ ...state, sessions: state.sessions.slice(-300), part: true }); } catch { /* 저장소를 못 쓰는 환경 */ } };
/** 켤 때 최근 것만 읽혔는지. 그러면 전체를 IndexedDB 에서 채워야 한다 */
export const isCut = () => cut;
export const fill = (all: Session[] | undefined) => { cut = false; const have = new Set(state.sessions.map((s) => s.id)), more = (all ?? []).filter((s) => !have.has(s.id) && !state.gone?.includes(s.id)); if (more.length) { over = true; set(() => ({ sessions: [...more, ...state.sessions].sort((a, b) => a.start - b.start) })); } };
/** 기본 루틴이 빠져 있으면 제자리에 되살린다 */
export const whole = (r: Day[]): Day[] => { const base = ROUTINE(), lost = base.filter((b) => !r.some((d) => d.id === b.id)); if (!lost.length) return r; const at = (d: Day) => base.findIndex((b) => b.id === d.id), mine = r.filter((d) => at(d) < 0); return [...r.filter((d) => at(d) >= 0), ...lost].sort((a, b) => at(a) - at(b)).concat(mine); };
const load = (): State => {
  try { const raw = localStorage.getItem(KEY); if (raw) { const { part, ...s } = JSON.parse(raw) as Kept; cut = !!part; const f = fresh(); return upgrade({ ...f, ...s, routine: whole(s.routine ?? f.routine), sets: s.sets, settings: { ...f.settings, ...s.settings } }); } } catch { /* 저장소를 못 쓰는 환경 */ }
  return fresh();
};
const sync = (s: State) => { weight.lb = s.settings.unit === "lb"; weight.now = s.settings.body ?? 0; weight.first = s.settings.body0 ?? weight.now; return s; };
let state = sync(load());
const subs = new Set<() => void>();
export const get = () => state;
export const set = (f: (s: State) => Partial<State>) => {
  state = sync({ ...state, ...f(state) });
  save();
  subs.forEach((g) => g());
};
/** 이 기기를 처음 상태로. 화면 설정만 남긴다 */
export const reset = () => { cut = over = false; const { theme, tint, unit } = state.settings, f = fresh(); set(() => ({ ...f, gone: [], settings: { ...f.settings, theme, tint, unit } })); };
export const watch = (f: () => void) => { subs.add(f); };
export const use = <T,>(pick: (s: State) => T): T => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => pick(state));

export const find = (id: string, s = state): Exercise | undefined => LIBRARY.find((e) => e.id === id) ?? s.custom.find((e) => e.id === id);
export const all = (s = state) => [...s.custom, ...LIBRARY];
export const parts = (e: Exercise): Record<string, number> => { const o: Record<string, number> = {}; for (const [m, k] of Object.entries(e.muscles)) { const p = PART_OF[m]; if (p) o[p] = Math.max(o[p] ?? 0, k); } o[e.main] = 1; return o; };

// 단위: 저장은 늘 kg
export const LB = 2.2046226;
export const show = (kg: number, unit = state.settings.unit) => { const v = unit === "lb" ? kg * LB : kg; return String(Math.round(v * 10) / 10); };
export const toKg = (v: number, unit = state.settings.unit) => (unit === "lb" ? v / LB : v);
export const stepOf = (e: Exercise, unit = state.settings.unit) => (unit === "lb" ? Math.max(1, Math.round(e.step * 2)) / LB : e.step);

export const volume = (s: Session, f = find) => s.ex.reduce((sum, x) => sum + volumeOf(x, f), 0);
export const volumeOf = (x: Session["ex"][0], f = find) => x.sets.reduce((a, q) => a + (q.done ? loadOf(x, q.kg) * (q.reps ?? 0) * (f(x.ex)?.mult ?? 1) : 0), 0);

/** 한 종목을 한 줄로: 가장 무거운 세트와 세트 수 */
export const bestText = (x: Session["ex"][0]) => { const q = x.sets.filter((z) => z.done && z.kind !== "w"), l = q.length ? q : x.sets, kg = Math.max(0, ...l.map((z) => added(x, z.kg ?? 0))); return `${kg ? show(kg) + state.settings.unit : "맨몸"} ${l.length}세트`; };

/** 부위별 실패 근접 세트 수 (웜업 제외). 보조 근육은 절반 */
export const hardSets = (ss: Session[]) => {
  const o: Record<string, number> = {};
  for (const s of ss) for (const x of s.ex) { const e = find(x.ex); if (!e) continue; const n = x.sets.filter((q) => q.done && q.kind !== "w").length; for (const [p, k] of Object.entries(parts(e))) if (k >= 0.4) o[p] = (o[p] ?? 0) + n * (k >= 0.75 ? 1 : 0.5); }
  return o;
};

/** 대체 운동: 같은 부위 → 같은 역할(고립/복합) → 같은 구간 순. 못 쓰는 운동은 뺀다 */
export function alternatives(e: Exercise, s = state): { e: Exercise; fit: number }[] {
  const a = parts(e);
  return all(s).filter((x) => x.id !== e.id && !s.ban.includes(x.id)).map((x) => {
    const b = parts(x); const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    let dot = 0, na = 0, nb = 0; for (const k of keys) { dot += (a[k] ?? 0) * (b[k] ?? 0); na += (a[k] ?? 0) ** 2; nb += (b[k] ?? 0) ** 2; }
    let fit = (dot / Math.sqrt(na * nb)) * 0.72;
    // 세부 근육까지 겹치면 (예: 대퇴직근)
    const fine = Object.entries(e.muscles).filter(([m, k]) => k >= 0.9 && (x.muscles[m] ?? 0) >= 0.7).length / Math.max(1, Object.values(e.muscles).filter((k) => k >= 0.9).length);
    fit += fine * 0.13 + (x.kind === e.kind ? 0.1 : 0) + (x.bias === e.bias ? 0.05 : x.bias === "stretch" ? 0.04 : 0);
    return { e: x, fit: x.main === e.main ? fit : fit * 0.55 };
  }).filter((x) => x.fit > 0.5).sort((x, y) => y.fit - x.fit).slice(0, 10);
}

// ── 동작 ────────────────────────────
export const coachingOn = (s = state) => learning(s.sessions) >= 1;
export const doneThisWeek = (s: State, day: string) => s.sessions.some((x) => x.day === day && x.end && x.start >= weekStart());
export const weekStart = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
/** 오늘 할 날: 한 지 가장 오래된 날. 주에 네 번을 못 해도 뒤쪽 루틴이 빠지지 않는다 */
export const today = (s: State): Day => {
  const at = (d: Day) => Math.max(0, ...s.sessions.filter((x) => x.day === d.id && x.end).map((x) => x.start));
  return s.routine.filter((d) => d.items.length).reduce<Day | null>((a, d) => (!a || at(d) < at(a) ? d : a), null) ?? s.routine[0] ?? FREE;
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function begin(day: Day, cond: number, sore: string[]) {
  set((s) => ({ active: { id: uid(), day: day.id, name: day.name, start: Date.now(), cond, sore, ex: day.items.filter((i) => find(i.ex, s)).map((i) => { const e = find(i.ex, s)!; return plan(e, i, s.sessions, { coaching: coachingOn(s), cond, sore: sore.includes(e.main), deload: s.deload }); }) } }));
}
export const edit = (f: (a: Session) => Session) => set((s) => ({ active: s.active && f(s.active) }));
export const editSet = (x: number, i: number, p: Partial<SetLog>) => edit((a) => ({ ...a, ex: a.ex.map((q, k) => (k !== x ? q : { ...q, sets: q.sets.map((z, n) => (n === i ? { ...z, ...p } : z)) })) }));
/** 같은 종류에서 무게가 같거나 빈 다음 세트로 중량을 잇는다 */
export const setKg = (x: number, i: number, kg: number) => edit((a) => ({ ...a, ex: a.ex.map((q, k) => (k !== x ? q : { ...q, sets: q.sets.map((z, n) => (n === i || (n > i && !z.done && z.kind === q.sets[i].kind && (z.kg === null || z.kg === q.sets[i].kg)) ? { ...z, kg } : z)) })) }));
/** 처음 하는 운동: 방금 한 탑세트로 본세트 무게를 잡아 준다 */
export const guessMain = (x: number, kg: number, reps: number, rir: number) => edit((a) => ({ ...a, ex: a.ex.map((q, k) => { if (k !== x) return q; const e = find(q.ex)!, [lo, hi] = range(e, "m"); const to = Math.max(e.load === "body" ? 0 : e.step, round(e1rm(loadOf(q, kg), reps, rir) / (1 + (Math.round((lo + hi) / 2) + 1) / 30) - bodyOf(q), e.step, "down")); return { ...q, sets: q.sets.map((z) => (z.kind !== "m" || z.done ? z : z.kg === null && (z.hint?.kg ?? null) === null ? { ...z, hint: { kg: to, reps: lo } } : q.est && to > 0 && z.kg === z.hint?.kg ? { ...z, kg: to, hint: { kg: to, reps: lo } } : z)) }; }) }));
/** 세트 체크. 앞 세트부터 지난 시간에서 드는 시간(한 번에 4초)을 빼 실제 휴식으로 적는다. 몰아서 누르거나 자리를 비운 것은 적지 않는다 */
export const check = (x: number, i: number, kg: number, reps: number) => edit((a) => ({ ...a, ex: a.ex.map((q, k) => { if (k !== x) return q; const at = Date.now(), prev = q.sets.filter((z, n) => n !== i && z.done && z.at).sort((p, r) => r.at! - p.at!)[0], gap = prev ? Math.round((at - prev.at!) / 1000 - reps * 4) : 0;
  return { ...q, ...(bodyNow(q.ex) ? { bw: bodyNow(q.ex) } : {}), sets: q.sets.map((z, n) => { if (n !== i) return z; const { gap: _, due: __, ...r } = z; return { ...r, done: true, kg, reps, at, ...(prev && gap >= 15 && gap <= 1200 ? { gap, due: state.settings.rest[prev.kind] } : {}) }; }) }; }) }));
export function addSet(x: number, kind: Kind) {
  edit((a) => ({ ...a, ex: a.ex.map((q, k) => {
    if (k !== x) return q;
    const e = find(q.ex)!, same = q.sets.filter((z) => z.kind === kind).at(-1), [lo, hi] = range(e, kind);
    const s: SetLog = { kind, kg: same?.kg ?? null, reps: null, rir: same?.rir ?? RIR[kind], done: false, lo, hi, hint: same?.hint ?? { kg: null, reps: lo } };
    const order = { w: 0, t: 1, m: 2 }; const at = q.sets.findIndex((z) => order[z.kind] > order[kind]);
    const sets = [...q.sets]; sets.splice(at < 0 ? sets.length : at, 0, s); return { ...q, sets };
  }) }));
}
export const dropSet = (x: number, kind: Kind) => edit((a) => ({ ...a, ex: a.ex.map((q, k) => { if (k !== x) return q; const i = q.sets.findLastIndex((z) => z.kind === kind); return i < 0 ? q : { ...q, sets: q.sets.filter((_, n) => n !== i) }; }) }));
export const feel = (x: number, f: Feel) => edit((a) => ({ ...a, ex: a.ex.map((q, k) => (k === x ? { ...q, feel: f } : q)) }));
const planned = (e: Exercise, i: Item, s: State, a: Session) => plan(e, i, s.sessions, { coaching: coachingOn(s), cond: a.cond, sore: a.sore.includes(e.main), deload: s.deload });
export const swap = (x: number, e: Exercise, keep: boolean) => set((s) => {
  if (!s.active) return {};
  const old = s.active.ex[x]; const n = (k: Kind) => old.sets.filter((q) => q.kind === k).length;
  const item: Item = { uid: old.uid, ex: e.id, w: n("w"), t: n("t"), m: n("m") };
  return { active: { ...s.active, ex: s.active.ex.map((q, k) => (k === x ? planned(e, item, s, s.active!) : q)) }, routine: keep ? s.routine.map((d) => ({ ...d, items: d.items.map((i) => (i.uid === old.uid ? { ...i, ex: e.id } : i)) })) : s.routine };
});
export const insert = (e: Exercise) => set((s) => (s.active ? { active: { ...s.active, ex: [...s.active.ex, planned(e, newItem(e), s, s.active)] } } : {}));
export const removeEx = (x: number) => edit((a) => ({ ...a, ex: a.ex.filter((_, k) => k !== x) }));

// 시계: 멈추면 휴식도 함께 멈추고, 세트를 체크하면 저절로 다시 간다
export const pause = () => edit((a) => (a.paused ? a : { ...a, paused: Date.now() }));
const awake = (a: Session): Session => { if (!a.paused) return a; const d = Date.now() - a.paused, { paused: _, ...r } = a; return { ...r, idle: (a.idle ?? 0) + d, rest: a.rest && { ...a.rest, end: a.rest.end + d } }; };
export const resume = () => edit(awake);
export const rest = (len: number) => edit((a) => ({ ...awake(a), rest: len > 0 ? { end: Date.now() + len * 1000, len } : undefined }));
export const dropAt = (x: number, i: number) => edit((a) => ({ ...a, ex: a.ex.map((q, k) => (k === x ? { ...q, sets: q.sets.filter((_, n) => n !== i) } : q)) }));
export const nudgeRest = (d: number) => edit((a) => { if (!a.rest) return a; const end = a.rest.end + d * 1000, left = (end - (a.paused ?? Date.now())) / 1000; return left <= 0 ? { ...a, rest: undefined } : { ...a, rest: { end, len: Math.max(a.rest.len, left) } }; });
/** 달성률 [종목, 세트, 횟수]. 웜업은 세지 않는다 */
const tally = (s: Session) => { const q = s.ex.flatMap((x) => x.sets.filter((z) => z.kind !== "w")), d = q.filter((z) => z.done); return { ex: s.ex.filter((x) => x.sets.some((z) => z.done && z.kind !== "w")).length, sets: d.length, reps: d.reduce((a, z) => a + (z.reps ?? 0), 0) }; };
const target = (s: Session) => { const q = s.ex.flatMap((x) => x.sets.filter((z) => z.kind !== "w")); return { ex: s.ex.filter((x) => x.sets.some((z) => z.kind !== "w")).length, sets: q.length, reps: q.reduce((a, z) => a + (z.hint?.reps ?? z.lo), 0) }; };
export const rings = (s: Session): [number, number, number] => { const d = tally(s), g = s.goal ?? d; return [d.ex / (g.ex || 1), d.sets / (g.sets || 1), d.reps / (g.reps || 1)]; };
export function finish(): Session | null {
  const a = state.active; if (!a) return null;
  const now = Date.now(), { paused, rest: _, ...rest } = a;
  const s: Session = { ...rest, goal: target(a), idle: (a.idle ?? 0) + (paused ? now - paused : 0) || undefined, end: now, ex: a.ex.map((x) => ({ ...x, sets: x.sets.filter((q) => q.done) })).filter((x) => x.sets.length) };
  if (!s.ex.length) { set(() => ({ active: null })); return null; }
  set((st) => ({ active: null, sessions: [...st.sessions, s], deload: st.deload && !st.routine.every((d) => !d.items.length || d.id === s.day || doneThisWeek(st, d.id)) }));
  return s;
}
export const editRoutine = (day: string, f: (i: Item[]) => Item[]) => set((s) => ({ routine: s.routine.map((d) => (d.id === day ? { ...d, items: f(d.items) } : d)) }));
// 지난 기록 고치기
export const editSession = (id: string, f: (s: Session) => Session) => set((st) => ({ sessions: st.sessions.map((s) => (s.id === id ? { ...f(s), mod: Date.now() } : s)) }));
export const removeSession = (id: string) => set((st) => ({ sessions: st.sessions.filter((s) => s.id !== id), gone: [...(st.gone ?? []), id] }));
export const pastSet = (id: string, x: number, i: number, p: Partial<SetLog> | null) => editSession(id, (s) => ({ ...s, ex: s.ex.map((q, k) => (k !== x ? q : { ...q, sets: p ? q.sets.map((z, n) => (n === i ? { ...z, ...p } : z)) : q.sets.filter((_, n) => n !== i) })).filter((q) => q.sets.length) }));
export const pastAdd = (id: string, x: number, kind: Kind) => editSession(id, (s) => ({ ...s, ex: s.ex.map((q, k) => {
  if (k !== x) return q;
  const e = find(q.ex)!, like = q.sets.findLast((z) => z.kind === kind) ?? q.sets.at(-1), [lo, hi] = range(e, kind), order = { w: 0, t: 1, m: 2 }, at = q.sets.findIndex((z) => order[z.kind] > order[kind]), sets = [...q.sets];
  sets.splice(at < 0 ? sets.length : at, 0, { kind, kg: like?.kg ?? 0, reps: like?.reps ?? lo, rir: RIR[kind], done: true, lo, hi }); return { ...q, sets };
}) }));
/** 기록에 종목을 더하거나(x 없음) 다른 종목으로 바꾼다 */
export const pastEx = (id: string, e: Exercise, x?: number) => editSession(id, (s) => ({ ...s, ex: x === undefined ? [...s.ex, { uid: e.id + "_" + uid(), ex: e.id, sets: [{ kind: "m", kg: past(state.sessions, e.id).at(-1)?.x.sets.findLast((z) => z.kind === "m")?.kg ?? 0, reps: range(e, "m")[0], rir: 1, done: true, lo: range(e, "m")[0], hi: range(e, "m")[1] }] }] : s.ex.map((q, k) => (k === x ? { ...q, ex: e.id, call: undefined } : q)) }));
export const pastWhen = (id: string, start: number) => editSession(id, (s) => ({ ...s, start, end: start + ((s.end ?? s.start) - s.start) }));
export const pastMin = (id: string, min: number) => editSession(id, (s) => ({ ...s, idle: undefined, end: s.start + min * 6e4 }));
/** 다른 기기나 백업 파일과 합치기. 같은 기록은 나중에 고친 쪽, 지운 것은 지운 채로 */
export function absorb(j: Partial<State>): number {
  if (j.v !== 1 || !Array.isArray(j.sessions)) throw Error("1RIR 파일이 아님");
  const st = state, gone = [...new Set([...(st.gone ?? []), ...(j.gone ?? [])])], by = new Map(st.sessions.map((s) => [s.id, s])); let n = 0;
  for (const s of j.sessions) { const o = by.get(s.id); if (!s?.id || !Array.isArray(s.ex)) continue; if (!o) { if (!gone.includes(s.id)) n++; by.set(s.id, s); } else if ((s.mod ?? 0) > (o.mod ?? 0)) { by.set(s.id, s); n++; } }
  const custom = [...st.custom, ...(j.custom ?? []).filter((c) => !st.custom.some((x) => x.id === c.id))], blank = !st.sessions.length && !st.active;
  const sessions = [...by.values()].filter((s) => !gone.includes(s.id)).sort((a, b) => a.start - b.start);
  if (!n && sessions.length === st.sessions.length && custom.length === st.custom.length && gone.length === (st.gone ?? []).length) return 0;
  set(() => ({ sessions, custom, gone, ...(blank && j.routine?.length ? { routine: j.routine, ban: j.ban ?? st.ban, settings: { ...st.settings, ...j.settings }, sets: j.sets } : {}) })); return n;
}
/** 글이든 짐워크 공유 글이든 손메모든 읽는다 */
export function readAny(docs: Doc[]): Import {
  const out: Import = { sessions: [], made: [], dup: 0 }, rest: Doc[] = [];
  for (const d of docs) { const p = /^\[/m.test(d.text) && /짐워크|\]\s*\d{4}년/.test(d.text.normalize("NFC")) ? null : parseText(d.text.normalize("NFC")); if (p && (p.sessions.length || p.dup)) { out.sessions.push(...p.sessions); out.made.push(...p.made); out.dup += p.dup; } else rest.push(d); }
  const sig = (s: Session) => new Date(s.start).toDateString() + s.ex.map((x) => x.ex + x.sets.map((q) => added(x, q.kg ?? 0) + "x" + q.reps)).join(), have = new Set(state.sessions.map(sig));
  const f = readDocs(rest, (n) => { const e = [...state.custom, ...out.made].find((c) => c.name === n) ?? custom(n, guess(n)); if (!out.made.includes(e) && !state.custom.includes(e)) out.made.push(e); return e.id; });
  out.made = out.made.filter((m) => out.sessions.concat(f.sessions).some((s) => s.ex.some((x) => x.ex === m.id)));
  for (const s of f.sessions) if (have.has(sig(s))) out.dup++; else out.sessions.push(s);
  return out;
}
export function newDay(): string { const id = "d_" + uid(); set((s) => ({ routine: [...s.routine, { id, name: `루틴 ${s.routine.length + 1}`, dow: -1, items: [] }] })); return id; }
export const editDay = (id: string, p: Partial<Day>) => set((s) => ({ routine: s.routine.map((d) => (d.id === id ? { ...d, ...p } : d)) }));
/** 처음부터 있던 날인지 */
export const isBase = (id: string) => ROUTINE().some((d) => d.id === id);
/** 처음 구성으로. 직접 만든 날은 비운다. 기록은 그대로 */
export const resetDay = (id: string) => { const b = ROUTINE().find((d) => d.id === id); editDay(id, b ? { name: b.name, items: b.items } : { items: [] }); };
export const resetAll = () => set(() => ({ routine: ROUTINE() }));
/** 직접 만든 날을 비운 채 나오면 치운다. 기본 루틴은 지우지 않는다 */
export const dropEmpty = (id: string) => { if (!isBase(id)) set((s) => ({ routine: s.routine.filter((d) => d.id !== id || d.items.length) })); };
export const suggestDeload = (s: State) => coachingOn(s) && !s.deload && needDeload(s.sessions);


// ── 집계 ────────────────────────────
export type Span = "day" | "week" | "month" | "year";
export type Metric = "kg" | "sets" | "reps" | "min" | "one" | "max";
export interface Bucket { at: number; label: string; full: string; v: number; n: number }
const DOW = "일월화수목금토";
const p2 = (n: number) => String(n).padStart(2, "0");
const measure = (s: Session, m: Metric, ex?: string): number => {
  if (m === "min") return s.end ? activeMs(s) / 6e4 : 0;
  const xs = ex ? s.ex.filter((x) => x.ex === ex) : s.ex;
  if (m === "kg") return xs.reduce((a, x) => a + volumeOf(x), 0);
  const q = xs.flatMap((x) => x.sets.filter((z) => z.done && z.kind !== "w"));
  if (m === "sets") return q.length;
  if (m === "reps") return q.reduce((a, z) => a + (z.reps ?? 0), 0);
  if (m === "max") return Math.max(0, ...q.map((z) => z.kg ?? 0));
  return Math.max(0, ...q.map((z) => e1rm(z.kg ?? 0, z.reps ?? 0, z.rir)));
};
export const peak = (m: Metric) => m === "one" || m === "max";
/** 일·주·월·연 칸으로 묶는다. 합계(최고값 지표는 최댓값)와 기록이 있는 칸들의 평균 */
export function series(ss: Session[], span: Span, m: Metric, ex?: string, now = Date.now()): { b: Bucket[]; avg: number } {
  const count = { day: 14, week: 12, month: 12, year: 5 }[span], d0 = new Date(now); d0.setHours(0, 0, 0, 0);
  const starts = Array.from({ length: count + 1 }, (_, i) => {
    const k = i - (count - 1), d = new Date(d0);
    if (span === "day") d.setDate(d.getDate() + k); else if (span === "week") { d.setTime(weekStart(now)); d.setDate(d.getDate() + k * 7); }
    else if (span === "month") { d.setDate(1); d.setMonth(d.getMonth() + k); } else { d.setMonth(0, 1); d.setFullYear(d.getFullYear() + k); }
    return d.getTime();
  });
  const b = starts.slice(0, count).map((at, i): Bucket => {
    const d = new Date(at), v = ss.filter((s) => s.end && s.start >= at && s.start < starts[i + 1]).map((s) => measure(s, m, ex)).filter((x) => x > 0);
    const md = `${d.getMonth() + 1}/${d.getDate()}`;
    return { at, n: v.length, v: peak(m) ? Math.max(0, ...v) : v.reduce((a, x) => a + x, 0), label: span === "day" ? String(d.getDate()) : span === "week" ? md : span === "month" ? String(d.getMonth() + 1) : `${d.getFullYear()}`.slice(2), full: span === "day" ? `${md} ${DOW[d.getDay()]}` : span === "week" ? `${md} 주` : span === "month" ? `${d.getFullYear()}.${d.getMonth() + 1}` : `${d.getFullYear()}` };
  });
  // 아직 끝나지 않은 칸은 합계 평균에서 뺀다
  const done = b.slice(0, -1).filter((x) => x.n), has = peak(m) || !done.length ? b.filter((x) => x.n) : done; return { b, avg: has.length ? has.reduce((a, x) => a + x.v, 0) / has.length : 0 };
}

// ── 글로 복사 / 글에서 불러오기 (서로 거울) ──────────
export const dateOf = (t: number) => { const d = new Date(t); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} ${DOW[d.getDay()]}`; };
const clock = (t: number) => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const KN = { w: "웜업세트", t: "탑세트", m: "본세트" } as const;
export const FEEL: Record<Feel, string> = { light: "가벼움", good: "적당", heavy: "무거움", pain: "통증" };
const back = <K extends string>(o: Record<K, string>, v: string) => (Object.keys(o) as K[]).find((k) => o[k] === v);

export function toText(s: Session): string {
  const u = state.settings.unit, mins = s.end ? Math.max(1, Math.round(activeMs(s) / 6e4)) : 0;
  const L = [`${dateOf(s.start)} ${clock(s.start)}-${clock(s.end ?? s.start)} ${s.name}`, `총 ${Math.round(+show(volume(s))).toLocaleString("en-US")}${u}, ${mins}분, ${s.ex.reduce((n, x) => n + x.sets.filter((q) => q.kind !== "w").length, 0)}세트`, ...(s.goal ? [((d, g) => `달성 종목 ${d.ex}/${g.ex}, 세트 ${d.sets}/${g.sets}, 횟수 ${d.reps}/${g.reps}`)(tally(s), s.goal)] : []), s.ref ? "가져온 기록" : `컨디션 ${s.cond}${s.sore.length ? `, 근육통 ${s.sore.map((p) => PARTS[p] ?? p).join(" ")}` : ""}`, ""];
  for (const x of s.ex) {
    const e = find(x.ex);
    L.push(`${e?.name ?? x.ex}${x.feel ? ` (${FEEL[x.feel]})` : ""}${e?.custom ? ` #${PARTS[e.main]}/${e.kind === "iso" ? "고립" : "복합"}/${LOADS[e.load]}/${e.mult}/${e.step}` : ""}`);
    for (const q of x.sets) L.push(`  ${KN[q.kind]} ${e?.load === "body" ? (added(x, q.kg ?? 0) ? `맨몸+${show(added(x, q.kg ?? 0))}${u}` : "맨몸") : `${show(q.kg ?? 0)}${u}`} × ${q.reps}회${s.ref ? "" : ` (RIR ${q.rir})`}`);
  }
  const h = Object.entries(hardSets([s])).sort((a, b) => b[1] - a[1]);
  if (h.length) L.push("", h.map(([p, n]) => `${PARTS[p] ?? p} ${n}세트`).join(", "));
  return L.join("\n");
}
export const allText = () => [...state.sessions].sort((a, b) => a.start - b.start).map(toText).join("\n\n\n");

const guess = (n: string): string => ([[/데드|햄|레그\s*컬/, "hamstrings"], [/힙|둔근|스플릿|런지|글루트/, "glutes"], [/카프|종아리/, "calves"], [/스쿼트|레그|사두|시시|노르딕/, "quads"], [/숄더|레터럴|사레|사이드|후면|리버스|페이스|오버헤드 프레스|밀리터리/, "shoulders"], [/삼두|푸시\s*다운|익스텐션|딥스|스컬/, "triceps"], [/리스트|전완/, "forearms"], [/컬|이두/, "biceps"], [/슈러그|티바|티 바/, "upper_back"], [/풀|로우|랫|등/, "lats"], [/크런치|레이즈|플랭크|복근|싯업/, "abs"]] as [RegExp, string][]).find(([r]) => r.test(n))?.[1] ?? "chest";
export const custom = (name: string, main: string, kind: Exercise["kind"] = "iso", load: Exercise["load"] = "machine", mult = 1, step = 5, motion?: string): Exercise => ({ id: "c_" + uid(), name, main, muscles: { [main]: 1 }, kind, load, mult, step, bias: "mid", cues: [], custom: true, motion });

export interface Import { sessions: Session[]; made: Exercise[]; dup: number }
/** 복사한 글을 그대로 읽는다. 손으로 적은 "80kg x 7" 같은 줄도 받는다 */
export function parseText(text: string, st = state): Import {
  const out: Session[] = [], made: Exercise[] = []; let cur: Session | null = null, ex: Session["ex"][0] | null = null;
  const key = (n: string) => n.replace(/\s+/g, "").toLowerCase();
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trim(); if (!line) continue;
    const d = line.match(/^(\d{4})[.\-/년]\s*(\d{1,2})[.\-/월]\s*(\d{1,2})일?\.?\s*(?:\(?[일월화수목금토]\)?(?:요일)?)?\s*(?:(\d{1,2}):(\d{2})\s*[-~–]\s*(\d{1,2}):(\d{2}))?\s*(.*)$/);
    if (d) {
      const at = (h: number, m: number) => new Date(+d[1], +d[2] - 1, +d[3], h, m).getTime();
      const start = d[4] ? at(+d[4], +d[5]) : at(12, 0); let end = d[6] ? at(+d[6], +d[7]) : start + 36e5; if (end < start) end += 864e5;
      const name = d[8].trim() || "운동";
      cur = { id: uid(), day: st.routine.find((r) => r.name === name)?.id ?? "", name, start, end, cond: 3, sore: [], ex: [] }; out.push(cur); ex = null; continue;
    }
    if (!cur) continue;
    if (/^총\s/.test(line)) { const m = line.match(/(\d+)분/); if (m) { const gap = cur.end! - cur.start - +m[1] * 6e4; if (gap > 6e4) cur.idle = gap; } continue; }
    if (line === "가져온 기록") { cur.ref = true; continue; }
    const goal = line.match(/^달성\s.*?\/(\d+).*?\/(\d+).*?\/(\d+)/); if (goal) { cur.goal = { ex: +goal[1], sets: +goal[2], reps: +goal[3] }; continue; }
    const c = line.match(/^컨디션\s*(\d)(?:.*근육통\s+(.*))?$/);
    if (c) { cur.cond = Math.min(4, Math.max(1, +c[1])); if (c[2]) { let rest = c[2]; for (const [k, n] of Object.entries(PARTS).sort((a, b) => b[1].length - a[1].length)) if (rest.includes(n)) { cur.sore.push(k); rest = rest.replace(n, ""); } } continue; }
    const q = line.match(/^(?:[-•]\s*)?(웜업|탑|본|워밍업|메인)?\s*(?:세트)?\s*(?:\d+\s*세트\s*)?(맨몸)?\s*\+?\s*(?:(\d+(?:\.\d+)?)\s*(kg|lbs?|파운드|킬로)?)?\s*[×xX*]?\s*(\d+)\s*(?:회|개|reps?)?\s*(?:[(,]?\s*(?:RIR|rir)\s*(\d+)\)?)?$/);
    if (q && ex && (q[2] || q[3] !== undefined) && /[×xX*회개]|kg|lb/.test(line)) {
      const e = made.find((m) => m.id === ex!.ex) ?? find(ex.ex, st)!, kind: Kind = q[1] === "웜업" || q[1] === "워밍업" ? "w" : q[1] === "탑" ? "t" : "m", [lo, hi] = range(e, kind);
      const kg = q[3] === undefined ? 0 : /^(lb|파)/.test(q[4] ?? "") ? +q[3] / LB : +q[3];
      ex.sets.push({ kind, kg: Math.round(kg * 1000) / 1000, reps: +q[5], rir: q[6] !== undefined ? +q[6] : RIR[kind], done: true, lo, hi }); continue;
    }
    if (/\d세트(,|$)/.test(line)) continue;
    const n = line.match(/^(.*?)(?:\s*\((가벼움|적당|무거움|통증)\))?(?:\s*#(.+))?$/)!, name = n[1].trim();
    let e = [...all(st), ...made].find((x) => key(x.name) === key(name));
    if (!e) {
      const t = n[3]?.split("/") ?? [];
      e = custom(name, back(PARTS, t[0] ?? "") ?? guess(name), t[1] === "복합" ? "compound" : "iso", back(LOADS, t[2] ?? "") ?? "machine", +(t[3] ?? 1) || 1, +(t[4] ?? 5) || 5); made.push(e);
    }
    ex = { uid: e.id + "_" + uid(), ex: e.id, sets: [], feel: n[2] ? back(FEEL, n[2]) : undefined }; cur.ex.push(ex);
  }
  const min = (t: number) => Math.floor(t / 6e4);
  const ok = out.map((s) => ({ ...s, ex: s.ex.filter((x) => x.sets.length) })).filter((s) => s.ex.length);
  const news = ok.filter((s) => !st.sessions.some((o) => o.name === s.name && min(o.start) === min(s.start) && (!s.ref || o.ex.length === s.ex.length)));
  const used = new Set(news.flatMap((s) => s.ex.map((x) => x.ex)));
  return { sessions: news, made: made.filter((m) => used.has(m.id)), dup: ok.length - news.length };
}
export const merge = (i: Import) => set((s) => ({ sessions: [...s.sessions, ...i.sessions].sort((a, b) => a.start - b.start), custom: [...s.custom, ...i.made] }));
