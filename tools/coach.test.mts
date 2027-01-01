import assert from "node:assert";
(globalThis as any).localStorage = { getItem: () => null, setItem() {} };
const { next, plan, past, learning, needDeload, stalled } = await import("../src/coach");
const { LIBRARY, ROUTINE } = await import("../src/data");
const { alternatives, find, hardSets, volume, toText } = await import("../src/store");
const e = LIBRARY.find((x) => x.id === "machine_press")!;
const ses = (d: number, sets: [string, number, number, number?][], o: any = {}): any => ({ id: "" + d, day: "ua", name: "상체 A", start: Date.now() - d * 864e5, end: Date.now() - d * 864e5 + 36e5, cond: 3, sore: [], ex: [{ uid: "a", ex: o.ex ?? "machine_press", feel: o.feel, call: o.call, sets: sets.map(([kind, kg, reps, rir = 1]) => ({ kind, kg, reps, rir, done: true, lo: 8, hi: 12 })) }], ...o.s });
const n = (k: "t" | "m", s: any[], c = true) => next(e, k, past(s, "machine_press"), c);
assert.equal(n("m", []).kg, null);
assert.equal(n("m", [ses(3, [["m", 60, 12], ["m", 60, 12]])], false).kg, 60, "첫 주에는 그대로");
let r = n("m", [ses(3, [["m", 60, 12], ["m", 60, 11]])]); assert.equal(r.kg, 65); assert.equal(r.call!.dir, "up"); console.log("12회 →", r);
r = n("m", [ses(3, [["m", 60, 9], ["m", 60, 8]])]); assert.equal(r.call!.dir, "hold"); assert.equal(r.reps, 10); console.log("9회 →", r);
r = n("m", [ses(3, [["m", 60, 7], ["m", 60, 6]])]); assert.equal(r.call!.dir, "down"); assert.ok(r.kg! < 60); console.log("7회 →", r);
r = n("m", [ses(3, [["m", 60, 10, 4]])]); assert.equal(r.call!.dir, "up"); console.log("10회 @4RIR →", r);
r = n("m", [ses(3, [["m", 60, 12]], { feel: "pain" })]); assert.equal(r.kg, 50);
r = n("t", [ses(3, [["t", 80, 7]])]); assert.equal(r.kg, 85); console.log("탑 7회 →", r);
for (let kg = 5; kg <= 200; kg += 5) for (let reps = 1; reps <= 20; reps++) for (const k of ["t", "m"] as const) { const q = n(k, [ses(3, [[k, kg, reps]])]); assert.ok(q.kg! >= 0 && q.kg! <= Math.max(kg + 5, kg * 1.1) + 1e-6, `${kg}x${reps}`); }
const item = ROUTINE()[0].items[0];
let p = plan(e, item, [ses(9, [["t", 80, 7], ["m", 60, 12]])], { coaching: true, cond: 3, sore: false, deload: false }); console.log(p.sets.map((s) => `${s.kind}${s.kg}x${s.hint!.reps}@${s.rir}`).join(" "));
assert.deepEqual(p.sets.map((s) => s.kind).join(""), "wtm");
p = plan(e, item, [ses(9, [["t", 80, 7], ["m", 60, 12]])], { coaching: true, cond: 1, sore: true, deload: false }); assert.equal(p.sets.filter((s) => s.kind === "m").length, 1); assert.equal(p.call!.dir, "deload");
const flat = [20, 16, 12, 8, 4].map((d) => ses(d, [["m", 60, 9]])); assert.ok(stalled(past(flat, "machine_press")));
p = plan(e, item, flat, { coaching: true, cond: 3, sore: false, deload: false }); assert.equal(p.sets.at(-1)!.rir, 0, "정체면 마지막 세트를 실패까지");
assert.ok(Math.abs(learning([ses(3.5, [["m", 1, 1]])]) - 0.5) < 0.01); assert.equal(learning([ses(8, [["m", 1, 1]])]), 1);
assert.equal(needDeload([]), false);
console.log("레그 익스텐션 대체:", alternatives(find("leg_extension")!).map((a) => `${a.e.name} ${Math.round(a.fit * 100)}`).join(", "));
assert.ok(alternatives(find("leg_extension")!).slice(0, 4).every((a) => a.e.kind === "iso" && a.e.main === "quads"));
for (const x of LIBRARY) if (alternatives(x).length < 1) console.log("대체 없음", x.name);
console.log(alternatives(find("smith_squat")!).map((a) => a.e.name).join(", "));
console.log(toText(ses(0, [["w", 40, 6, 6], ["t", 80, 7], ["m", 60, 12]]))); assert.equal(volume(ses(0, [["w", 40, 6], ["t", 80, 7]])), 800); console.log(hardSets([ses(0, [["t", 80, 7], ["m", 60, 12]])]));

// 글 → 기록 왕복
const { parseText, allText, merge, set, get, custom, series } = await import("../src/store");
const mine = custom("내 케이블 플라이", "chest", "iso", "cable", 1, 2.5);
const A: any = { ...ses(3, [["w", 40, 6, 6], ["t", 82.5, 7, 0], ["m", 60, 12, 2]], { feel: "heavy" }), id: "A", goal: { ex: 3, sets: 6, reps: 60 }, cond: 2, sore: ["upper_back", "chest"] };
A.ex.push({ uid: "z", ex: "reverse_nordic", sets: [{ kind: "t", kg: 0, reps: 10, rir: 1, done: true, lo: 8, hi: 10 }, { kind: "m", kg: 2.5, reps: 9, rir: 1, done: true, lo: 10, hi: 15 }] });
A.ex.push({ uid: "y", ex: mine.id, feel: "light", sets: [{ kind: "m", kg: 15, reps: 12, rir: 1, done: true, lo: 10, hi: 15 }] });
const B: any = { ...ses(1, [["m", 60, 12]]), id: "B", name: "하체 A", day: "la" };
set(() => ({ sessions: [A, B], custom: [mine] }));
const text = allText(); console.log(text.split("\n\n\n")[0]);
const shape = (s: any, f: any) => ({ name: s.name, day: s.day, start: Math.floor(s.start / 6e4), end: Math.floor(s.end / 6e4), goal: s.goal, cond: s.cond, sore: [...s.sore].sort(), ex: s.ex.map((x: any) => ({ n: f(x.ex).name, k: f(x.ex).kind, m: f(x.ex).main, l: f(x.ex).load, feel: x.feel, sets: x.sets.map((q: any) => [q.kind, q.kg, q.reps, q.rir]) })) });
const want = [A, B].map((s) => shape(s, (i: string) => find(i)));
assert.equal(parseText(text).sessions.length, 0, "이미 있는 기록은 건너뜀");
set(() => ({ sessions: [], custom: [] })); const im = parseText(text); merge(im);
assert.deepEqual(JSON.parse(JSON.stringify(get().sessions.map((s) => shape(s, (i: string) => find(i))))), JSON.parse(JSON.stringify(want)));
const hand = parseText("2026-11-03 가슴\n벤치 프레스\n80kg x 7\n본 60 x 10\n60kg 12회\n이상한 스쿼트\n100kg × 5회");
assert.equal(hand.sessions[0].ex[0].ex, "bench_press"); assert.equal(hand.sessions[0].ex[0].sets.length, 3); assert.equal(hand.made[0].main, "quads");
set((s) => ({ settings: { ...s.settings, unit: "lb" } })); const lb = allText(); set(() => ({ sessions: [], custom: [] })); assert.ok(Math.abs(parseText(lb).sessions[0].ex[0].sets[1].kg! - 82.5) < 0.05);
set((s) => ({ settings: { ...s.settings, unit: "kg" }, sessions: [A, B] }));
for (const sp of ["day", "week", "month", "year"] as const) { const q = series(get().sessions, sp, "kg"); assert.ok(Math.abs(q.b.reduce((a, x) => a + x.v, 0) - volume(A) - volume(B)) < 1e-6, sp); }
console.log("통과");
{ const { begin, setKg, get, today } = await import("../src/store"); begin({ ...today(get()), items: [{ uid: "q", ex: "bench_press", w: 1, t: 1, m: 2 }] }, 3, []); const { set } = await import("../src/store");
  set((s) => ({ active: { ...s.active!, ex: s.active!.ex.map((x, i) => (i ? x : { ...x, sets: x.sets.map((q, n) => ({ ...q, kg: [45, 85, 70, 70][n] })) })) } }));
  setKg(0, 0, 45); assert.deepEqual(get().active!.ex[0].sets.map((q) => q.kg), [45, 85, 70, 70], "웜업 무게를 덮어쓰지 않음");
  setKg(0, 2, 75); assert.deepEqual(get().active!.ex[0].sets.map((q) => q.kg), [45, 85, 75, 75], "본세트는 이어짐"); console.log("이어쓰기 통과"); }

// 채널 기준 세트와 지난 기록 고치기
{ const S = await import("../src/store"); const { plan, range } = await import("../src/coach"); const { LIBRARY, ROUTINE, newItem } = await import("../src/data");
  const e = (id: string) => LIBRARY.find((x) => x.id === id)!, o = { coaching: true, cond: 3, sore: false, deload: false }, rirs = (id: string, q = o) => plan(e(id), newItem(e(id)), [], q).sets.filter((z) => z.kind !== "w").map((z) => z.rir);
  assert.deepEqual([range(e("bench_press"), "t"), range(e("bench_press"), "m")], [[5, 7], [8, 10]]); assert.deepEqual(rirs("cable_lateral"), [1, 0]); assert.deepEqual(rirs("bench_press"), [1, 1]); assert.deepEqual(rirs("sissy_squat"), [1, 1]); assert.deepEqual(rirs("cable_lateral", { ...o, deload: true }).includes(0), false);
  const w: Record<string, number> = {}; for (const d of ROUTINE()) for (const i of d.items) for (const [p, k] of Object.entries(S.parts(e(i.ex)))) if (k >= 0.75) w[p] = (w[p] ?? 0) + i.t + i.m; console.log("주당 직접 세트", w);
  S.set(() => ({ sessions: [A, B] })); const g = () => S.get().sessions.find((s) => s.id === "A")!, v = volume(g());
  S.pastSet("A", 0, 1, { kg: 90 }); assert.equal(volume(g()), v + 7.5 * 7); S.pastAdd("A", 0, "m"); assert.equal(g().ex[0].sets.length, 4); S.pastSet("A", 0, 3, null); assert.equal(g().ex[0].sets.length, 3);
  S.pastEx("A", e("bench_press"), 0); assert.equal(g().ex[0].ex, "bench_press"); const t = g().start - 864e5, len = g().end! - g().start; S.pastWhen("A", t); assert.equal(g().end! - g().start, len); S.pastMin("A", 45); assert.equal(g().end! - g().start, 45 * 6e4);
  S.removeSession("A"); assert.equal(S.get().sessions.length, 1); console.log("기록 수정 통과"); }

// 옛 기록: 읽기, 시작 무게, 탑세트에 맞춰 본세트 고치기, 합치기
{ const S = await import("../src/store"); const { startOf } = await import("../src/base"); const { LIBRARY } = await import("../src/data"); const e = (id: string) => LIBRARY.find((x) => x.id === id)!;
  S.set(() => ({ sessions: [], custom: [], active: null, gone: [] })); const d = new Date(Date.now() - 5 * 864e5), day = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
  const i = S.readAny([{ name: `${day} (화).md`, text: "벤치 40~45kg 6회 1세트\n3회 4세트\n\n레그프레스 20kg 원판 8개 8회 3세트\n9회 1세트\n러닝 강도 8 3분\n덤벨프레스 왼오 각 17.5kg 9회 3세트 (1세트는 10회)\n푸쉬업 37개" }, { name: "a.md", text: `[운동 - Day1] ${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일\n45분\n\n스쿼트\n60kg x 5회\n80kg x 5회\n80kg x 5회\n\n풀업 (턱걸이)\n10회\n\n처음 보는 운동\n10kg x 5회\n\n총 볼륨: 1kg\n#짐워크` }, { name: "2026 2월 수입 지출.md", text: "커피 3회" }]);
  assert.equal(i.sessions.length, 2); const m = i.sessions[0], g = (id: string, s = m) => s.ex.find((x) => x.ex === id)!.sets.map((q) => `${q.kg}x${q.reps}`).join(" ");
  assert.equal(g("bench_press"), "45x6 45x3 45x3 45x3 45x3"); assert.equal(g("leg_press"), "160x8 160x8 160x8 160x9"); assert.equal(g("db_bench"), "17.5x9 17.5x9 17.5x10"); assert.equal(g("push_up"), "0x37"); assert.deepEqual(i.sessions[1].ex[0].sets.map((q) => q.kind), ["w", "t", "m"]); assert.equal(i.made[0].name, "처음 보는 운동");
  S.merge(i); assert.equal(startOf(e("bench_press"), S.get().sessions)!.how, "same"); assert.equal(startOf(e("smith_bench"), S.get().sessions)!.how, "near"); assert.equal(startOf(e("wrist_curl"), S.get().sessions), null); assert.ok(startOf(e("bench_press"), S.get().sessions)!.one < 45 * 1.4);
  assert.equal(S.readAny([{ name: "x.md", text: S.allText() }]).sessions.length, 0, "글로 되돌려도 겹치지 않음");
  S.begin({ id: "t", name: "t", dow: 0, items: [{ uid: "u", ex: "bench_press", w: 1, t: 1, m: 2 }] }, 3, []); S.setKg(0, 1, 90); S.guessMain(0, 90, 7, 1); assert.deepEqual(S.get().active!.ex[0].sets.slice(2).map((q) => q.kg), [85, 85]);
  S.set(() => ({ active: null })); const all = JSON.parse(JSON.stringify(S.get())), id = all.sessions[0].id; S.removeSession(id); assert.equal(S.absorb(all), 0, "지운 기록은 되살아나지 않음"); assert.equal(S.get().sessions.length, 1); console.log("가져오기 통과"); }
