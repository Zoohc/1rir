// 지난번과 견주는 숫자들. 링, 종목 화면, 공유 이미지가 같은 계산을 쓴다.
import { e1rm, type Session, type SessionEx, type SetLog } from "./coach";
import { bodyOf, loadOf, plain } from "./body";
import { find, volumeOf } from "./store";

/** 웜업을 뺀 세트. 그것뿐이면 웜업이라도 */
export const work = (x: SessionEx): SetLog[] => { const d = x.sets.filter((q) => q.done && q.reps).map((q) => plain(x, q)), w = d.filter((q) => q.kind !== "w"); return w.length ? w : d; };
/** 근성장에 힘이 되는 횟수: 실패 직전 다섯 개 안에 든 것만 센다 */
export const stim = (q: SetLog) => Math.min(q.reps ?? 0, Math.max(0, 5 - q.rir));
const eff = (x: SessionEx) => work(x).reduce((a, q) => a + stim(q) * (loadOf(x, q.kg) || 1), 0);
/** 추정 1RM. 맨몸은 가장 많이 한 횟수 */
const one = (x: SessionEx) => Math.max(0, ...work(x).map((q) => (q.kg || bodyOf(x) ? e1rm(loadOf(x, q.kg), q.reps ?? 0, q.rir) : 0))) || Math.max(0, ...work(x).map((q) => q.reps ?? 0));

export interface Point { at: number; id: string; x: SessionEx; kg: number; reps: number; one: number; vol: number; eff: number; /** 근성장 지수. 앞선 네 번의 평균이 100 */ idx: number }
/** 한 종목의 모든 날, 오래된 것부터 */
export function points(sessions: Session[], ex: string): Point[] {
  const out: Point[] = [];
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) for (const x of s.ex) {
    if (x.ex !== ex) continue; const w = work(x); if (!w.length) continue; const t = w.reduce((a, q) => ((q.kg ?? 0) > (a.kg ?? 0) || ((q.kg ?? 0) === (a.kg ?? 0) && (q.reps ?? 0) > (a.reps ?? 0)) ? q : a)), e = eff(x), old = out.slice(-4);
    out.push({ at: s.start, id: s.id, x, kg: t.kg ?? 0, reps: t.reps ?? 0, one: one(x), vol: volumeOf(x), eff: e, idx: old.length ? (e / (old.reduce((a, p) => a + p.eff, 0) / old.length || 1)) * 100 : 100 });
  }
  return out;
}
/** 견줄 지난번: 같은 루틴의 지난번, 없으면 종목이 절반 넘게 겹치는 가장 가까운 날 */
export function before(s: Session, sessions: Session[]): Session | null {
  const old = sessions.filter((q) => q.id !== s.id && q.start < s.start).sort((a, b) => b.start - a.start), ids = new Set(s.ex.map((x) => x.ex));
  return (s.day && s.day !== "free" ? old.find((q) => q.day === s.day) : undefined) ?? old.find((q) => q.ex.filter((x) => ids.has(x.ex)).length * 2 > Math.max(ids.size, q.ex.length)) ?? null;
}
export const FULL = 1.2;
export interface Score { /** 지난번의 몇 배인지 [볼륨, 근성장, 힘]. 견줄 것이 없으면 null */ rate: [number | null, number | null, number | null]; /** 고리가 찬 정도. 120% 면 가득 */ fill: [number, number, number]; prev: Session | null }
export const NAMES3 = ["볼륨", "근성장", "힘"] as const;
export function score(s: Session, sessions: Session[]): Score {
  const prev = before(s, sessions), old = sessions.filter((q) => q.id !== s.id && q.start < s.start).sort((a, b) => b.start - a.start);
  const last = (ex: string) => prev?.ex.find((x) => x.ex === ex && work(x).length) ?? old.flatMap((q) => q.ex).find((x) => x.ex === ex && work(x).length);
  const pairs = s.ex.map((x) => [x, last(x.ex)] as const).filter((p): p is readonly [SessionEx, SessionEx] => !!p[1] && work(p[0]).length > 0);
  if (!pairs.length) return { rate: [null, null, null], fill: [1 / FULL, 1 / FULL, 1 / FULL], prev };
  const load = (x: SessionEx) => volumeOf(x) || work(x).reduce((a, q) => a + (q.reps ?? 0), 0) * (find(x.ex)?.mult ?? 1), sum = (l: readonly SessionEx[]) => l.reduce((a, x) => a + load(x), 0), cap = (v: number) => Math.min(3, v);
  const vol = prev ? sum(s.ex) / (sum(prev.ex) || 1) : sum(pairs.map((p) => p[0])) / (sum(pairs.map((p) => p[1])) || 1);
  // 근성장은 종목마다 견준 뒤 고르게 평균한다. 지난번에 한 종목을 빼먹으면 그만큼 낮아진다
  const grow = pairs.reduce((a, [x, y]) => a + cap(eff(x) / (eff(y) || 1)), 0) / Math.max(pairs.length, prev?.ex.length ?? 0), pow = pairs.reduce((a, [x, y]) => a + cap(one(x) / (one(y) || 1)), 0) / pairs.length;
  const rate: [number, number, number] = [cap(vol), grow, pow]; return { rate, fill: rate.map((v) => Math.min(1, v / FULL)) as [number, number, number], prev };
}
