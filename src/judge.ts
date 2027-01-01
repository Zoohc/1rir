// 운동 뒤 피드백. 급진적 과부하가 말한 중요도(강도 → 볼륨 …)대로 살피고, 까닭이 휴식인지 먼저 가린다. 모두 기기 안의 계산이다.
//   1 통증  2 휴식 때문에 늘거나 준 횟수  3 목표보다 넘치거나 모자란 강도  4 세트 사이 변화  5 지난 기록과의 흐름
// 과부하는 결과이지 숙제가 아니므로, 기록이 받쳐 줄 때만 무게를 올리자고 한다.
import { best, hard, long, past, plan, short, stalled, type Session, type SessionEx } from "./coach";
import type { Exercise } from "./data";

export type Tone = "up" | "good" | "rest" | "push" | "down" | "stop";
export interface Advice { ex: string; tone: Tone; /** 한 일과 까닭 */ line: string; /** 다음에 할 일 */ todo: string; /** 다음 무게가 바뀌면 */ from?: number; to?: number }
const time = (s: number) => (s < 60 ? `${s}초` : `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ""}`), rest = (s: number) => `${time(s)}${s % 60 ? "는" : "은"}`, near = (s: number) => Math.round(s / 10) * 10;
/** 체크하지 않은 값까지 같은 종목, 같은 세트 수로 다음 계획을 세워 본다. 실제로 다음에 뜨는 숫자와 같다 */
export const upcoming = (e: Exercise, x: SessionEx, sessions: Session[], coaching: boolean) => { const n = (k: string) => x.sets.filter((q) => q.kind === k).length; return plan(e, { uid: x.uid, ex: x.ex, w: 0, t: n("t"), m: n("m") }, sessions, { coaching, cond: 3, sore: false, deload: false }); };

export function judge(s: Session, sessions: Session[], find: (id: string) => Exercise | undefined, show: (kg: number) => string, coaching = true): Advice[] {
  const out: Advice[] = [], until = sessions.filter((q) => q.id !== s.id && q.start < s.start).concat(s);
  for (const x of s.ex) {
    const e = find(x.ex), w = hard(x); if (!e || !w.length) continue;
    const top = w.reduce((a, q) => (q.kg > a.kg ? q : a)), plan = upcoming(e, x, until, coaching), body = e.load === "body";
    // 다음 무게: 가장 무거운 세트와 같은 종류끼리 견준다
    const same = plan.sets.find((q) => q.kind === top.kind), to = same?.kg ?? null, move = to !== null && (to > top.kg + 0.01 || to < top.kg - 2.51 || (to < top.kg - 0.01 && plan.call?.dir === "down")) ? to - top.kg : 0;
    const put = (tone: Tone, line: string, todo: string, kg = true) => out.push({ ex: x.ex, tone, line, todo, ...(kg && move && to !== null ? { from: top.kg, to } : {}) });
    const next = move > 0 ? (body && !top.kg ? `다음엔 ${show(to!)} 달고` : `다음엔 ${show(to!)}`) : "";
    const hist = past(until, x.ex), ever = past(until, x.ex, true), old = ever.slice(0, -1).map((h) => best(h.x)).filter(Boolean), now = best(x);
    // 같은 무게로 이어 한 세트끼리 본다. 무게가 다르면 횟수가 다른 것이 당연하다
    let rise = 0, fall = 0, hi = w[0], low = w[0]; w.forEach((q, i) => { const p = w[i - 1]; if (!p || p.kg !== q.kg) return; const d = q.reps + q.rir - p.reps - p.rir; if (d > rise) [rise, hi] = [d, q]; if (-d > fall) [fall, low] = [-d, q]; });
    const nth = (q: (typeof w)[0]) => `${w.indexOf(q) + 1}세트`, over = w.reduce((a, q) => (q.reps + q.rir - 1 - q.hi > a.n && !long(q) ? { n: q.reps + q.rir - 1 - q.hi, q } : a), { n: 0, q: w[0] }), miss = w.find((q) => q.reps < q.lo), climb = w.some((q, i) => i > 0 && q.kind === "m" && q.kg > w[0].kg);

    if (x.feel === "pain") { put("stop", "아팠던 운동이에요.", move < 0 ? `다음엔 ${show(to!)}로 가볍게. 또 아프면 다른 운동으로 바꾸세요` : "또 아프면 다른 운동으로 바꾸세요"); continue; }
    if (rise > 0 && long(hi)) { put("rest", `${nth(hi)}에서 ${rise}회 늘었지만 ${time(near(hi.gap!))} 쉰 덕분이에요.`, `무게는 그대로, 휴식은 ${time(hi.due!)}`, false); continue; }
    if (miss && short(miss)) { put("rest", `${time(near(miss.gap!))}만 쉬어서 ${nth(miss)}가 ${miss.reps}회에 그쳤어요.`, `무게는 그대로, ${rest(miss.due!)} 쉬세요`, false); continue; }
    if (climb && move !== 0) { put(move > 0 ? "up" : "good", "가벼운 무게로 시작해 점점 올렸어요.", `다음엔 첫 세트를 ${show(to!)}로 시작`); continue; }
    if (climb) { put("good", "세트마다 무게를 올렸어요.", `다음엔 첫 세트를 ${show(top.kg)}로 시작`, false); continue; }
    if (over.n > 0) { const a = over.q; put(move > 0 ? "up" : "push", `목표는 ${a.hi}회인데 ${a.reps}회${a.rir > 1 ? `를 하고도 ${a.rir}회가 남았어요.` : ` 했어요. ${over.n}회 넘겼으니 가벼운 무게예요.`}`, next || ((same?.hint?.reps ?? 0) > a.hi ? `다음 무게는 아직 커요. 이 무게로 ${same!.hint!.reps}회까지` : "다음엔 한 단계 무겁게")); continue; }
    if (rise > 0) { put(move > 0 ? "up" : "push", `${nth(hi)}가 앞 세트보다 ${rise}회 더 나왔어요. 첫 세트에 힘이 남았다는 뜻이에요.`, next || "첫 세트부터 1개만 남을 때까지"); continue; }
    const lax = w.filter((q) => q.rir >= 3).length; if (lax > w.length / 2) { put("push", `${w[0].rir}회를 남기고 멈췄어요.`, next || "1개만 남을 때까지 밀어 보세요"); continue; }
    if (miss) { put("down", `${nth(miss)}가 목표 ${miss.lo}회보다 ${miss.lo - miss.reps}회 모자랐어요.`, move < 0 ? `다음엔 ${show(to!)}로 낮춰서 횟수부터` : `무게는 그대로, ${miss.lo}회부터 채우세요`); continue; }
    if (fall >= 3 && !short(low)) { put("rest", `${nth(low)}에서 ${fall}회나 떨어졌어요.`, low.gap ? `${time(low.due! + 30)}로 30초 더 쉬어 보세요` : "30초쯤 더 쉬어 보세요", false); continue; }
    if (fall >= 2 && short(low)) { put("rest", `${time(near(low.gap!))}만 쉬어서 ${nth(low)}가 ${fall}회 줄었어요.`, `${rest(low.due!)} 쉬세요`, false); continue; }
    if (hist.length >= 3) { const b = hist.slice(-3).map((h) => best(h.x)); if (b[2] < b[1] * 0.99 && b[1] < b[0] * 0.99) { put("down", "두 번 이어서 기록이 내려갔어요. 지친 상태일 수 있어요.", "다음엔 2개를 남기고, 하루 더 쉬는 것도 좋아요", false); continue; } }
    if (move > 0) { put("up", now > Math.max(0, ...old) * 1.001 && old.length ? "최고 기록이에요." : "목표를 채웠어요.", next); continue; }
    if (stalled(hist)) { const end = w.at(-1)!.rir === 0; put("push", "세 번째 제자리예요.", end ? "강도는 충분하니 한 세트만 더해 보세요" : "마지막 세트만 더는 못 들 때까지", false); continue; }
    const record = old.length > 0 && now > Math.max(...old) * 1.001; put("good", record ? "최고 기록이에요." : w.length > 1 && fall > 0 ? "알맞게 힘들었어요. 강도가 좋아요." : "목표 안에서 잘했어요.", body && !top.kg ? "다음엔 1회 더" : "이대로 가요");
  }
  const rank: Record<Tone, number> = { stop: 0, up: 1, push: 2, rest: 3, down: 4, good: 5 };
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
}
/** 맨 위 한 줄 */
export function headline(a: Advice[]): string {
  const n = (t: Tone) => a.filter((q) => q.tone === t).length, up = a.filter((q) => (q.to ?? 0) > (q.from ?? 0)).length, rest = n("rest"), push = n("push");
  if (n("stop")) return "아픈 곳부터 챙기세요"; if (up && up === a.length) return "전부 더 무겁게"; if (up) return `${up}종목은 더 무겁게`; if (rest * 2 > a.length) return "휴식만 맞추면 돼요"; if (push * 2 > a.length) return "한 개만 더 밀어요"; if (n("down") * 2 > a.length) return "조금 가볍게 다시"; return "좋아요, 이대로";
}
