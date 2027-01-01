// 피드백, 실제 휴식, 맨몸 무게, 웜업, 루틴 옮기기
import assert from "node:assert"; (globalThis as any).localStorage = { getItem: () => null, setItem() {} };
const S = await import("../src/store"), { judge, headline } = await import("../src/judge"), C = await import("../src/coach"), { ROUTINE, OLD } = await import("../src/data");
type Q = [string, number, number, number?, number?]; const H = 36e5, T = 1.8e12;
const ses = (d: number, ex: string, sets: Q[], o: any = {}): any => ({ id: ex + d, day: "x", name: "x", start: T - d * 864e5, end: T - d * 864e5 + H, cond: 3, sore: [], ex: [{ uid: "a", ex, feel: o.feel, bw: o.bw, sets: sets.map(([kind, kg, reps, rir = 1, gap]) => { const [lo, hi] = C.range(S.find(ex)!, kind as any); return { kind, kg, reps, rir, done: true, lo, hi, ...(gap ? { gap, due: kind === "t" ? 60 : 90 } : {}) }; }) }] });
const say = (s: any, old: any[] = []) => { const a = judge(s, [...old, s], (i) => S.find(i), (k) => k + "kg")[0]; console.log(" ", a.tone, "|", a.line, a.todo, a.to !== undefined ? `(${a.from}→${a.to})` : ""); return a; };
const B = "bench_press"; let a = say(ses(0, B, [["m", 60, 8, 1], ["m", 60, 10, 1, 95]])); assert.ok(["up", "push"].includes(a.tone)); assert.match(a.line, /2회 더/);
a = say(ses(0, B, [["m", 60, 8, 1], ["m", 60, 10, 1, 250]])); assert.equal(a.tone, "rest"); assert.match(a.line, /4분 10초/); assert.equal(a.to, undefined);
a = say(ses(0, B, [["t", 70, 10, 1], ["m", 60, 10, 1, 100]])); assert.equal(a.tone, "up"); assert.match(a.line, /3회 넘겼/); assert.ok(a.to! > 70);
a = say(ses(0, B, [["m", 60, 8, 1], ["m", 60, 8, 1, 95]])); assert.equal(a.tone, "good", "줄지 않아도 목표 안이면 잘한 것");
a = say(ses(0, B, [["m", 60, 10, 1], ["m", 60, 6, 1, 35]])); assert.equal(a.tone, "rest"); assert.equal(a.to, undefined);
a = say(ses(0, B, [["t", 80, 3, 1], ["m", 60, 8, 1, 100]])); assert.equal(a.tone, "down"); assert.ok(a.to! < 80);
a = say(ses(0, B, [["t", 80, 6, 1]], { feel: "pain" })); assert.equal(a.tone, "stop");
a = say(ses(0, B, [["t", 40, 12], ["m", 60, 12], ["m", 80, 8]])); assert.equal(a.tone, "good");
const same = [16, 12, 8, 4].map((d) => ses(d, B, [["t", 80, 6, 1]])); a = say(ses(0, B, [["t", 80, 6, 1]]), same); assert.match(a.line, /제자리/);
a = say(ses(0, "pull_up", [["t", 0, 5, 1], ["m", 0, 8, 1, 100]])); assert.equal(typeof headline([a]), "string");
// 화면의 피드백과 다음에 뜨는 무게가 같다
for (const t of [5, 6, 7, 9, 12]) for (const g of [0, 60, 100, 300]) { const s = ses(0, B, [["t", 80, t], ["m", 70, 9, 1, g]]), q = judge(s, [s], (i) => S.find(i), String)[0], p = C.plan(S.find(B)!, { uid: "a", ex: B, w: 1, t: 1, m: 1 }, [s], { coaching: true, cond: 3, sore: false, deload: false }); if (q.to !== undefined) assert.equal(q.to, p.sets.find((z) => z.kind === "t")!.kg); }
// 오래 쉬고 낸 횟수로는 올리지 않는다
const nx = (g: number) => C.next(S.find(B)!, "m", C.past([ses(1, B, [["t", 80, 6], ["m", 60, 10, 1, g]])], B), true).kg; assert.ok(nx(95)! > 60); assert.equal(nx(300), 60);
// 웜업: 20RM×8, 12RM×6
let p = C.plan(S.find("back_squat")!, { uid: "a", ex: "back_squat", w: 2, t: 1, m: 1 }, [ses(1, "back_squat", [["t", 100, 5, 1], ["m", 80, 8]])], { coaching: true, cond: 3, sore: false, deload: false }); console.log("  웜업", p.sets.map((q) => `${q.kg}x${q.hint!.reps}`).join(" ")); assert.deepEqual(p.sets.slice(0, 2).map((q) => q.hint!.reps), [8, 6]); assert.ok(p.sets[0].kg! < p.sets[1].kg! && p.sets[1].kg! < p.sets[2].kg!);
// 맨몸: 몸무게는 기록에 박히고, 합쳐 적은 62kg 은 더한 무게 0 으로 본다
const up = (o: any) => S.set((s) => ({ settings: { ...s.settings, ...o } })); const P = ses(3, "chin_up", [["t", 62, 7], ["m", 62, 5]]), Z = ses(2, "chin_up", [["t", 0, 7]]); assert.equal(S.volume(Z), 0); up({ body: 62, body0: 62 });
assert.equal(S.volume(P), 62 * 12); assert.equal(S.volume(Z), 62 * 7); up({ body: 70 }); assert.equal(S.volume(Z), 62 * 7, "몸무게를 바꿔도 지난 기록은 그대로"); assert.equal(C.next(S.find("chin_up")!, "t", C.past([P], "chin_up"), true).kg, 5);
p = C.plan(S.find("chin_up")!, { uid: "a", ex: "chin_up", w: 1, t: 1, m: 1 }, [Z], { coaching: true, cond: 3, sore: false, deload: false }); assert.equal(p.bw, 70); assert.ok(p.sets.every((q) => q.kg! >= 0 && q.kg! <= 10));
const W = ses(1, "pull_up", [["t", 10, 8]], { bw: 70 }); assert.ok(C.next(S.find("pull_up")!, "t", C.past([W], "pull_up"), true).kg! <= 17.5); up({ body: undefined, body0: undefined });
// 원판은 5kg 단위. 지난 기록이 62.5 여도 다음 무게에 .5 가 없고, 작은 무게에서 올렸다 내렸다 하지 않는다
for (const ex of [B, "back_squat", "cable_lateral", "preacher_curl", "incline_db_press", "db_lateral", "lying_curl", "leg_press"]) for (const kg of [5, 7.5, 12, 17.5, 20, 42.5, 62.5, 101.25]) for (const r of [3, 6, 8, 10, 12, 15, 20]) for (const cond of [1, 3]) for (const deload of [false, true]) { const e = S.find(ex)!, h = [ses(1, ex, [["t", kg, r], ["m", kg, r]])]; for (const q of C.plan(e, { uid: "a", ex, w: 2, t: 1, m: 2 }, h, { coaching: true, cond, sore: false, deload }).sets) { assert.ok(q.kg! > 0 && Number.isInteger(q.kg!), `${ex} ${kg}x${r} → ${q.kg}`); if (e.step >= 5) assert.equal(q.kg! % 5, 0, `${ex} ${kg}x${r} → ${q.kg}`); } }
{ const e = S.find("preacher_curl")!, h: any[] = [], one = (i: number) => 31 * (1 + 0.006 * i), seen: number[] = []; for (let i = 0; i < 40; i++) { const k = i ? C.next(e, "m", C.past(h, e.id), true).kg! : 20; seen.push(k); h.push(ses(200 - i * 3, e.id, [["m", k, Math.max(1, Math.round(C.repsAt(one(i), k, 1)))]])); } const downs = seen.filter((k, i) => i && k < seen[i - 1]).length; console.log("  컬 40회", seen.join(" ")); assert.ok(downs <= 1); assert.ok(seen.at(-1)! > 20); }
// 실제로 쉰 시간
S.begin({ id: "x", name: "x", dow: 0, items: [{ uid: "u", ex: B, w: 0, t: 1, m: 2 }] }, 3, []); const now = Date.now; let t = now(); Date.now = () => t; S.check(0, 0, 80, 6); t += 184e3; S.check(0, 1, 70, 8); t += 3e3; S.check(0, 2, 70, 8); Date.now = now;
const q = S.get().active!.ex[0].sets; assert.deepEqual([q[1].gap, q[1].due, q[2].gap], [152, 120, undefined]); S.set(() => ({ active: null }));
// 루틴 옮기기: 바꿔 넣은 종목은 남고 세트만 준다. 고친 날은 그대로
const old = () => Object.entries(OLD).map(([id, l], k) => ({ id, name: id, dow: k, items: l.split(",").map((z, n) => { const [ex, c] = z.split(" "); return { uid: `${ex}_${n}abc`, ex, w: +c[0], t: +c[1], m: +c[2] }; }) })), base = { ...S.get(), sets: 2 } as any, sets = (r: any[]) => r.reduce((a, d) => a + d.items.reduce((b: number, i: any) => b + i.t + i.m, 0), 0);
let r = old(); r[0].items[0].ex = "incline_machine"; r[0].items[2].ex = "chin_up"; const act = { id: "now" } as any; let u = S.upgrade({ ...base, routine: r, active: act }); assert.equal(u.active, act); assert.equal(sets(u.routine), 47); assert.deepEqual(u.routine[0].items.map((i) => i.ex), ["incline_machine", "incline_db_fly", "chin_up", "tbar_row", "smith_ohp", "cable_lateral"]); assert.equal(u.routine[0].dow, 0); assert.equal(S.upgrade(u), u);
r = old(); r[0].items[0].m = 4; u = S.upgrade({ ...base, routine: r }); assert.deepEqual(u.routine[0].items, r[0].items); assert.deepEqual(u.routine[1].items, r[1].items); assert.equal(u.routine[2].items.length, 5); assert.equal(sets(ROUTINE()), 47); console.log("피드백 시험 통과");
