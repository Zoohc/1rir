// 화면 확인용 가상 기록 (앱에는 들어가지 않음)
import { writeFileSync } from "node:fs";
(globalThis as any).localStorage = { getItem: () => null, setItem() {} };
const S = await import("../src/store"); const { plan } = await import("../src/coach");
const base: Record<string, number> = { machine_press: 70, incline_db_fly: 12, one_arm_pulldown: 27.5, tbar_row: 50, smith_ohp: 40, cable_lateral: 6, incline_curl: 9, overhead_cable_ext: 25, smith_squat: 90, rdl: 80, reverse_nordic: 0, lying_curl: 40, standing_calf: 90, neutral_pulldown: 60, reverse_pec_deck: 17.5, db_lateral: 9, preacher_curl: 25, overhead_db_ext: 9, hack_squat: 100, split_squat: 14, sissy_squat: 0, seated_curl: 45, seated_calf: 40 };
let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
const now = Date.now(), monday = S.weekStart(now);
for (let w = +(process.argv[2] ?? 7); w >= 1; w--) S.get().routine.forEach((d, di) => {
  const at = monday - w * 7 * 864e5 + ((d.dow + 6) % 7) * 864e5 + 19.2 * 36e5; if (at > now) return;
  const real = Date.now; Date.now = () => at; const cond = rnd() < 0.15 ? 2 : 3; S.begin(d, cond, []); Date.now = real;
  const a = S.get().active!; a.start = at;
  for (const x of a.ex) { const e = S.find(x.ex)!; const cap = (base[x.ex] * (1 + (7 - w) * 0.022)) * (1 + 8 / 30); for (const [i, q] of x.sets.entries()) { const kg = q.hint?.kg ?? Math.round((base[x.ex] * (q.kind === "w" ? 0.6 : q.kind === "t" ? 1 : 0.8)) / e.step) * e.step; const reps = q.kind === "w" ? q.hint!.reps : e.load === "body" && !kg ? 8 + Math.floor((7 - w) * 0.8 + rnd() * 2) : Math.max(3, Math.min(q.hi + 1, Math.floor((cap / Math.max(kg, 1) - 1) * 30 - (q.kind === "m" ? i * 0.6 : 0) + rnd() * 1.2 - 0.6))); Object.assign(q, { kg, reps, done: true }); } x.feel = rnd() < 0.15 ? "heavy" : rnd() < 0.2 ? "light" : "good"; }
  S.set((s) => ({ active: null, sessions: [...s.sessions, { ...a, end: at + (52 + rnd() * 24) * 6e4 }] }));
});
writeFileSync("/tmp/seed.js", `if(!localStorage.getItem("1rir"))localStorage.setItem("1rir", ${JSON.stringify(JSON.stringify(S.get()))})`);
console.log(S.get().sessions.length, "sessions"); console.log(["machine_press", "smith_squat"].map((id) => S.get().sessions.filter((s) => s.ex.some((x) => x.ex === id)).map((s) => s.ex.find((x) => x.ex === id)!.sets.filter((q) => q.kind !== "w").map((q) => q.kg + "x" + q.reps).join(" ")).join(" | ")).join("\n"));
