// 코치. 첫 7일은 배우기만 하고, 그 뒤부터 매 세트의 중량을 제안한다.
// 순서는 강도 → 중량 → 볼륨. 볼륨(세트 수)은 마지막 수단.
import type { Exercise, Item } from "./data";
import { startOf } from "./base";
import { bodyNow, bodyOf, plain, weight } from "./body";

export type Kind = "w" | "t" | "m";
export type Feel = "light" | "good" | "heavy" | "pain";
export interface SetLog { kind: Kind; kg: number | null; reps: number | null; rir: number; done: boolean; lo: number; hi: number; hint?: { kg: number | null; reps: number };
  /** 체크한 시각 */ at?: number; /** 이 세트 앞에서 실제로 쉰 초 */ gap?: number; /** 설정한 휴식 초 */ due?: number }
export interface Call { dir: "up" | "hold" | "down" | "deload" | "learn"; from: number; to: number; why: string }
export interface SessionEx { uid: string; ex: string; sets: SetLog[]; feel?: Feel; call?: Call; /** 그날 몸이 보탠 kg(맨몸 운동) */ bw?: number; /** 옛 기록에서 어림한 시작 무게 */ est?: "same" | "near" }
export interface Session { id: string; day: string; name: string; start: number; end?: number; cond: number; sore: string[]; ex: SessionEx[];
  /** 멈춰 있던 시간(ms) 합 */ idle?: number; /** 지금 멈춤: 멈춘 시각 */ paused?: number; rest?: { end: number; len: number };
  /** 다른 곳에서 가져온 참고 기록 */ ref?: boolean; /** 고친 시각 */ mod?: number;
  /** 끝낼 때의 계획: 종목, 세트, 횟수. 달성률 고리의 분모 */ goal?: { ex: number; sets: number; reps: number } }
/** 저장용: 고친 시각 */
/** 실제로 운동한 ms */
export const activeMs = (s: Session, now = Date.now()) => Math.max(0, (s.end ?? s.paused ?? now) - s.start - (s.idle ?? 0));

export const DAY = 864e5;
export const LEARN_DAYS = 7;
export const e1rm = (kg: number, reps: number, rir: number) => kg * (1 + (reps + rir) / 30); // Epley, 남긴 횟수 포함
export const repsAt = (one: number, kg: number, rir: number) => (one / kg - 1) * 30 - rir;
export const round = (kg: number, step: number, dir: "near" | "down" = "near") => Math.max(0, (dir === "down" ? Math.floor(kg / step + 1e-6) : Math.round(kg / step)) * step);

/** 실제로 끼울 수 있는 무게. 원판·기구는 5kg, 덤벨은 소수점 없이. 맨몸이 아니면 0 으로 내려가지 않는다 */
const fit = (e: Exercise, kg: number, dir: "near" | "down" = "down") => Math.max(e.load === "body" ? 0 : e.step, round(kg, e.step, dir));
const odd = (e: Exercise, kg: number) => !weight.lb && Math.abs(kg / (e.step >= 5 ? 5 : 1) - Math.round(kg / (e.step >= 5 ? 5 : 1))) > 1e-6;

export const range = (e: Exercise, k: Kind): [number, number] => (k === "w" ? [6, 8] : e.kind === "compound" ? (k === "t" ? [5, 7] : [8, 10]) : k === "t" ? [8, 10] : [10, 15]);
export const RIR: Record<Kind, number> = { w: 5, t: 1, m: 1 };

export const learning = (sessions: Session[], now = Date.now()) => {
  if (sessions.some((s) => s.ref)) return 1; // 가져온 기록이 있으면 배우는 기간이 필요 없다
  const first = Math.min(...sessions.filter((s) => s.end).map((s) => s.start));
  if (!isFinite(first)) return 0;
  return Math.min(1, (now - first) / (LEARN_DAYS * DAY));
};

export interface Past { at: number; s: Session; x: SessionEx }
/** 이 앱에서 한 기록만. all 이면 가져온 기록까지 */
export const past = (sessions: Session[], ex: string, all = false): Past[] =>
  sessions.filter((s) => s.end && (all || !s.ref)).flatMap((s) => s.ex.filter((x) => x.ex === ex && x.sets.some((q) => q.done && q.kind !== "w")).map((x) => ({ at: s.start, s, x }))).sort((a, b) => a.at - b.at);

export const hard = (x: SessionEx, k?: Kind) => x.sets.filter((q) => q.done && q.kg !== null && q.reps !== null && q.kind !== "w" && (!k || q.kind === k)).map((q) => plain(x, q)) as (SetLog & { kg: number; reps: number })[];
export const best = (x: SessionEx) => Math.max(0, ...hard(x).map((q) => e1rm(q.kg + bodyOf(x), q.reps, q.rir)));
/** 오래 쉬고 한 세트 / 덜 쉬고 한 세트. 쉰 시간을 모르면 둘 다 아니다 */
export const long = (q: SetLog) => !!q.gap && !!q.due && q.gap > Math.max(q.due * 1.5, q.due + 45);
export const short = (q: SetLog) => !!q.gap && !!q.due && q.gap < q.due * 0.6;

/** 다음 중량을 끼울 수 있는 무게로 맞춘다. 62.5kg 를 들었으면 60 과 65 가운데 목표 횟수가 나올 쪽 */
export function next(e: Exercise, k: "t" | "m", hist: Past[], coaching: boolean): { kg: number | null; reps: number; call?: Call } {
  const q = raw(e, k, hist, coaching); if (q.kg === null || !odd(e, q.kg)) return q;
  const B = bodyNow(e.id), [lo, hi] = range(e, k), one = e1rm(q.kg + B, q.reps, RIR[k]), g = e.step >= 5 ? 5 : e.step, top = Math.ceil(q.kg / g) * g, low = Math.max(e.load === "body" ? 0 : g, Math.floor(q.kg / g) * g);
  const kg = q.call?.dir !== "down" && coaching && repsAt(one, top + B, RIR[k]) >= lo - 0.5 ? top : low;
  return { kg, reps: Math.max(lo, Math.min(hi, Math.round(repsAt(one, kg + B, RIR[k])))), call: q.call && { ...q.call, to: kg, dir: q.call.dir === "hold" && kg > q.call.from ? "up" : q.call.dir } };
}
/** 한 단계 올려도 목표 하한 +1회가 예상되면 바로 올린다. */
function raw(e: Exercise, k: "t" | "m", hist: Past[], coaching: boolean): { kg: number | null; reps: number; call?: Call } {
  const [lo, hi] = range(e, k);
  const last = hist.at(-1);
  if (!last) return { kg: null, reps: lo };
  let set = hard(last.x, k); const B = bodyNow(e.id) || bodyOf(last.x), every = hard(last.x), was = bodyOf(last.x);
  // 본세트를 점점 올려 했으면 목표 횟수를 채운 가장 무거운 세트가 기준
  if (k === "m" && set.length > 1) { const ok = set.filter((q) => q.reps >= lo); if (ok.length) { const h = Math.max(...ok.map((q) => q.kg)); set = set.filter((q) => q.kg === h); } }
  // 탑세트보다 무겁게 한 세트가 있으면 탑세트 무게가 낮게 잡힌 것이다
  if (k === "t" && set.length && every.some((q) => q.kg + was > (set[0].kg + was) * 1.02 && e1rm(q.kg + was, q.reps, q.rir) > e1rm(set[0].kg + was, set[0].reps, set[0].rir)) && coaching && last.x.feel !== "pain") {
    const one = best(last.x), h = Math.max(...every.map((q) => q.kg)), to = Math.max(set[0].kg, round(one / (1 + (Math.round((lo + hi) / 2) + RIR[k]) / 30) - B, e.step, "down"));
    return { kg: to, reps: Math.max(lo, Math.min(hi, Math.floor(repsAt(one, to + B, RIR[k])))), call: { dir: to > set[0].kg ? "up" : "hold", from: set[0].kg, to, why: `${h}kg까지 들었음` } };
  }
  if (!set.length) { // 이 종류를 아직 안 해 봤으면 다른 세트에서 환산
    const one = best(last.x);
    if (!one) return { kg: null, reps: lo };
    return { kg: Math.max(0, round(one / (1 + (Math.round((lo + hi) / 2) + RIR[k]) / 30) - B, e.step, "down")), reps: lo };
  }
  const kg = set[0].kg;
  set = set.filter((q) => q.kg === kg);
  const reps = Math.min(...set.map((q) => q.reps));
  const first = set[0];
  // 같은 무게로 뒤 세트에서 더 했으면 첫 세트에 힘이 남은 것이다. 그대로인 것은 문제 삼지 않는다
  const late = set.some(long);
  const flat = k === "m" && !late && set.length > 1 && set.at(-1)!.reps > first.reps && set.at(-1)!.rir >= 1 ? 1 : 0;
  if (kg === 0 && e.load === "body") { // 맨몸: 횟수 상한을 채우면 무게를 든다
    if (coaching && first.reps >= hi && !late && last.x.feel !== "pain") return { kg: e.step, reps: lo, call: { dir: "up", from: 0, to: e.step, why: `${first.reps}회 달성` } };
    return { kg: 0, reps: Math.min(hi, first.reps + 1), call: { dir: coaching ? "hold" : "learn", from: 0, to: 0, why: "횟수 +1" } };
  }
  if (!coaching) return { kg, reps: Math.min(hi, first.reps), call: { dir: "learn", from: kg, to: kg, why: "" } };

  const feel = last.x.feel;
  if (feel === "pain") { const to = fit(e, kg * 0.85); return { kg: to, reps: hi, call: { dir: "down", from: kg, to, why: "통증" } }; }
  // 남긴 횟수를 기준(1 RIR)으로 고치고, 느낌을 반영
  const eff = first.reps + flat + (first.rir - RIR[k]) + (feel === "light" ? 1.5 : feel === "heavy" ? -1 : 0);
  const one = (kg + B) * (1 + (eff + RIR[k]) / 30);
  // 덜 쉬어서 모자랐으면 무게 탓이 아니다
  if (eff < lo && short(first)) return { kg, reps: lo, call: { dir: "hold", from: kg, to: kg, why: "휴식이 짧았음" } };
  // 막 올린 무게는 두 회까지 모자라도 세 번은 해 본다(5kg 은 작은 무게에서 큰 계단이다)
  const fresh = hist.slice(-4, -1).some((h) => { const p = hard(h.x, k)[0]; return p && p.kg < kg; });
  if (eff >= lo - 2 && eff < lo && fresh) return { kg, reps: lo, call: { dir: "hold", from: kg, to: kg, why: "막 올린 무게" } };
  if (eff < lo) {
    const to = Math.max(e.load === "body" ? 0 : Math.min(kg, e.step), Math.min(kg - e.step, round(one / (1 + (lo + 1.5 + RIR[k]) / 30) - B, e.step, "down")));
    return { kg: to, reps: lo + 1, call: { dir: to < kg ? "down" : "hold", from: kg, to, why: `${first.reps}회 < ${lo}회` } };
  }
  let to = kg;
  // 오래 쉬고 낸 횟수로는 올리지 않는다
  if (k === "m" && late) return { kg, reps: Math.max(lo, Math.min(hi, first.reps)), call: { dir: "hold", from: kg, to: kg, why: "오래 쉬었음" } };
  const cap = Math.max(kg + e.step, (kg + B) * 1.1 - B); // 한 번에 10% 까지
  while (to + e.step <= cap + 1e-6 && repsAt(one, to + e.step + B, RIR[k]) >= (eff >= hi && to === kg ? lo : lo + 1)) to += e.step;
  // 중량 단계가 커서 예상만으로는 못 올릴 때: 모든 세트가 상한이면 올린다. 올렸을 때 횟수가 너무 떨어지면 횟수를 더 쌓는다
  if (to === kg && reps >= hi) { if (repsAt(one, kg + e.step + B, RIR[k]) >= lo - 2 || (e.load === "body" && !B)) to = kg + e.step; else return { kg, reps: first.reps + 1, call: { dir: "hold", from: kg, to: kg, why: `${first.reps} → ${first.reps + 1}회` } }; }
  if (to > kg) return { kg: to, reps: Math.max(lo, Math.min(hi, Math.floor(repsAt(one, to + B, RIR[k])))), call: { dir: "up", from: kg, to, why: `${first.reps}회 @${first.rir}` } };
  return { kg, reps: Math.min(hi, first.reps + 1), call: { dir: "hold", from: kg, to: kg, why: `${first.reps} → ${Math.min(hi, first.reps + 1)}회` } };
}

/** 다음 무게. 이 앱의 기록이 없으면 옛 기록에서 시작점을 잡는다 */
export function suggest(e: Exercise, k: "t" | "m", sessions: Session[], coaching: boolean): { kg: number | null; reps: number; call?: Call; est?: "same" | "near" } {
  const hist = past(sessions, e.id); if (hist.length) return next(e, k, hist, coaching);
  const b = startOf(e, sessions), [lo, hi] = range(e, k); if (!b) return { kg: null, reps: lo };
  if (b.one <= 0) return { kg: 0, reps: Math.max(lo, Math.min(hi, b.reps)), est: b.how };
  const aim = Math.round((lo + hi) / 2), kg = Math.max(e.step, round(b.one / (1 + (aim + RIR[k]) / 30), e.step, "down"));
  return { kg, reps: Math.max(lo, Math.min(hi, Math.floor(repsAt(b.one, kg, RIR[k])))), est: b.how };
}

/** 세 번 연속 추정 1RM 이 늘지 않음 */
export const stalled = (hist: Past[]) => {
  const b = hist.map((h) => best(h.x)).filter(Boolean);
  return b.length >= 4 && Math.max(...b.slice(-3)) <= b.at(-4)! * 1.005;
};

export function plan(e: Exercise, item: Item, sessions: Session[], o: { coaching: boolean; cond: number; sore: boolean; deload: boolean }): SessionEx {
  const hist = past(sessions, e.id);
  const T = suggest(e, "t", sessions, o.coaching), M = suggest(e, "m", sessions, o.coaching);
  let { w, m } = item; const { t } = item;
  let call = T.call ?? M.call;
  if (M.call?.dir === "up" && call?.dir === "hold") call = M.call;
  let ease = 1, rir = 1, failLast = false;
  if (o.coaching) {
    if (o.deload) { ease = 0.85; rir = 3; m = Math.max(0, m - 1); }
    else if (o.cond === 1) { ease = 0.92; rir = 2; m = Math.max(1, m - 1); }
    else if (o.cond === 2) rir = 2;
    if (o.sore && !o.deload) m = Math.max(1, m - 1);
    if (!o.deload && stalled(hist) && o.cond >= 3 && !o.sore) {
      // 정체: 먼저 강도, 그 다음 볼륨
      if (hist.at(-1)?.x.sets.some((q) => q.kind === "m" && q.rir === 0)) m += 1; else failLast = true;
    }
  }
  const fix = (kg: number | null) => (kg === null ? null : ease === 1 ? kg : fit(e, kg * ease));
  if (ease !== 1 && call) call = { dir: "deload", from: call.from, to: fix(call.to)!, why: o.deload ? "디로드" : "컨디션" };
  const top = fix(T.kg), main = fix(M.kg);
  const sets: SetLog[] = [];
  const add = (kind: Kind, kg: number | null, reps: number, r: number) => { const [lo, hi] = range(e, kind); sets.push({ kind, kg, reps: null, rir: r, done: false, lo, hi, hint: { kg, reps } }); };
  // 채널 기준: 고립은 0~1 RIR. 마지막 본세트는 실패까지. 무릎에 부담이 큰 맨몸 운동은 뺀다
  const last0 = e.kind === "iso" && e.load !== "body" && rir === 1 && !o.sore;
  const ref = top ?? main;
  // 웜업: 20번 들 무게로 8회, 12번 들 무게로 6회(채널 기준). 더 늘리면 8번 들 무게로 3회
  const one = ref === null ? 0 : (ref + bodyNow(e.id)) * (1 + ((top !== null ? T.reps : M.reps) + rir) / 30);
  for (let i = 0; i < w; i++) { const [rm, n] = [[20, 8], [12, 6], [8, 3]][Math.min(i, 2)]; add("w", ref === null ? null : fit(e, Math.max(0, one / (1 + rm / 30) - bodyNow(e.id)), "near"), n, rm - n); }
  for (let i = 0; i < t; i++) add("t", top, T.reps, rir);
  for (let i = 0; i < m; i++) add("m", main, M.reps, (failLast || last0) && i === m - 1 ? 0 : rir);
  return { uid: item.uid, ex: e.id, sets, call, ...(bodyNow(e.id) ? { bw: bodyNow(e.id) } : {}), ...(T.est ? { est: T.est } : {}) };
}

/** 최근 두 번의 세션에서 힘듦·낮은 컨디션이 겹치거나 6주 연속이면 디로드를 권한다 */
export function needDeload(sessions: Session[], now = Date.now()): boolean {
  const done = sessions.filter((s) => s.end && !s.ref).sort((a, b) => a.start - b.start);
  if (done.length < 8) return false;
  const last = done.slice(-4);
  if (last.some((s) => s.ex.some((x) => x.call?.dir === "deload" && x.call.why === "디로드"))) return false;
  const tired = last.filter((s) => s.cond <= 2 || s.ex.filter((x) => x.feel === "heavy").length >= s.ex.length / 2).length;
  let drop = 0; const ids = new Set(last.flatMap((s) => s.ex.map((x) => x.ex)));
  for (const id of ids) { const b = past(sessions, id).slice(-3).map((h) => best(h.x)); if (b.length === 3 && b[2] < b[1] && b[1] < b[0]) drop++; }
  if (tired >= 3 || drop >= 3) return true;
  // 6주 연속 훈련
  for (let k = 0; k < 6; k++) if (!done.some((s) => s.start > now - (k + 1) * 7 * DAY && s.start <= now - k * 7 * DAY)) return false;
  const lastEase = done.filter((s) => s.ex.some((x) => x.call?.why === "디로드")).at(-1);
  return !lastEase || now - lastEase.start > 42 * DAY;
}

/** 끝난 세션을 보고 다음 주를 짧게 말한다 */
export interface Note { ex: string; tag: "pr" | "up" | "hold" | "down" | "even" | "pain"; from?: number; to?: number; line: string }
export function review(s: Session, sessions: Session[], find: (id: string) => Exercise | undefined, coaching: boolean): Note[] {
  const out: Note[] = [];
  for (const x of s.ex) {
    const e = find(x.ex); if (!e) continue;
    const all = past(sessions, x.ex), ever = past(sessions, x.ex, true).filter((h) => h.at < s.start), before = all.filter((h) => h.at < s.start), b = best(x);
    if (!hard(x).length) continue;
    const n = next(e, hard(x, "t").length ? "t" : "m", all.filter((h) => h.at <= s.start), coaching);
    void before; const pr = ever.length > 0 && b > Math.max(...ever.map((h) => best(h.x))) * 1.001 && b > 0;
    const c = n.call; const m = hard(x, "m");
    if (x.feel === "pain") out.push({ ex: x.ex, tag: "pain", from: c?.from, to: c?.to, line: "통증" });
    else if (c?.dir === "up") out.push({ ex: x.ex, tag: pr ? "pr" : "up", from: c.from, to: c.to, line: c.why });
    else if (c?.dir === "down") out.push({ ex: x.ex, tag: "down", from: c.from, to: c.to, line: c.why });
    else if (pr) out.push({ ex: x.ex, tag: "pr", from: c?.from, to: c?.to, line: "최고 기록" });
    else if (m.length > 1 && m[0].kg === m[1].kg && m.at(-1)!.reps >= m[0].reps && m[0].reps < m[0].hi) out.push({ ex: x.ex, tag: "even", from: c?.from, to: c?.to, line: "세트마다 같은 횟수, 더 밀어도 됨" });
    else out.push({ ex: x.ex, tag: "hold", from: c?.from, to: c?.to, line: c?.why ?? "" });
  }
  const rank = { pr: 0, up: 1, pain: 2, down: 3, even: 4, hold: 5 };
  return out.sort((a, b) => rank[a.tag] - rank[b.tag]);
}
