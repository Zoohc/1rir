// 옛 기록에서 시작 무게 잡기. 옛 기록은 RIR 이 없으므로 출발점으로만 쓰고, 이 앱에서 한 번 하면 더는 보지 않는다.
import type { Exercise } from "./data";
import type { Session } from "./coach";

/** 같은 종목이 없을 때 빌려 올 종목과 비율. 기구마다 달라 어림값이다 */
const NEAR: Record<string, [string, number][]> = {
  machine_press: [["smith_bench", 0.9], ["bench_press", 0.9]], smith_bench: [["bench_press", 1]], bench_press: [["smith_bench", 0.95]], incline_bench: [["bench_press", 0.75]], smith_incline: [["incline_bench", 1], ["bench_press", 0.75]], incline_db_press: [["db_bench", 0.9], ["bench_press", 0.3]], db_bench: [["incline_db_press", 1.1], ["bench_press", 0.33]], incline_db_fly: [["db_fly", 0.9], ["incline_db_press", 0.6]], db_fly: [["incline_db_fly", 1.1], ["db_bench", 0.6]], close_grip_bench: [["bench_press", 0.85]],
  neutral_pulldown: [["wide_pulldown", 1]], wide_pulldown: [["neutral_pulldown", 0.95]], one_arm_pulldown: [["wide_pulldown", 0.45]], cable_row: [["machine_row", 0.9]], machine_row: [["cable_row", 1]], barbell_row: [["tbar_row", 1.3]], db_row: [["incline_db_row", 1.2]],
  smith_ohp: [["military_press", 1.05], ["db_ohp", 2.2]], military_press: [["smith_ohp", 0.9], ["db_ohp", 2]], db_ohp: [["military_press", 0.42]], machine_ohp: [["smith_ohp", 1]], cable_lateral: [["db_lateral", 0.55]], db_lateral: [["cable_lateral", 1.4]], reverse_pec_deck: [["rear_fly", 0.45]],
  incline_curl: [["db_curl", 0.8], ["hammer_curl", 0.7], ["barbell_curl", 0.35]], preacher_curl: [["barbell_curl", 0.75]], db_curl: [["barbell_curl", 0.42]], hammer_curl: [["db_curl", 1.1]], cable_curl: [["barbell_curl", 0.9]],
  overhead_cable_ext: [["pushdown", 0.65], ["rope_pushdown", 0.7]], overhead_db_ext: [["db_overhead_two", 0.45]], rope_pushdown: [["pushdown", 0.9]], pushdown: [["rope_pushdown", 1.05]], skull_crusher: [["barbell_curl", 0.8]],
  smith_squat: [["back_squat", 0.9]], back_squat: [["smith_squat", 0.95]], split_squat: [["back_squat", 0.14], ["smith_squat", 0.15]], front_squat: [["back_squat", 0.75]], rdl: [["deadlift", 0.85], ["back_squat", 0.75]], seated_curl: [["lying_curl", 1]], db_rdl: [["rdl", 0.35]],
};
export interface Start { one: number; reps: number; how: "same" | "near" }
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)];
/** 세션 하나의 추정 1RM. 세트 내내 횟수가 줄지 않았으면 한 회쯤 더 남긴 것으로 본다 */
const oneOf = (x: Session["ex"][0]) => {
  const q = x.sets.filter((z) => z.done && z.kind !== "w" && z.reps), top = q.filter((z) => z.kg === q[0]?.kg), slack = top.length >= 3 && top.at(-1)!.reps! >= top[0].reps! ? 2 : 1;
  return Math.max(0, ...q.filter((z) => z.reps! > 1).map((z) => (z.kg ?? 0) * (1 + (Math.min(12, z.reps!) + slack) / 30)));
};
function direct(ex: string, ss: Session[], now: number): { one: number; reps: number } | null {
  const h = ss.filter((s) => s.ref && s.end && s.start <= now).flatMap((s) => s.ex.filter((x) => x.ex === ex).map((x) => ({ at: s.start, one: oneOf(x), reps: Math.max(0, ...x.sets.map((z) => z.reps ?? 0)) }))).sort((a, b) => a.at - b.at).slice(-6);
  if (!h.length || now - h.at(-1)!.at > 400 * 864e5) return null;
  // 되짚어 본 결과 직전 기록이 가장 잘 맞는다. 튀는 날은 최근 세 번의 가운데 값으로 누른다
  const one = Math.min(h.at(-1)!.one, mid(h.slice(-3).map((q) => q.one))), spread = Math.max(...h.map((q) => q.one)) / Math.max(1e-9, Math.min(...h.map((q) => q.one)));
  if (h.at(-1)!.one > 0 && spread > 2.2) return null; // 기구나 단위가 바뀐 종목은 믿지 않는다
  return { one: one * (now - h.at(-1)!.at > 180 * 864e5 ? 0.9 : 1), reps: h.at(-1)!.reps };
}
export function startOf(e: Exercise, ss: Session[], now = Date.now()): Start | null {
  const d = direct(e.id, ss, now); if (d && (d.one > 0 || e.load === "body")) return { ...d, how: "same" };
  for (const [id, k] of NEAR[e.id] ?? []) { const q = direct(id, ss, now); if (q && q.one > 0) return { one: q.one * k * 0.92, reps: 0, how: "near" }; }
  return null;
}
