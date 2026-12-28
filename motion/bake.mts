// 운동 동작을 굽는다: 손·발·골반이 지나갈 자리만 적으면 관절 각도는 여기서 푼다.
// 단위 m, +Y 위, +Z 정면, 오른쪽이 -X. 바닥 y=0. s=0 근육이 늘어난 지점, s=1 수축 지점.
import * as THREE from "three";
import { readFileSync, writeFileSync } from "node:fs";
import { Rig, type Angles } from "../src/engine/rig";
import type { Meta } from "../src/engine/meta";
import { MOTIONS, type Frame, type Target, type V, type Prop, type Ctx } from "./motions.mts";

const meta = JSON.parse(readFileSync("src/engine/meta.json", "utf8")) as Meta;
const rig = new Rig(meta);
const FLOOR = 0.075;
const K = 13;
const v = (a: V) => new THREE.Vector3(...a);
const idx = (n: string) => rig.index.get(n)!;
const grip = JSON.parse(readFileSync("motion/grip.json", "utf8")) as Record<string, Record<string, number>>;

const ARM: [string, string, number, number][] = [ // 관절, 회전, 중립값, 중립으로 당기는 힘
  ["upper_arm_r", "flexion", 0, 0.0004], ["upper_arm_r", "abduction", 0, 0.0004], ["upper_arm_r", "rotation", 0, 0.0006],
  ["forearm_r", "flexion", 10, 0.0002], ["radius_r", "supination", -70, 0.0006], ["hand_r", "flexion", -4, 0.006], ["hand_r", "deviation", 0, 0.008],
];
const LEG: [string, string, number, number][] = [
  ["thigh_r", "flexion", 0, 0.0002], ["thigh_r", "abduction", 5, 0.001], ["thigh_r", "rotation", 0, 0.001],
  ["shin_r", "flexion", 3, 0.0002], ["foot_r", "dorsiflexion", 0, 0.0004], ["foot_r", "inversion", 0, 0.004],
];

type W = ReturnType<Rig["world"]>;
const palm = (w: W) => { const a = meta.anchors.palm_r, h = idx("hand_r"); return v(a.offset!).applyQuaternion(w.rotation[h]).add(w.position[h]); };
const alongOf = (w: W) => v(meta.anchors.palm_r.along!).applyQuaternion(w.rotation[idx("hand_r")]);
const TOE = new THREE.Vector3(-0.43, -0.03, 0.9).normalize();

function residual(kind: "arm" | "leg", w: W, t: Target): number[] {
  const out: number[] = [];
  const at = (n: string) => w.position[idx(n)];
  const put = (d: THREE.Vector3, k: number) => out.push(d.x * k, d.y * k, d.z * k);
  if (kind === "arm") {
    if (t.at) put(palm(w).sub(v(t.at)), 10);
    if (t.along) put(alongOf(w).sub(v(t.along).normalize()), 0.55);
    if (t.back) put(v(meta.anchors.palm_r.back!).applyQuaternion(w.rotation[idx("hand_r")]).sub(v(t.back).normalize()), 0.3);
    if (t.mid) put(at("forearm_r").clone().sub(v(t.mid)), 8);
    if (t.pole) bend(at("upper_arm_r"), at("forearm_r"), at("hand_r"), t.pole);
  } else {
    if (t.at) put(at("foot_r").clone().sub(v(t.at)), 10);
    if (t.mid) put(at("shin_r").clone().sub(v(t.mid)), 10);
    if (t.pole) bend(at("thigh_r"), at("shin_r"), at("foot_r"), t.pole);
    if (t.toe) put(TOE.clone().applyQuaternion(w.rotation[idx("foot_r")]).sub(v(t.toe).normalize()), 0.5);
    if (t.sole) put(new THREE.Vector3(0, 1, 0).applyQuaternion(w.rotation[idx("foot_r")]).sub(v(t.sole).normalize()), 0.5);
  }
  function bend(a: THREE.Vector3, m: THREE.Vector3, b: THREE.Vector3, pole: V) {
    const line = b.clone().sub(a).normalize();
    const e = m.clone().sub(a); e.addScaledVector(line, -e.dot(line));
    const p = v(pole); p.addScaledVector(line, -p.dot(line)).normalize();
    put(e.clone().sub(p.multiplyScalar(e.length())), 2);
  }
  return out;
}

function solveLimb(kind: "arm" | "leg", base: Angles, pelvis: THREE.Vector3, t: Target, seeds: number[][]) {
  const vars = kind === "arm" ? ARM : LEG;
  const set = (x: number[]): Angles => {
    const a: Angles = { ...base };
    vars.forEach(([j, d], i) => { a[j] = { ...a[j], [d]: x[i] }; });
    return a;
  };
  const world = (x: number[]) => place(set(x), pelvis);
  const lim = vars.map(([j, d]) => rig.limit(idx(j), d));
  const f = (x: number[]) => {
    const r = residual(kind, world(x), t);
    vars.forEach(([, , n, k], i) => { const nn = t.neutral?.[vars[i][1]] ?? n; r.push((x[i] - nn) * k); r.push(Math.max(0, lim[i][0] - x[i], x[i] - lim[i][1]) * 0.05); });
    return r;
  };
  const cost = (r: number[]) => r.reduce((s, a) => s + a * a, 0);
  let best: { x: number[]; c: number } | null = null;
  for (const seed of seeds) {
    let x = [...seed], r = f(x), c = cost(r), mu = 1e-3;
    for (let it = 0; it < 45; it++) {
      const J = x.map((_, i) => { const y = [...x]; y[i] += 0.2; return f(y).map((a, k) => (a - r[k]) / 0.2); });
      const n = x.length;
      const A = J.map((ji) => J.map((jk) => ji.reduce((s, a, k) => s + a * jk[k], 0)));
      const g = J.map((ji) => -ji.reduce((s, a, k) => s + a * r[k], 0));
      const M = A.map((row, i) => [...row.map((a, k) => (i === k ? a * (1 + mu) + 1e-10 : a)), g[i]]);
      for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; for (let k = 0; k < n; k++) if (k !== i) { const q = M[k][i] / M[i][i]; for (let l = i; l <= n; l++) M[k][l] -= q * M[i][l]; } }
      const step = M.map((row, i) => THREE.MathUtils.clamp(row[n] / row[i], -40, 40));
      const y = x.map((a, i) => a + step[i]), ry = f(y), cy = cost(ry);
      if (cy < c) { const gain = c - cy; x = y; r = ry; c = cy; mu = Math.max(1e-7, mu / 4); if (gain < 1e-10) break; } else { mu *= 6; if (mu > 1e6) break; }
    }
    if (!best || c < best.c - 1e-6) best = { x, c };
  }
  return best!;
}

function place(a: Angles, pelvis: THREE.Vector3): W {
  const q = rig.solve(a);
  const w = rig.world(q);
  const d = pelvis.clone().sub(w.position[idx("pelvis")]);
  w.position.forEach((p) => p.add(d));
  return w;
}

const SIDE = new Set(["side_bend", "rotation"]);
const trunk = (f: Frame, flip = 1): Angles => {
  const a: Angles = { root: { flexion: f.pitch ?? 0 } };
  const sp = f.spine ?? 0, sb = (f.bend ?? 0) * flip;
  for (let i = 1; i <= 5; i++) a[`spine_0${i}`] = { flexion: sp / 5, side_bend: sb / 5 };
  const n = f.neck ?? 0;
  for (const j of ["neck_01", "neck_02", "head"]) a[j] = { flexion: n / 3 };
  for (const side of ["r", "l"]) {
    a[`scapula_${side}`] = { protraction: f.protract ?? 0 };
    a[`shoulder_${side}`] = { elevation: f.shrug ?? 0 };
  }
  return a;
};
const ARM_SEEDS = [[20, 20, 0, 60, -80, 0, 0], [90, 30, -30, 60, -120, 0, 0], [150, 10, 0, 40, -80, 0, 0], [-30, 20, 0, 60, -80, 0, 0], [40, 70, 40, 90, -150, 0, 0], [90, 60, 60, 100, -30, 0, 0], [100, 20, -60, 110, -60, 0, 0]];
const LEG_SEEDS = [[10, 5, 0, 10, 0, 0], [90, 10, 0, 90, 0, 0], [-20, 5, 0, 60, 0, 0], [110, 15, 5, 120, 15, 0]];
const mirror = (t: Target): Target => Object.fromEntries(Object.entries(t).map(([k, a]) => [k, Array.isArray(a) ? [-a[0], a[1], a[2]] : a])) as Target;

const out: Record<string, unknown> = {};
const only = process.argv.slice(2);
if (only.length) { try { Object.assign(out, JSON.parse(readFileSync("src/engine/motions.json", "utf8"))); } catch { /* 처음 */ } }
let bad = 0;
for (const [id, make] of Object.entries(MOTIONS)) {
  if (only.length && !only.includes(id)) continue;
  const m = make();
  const seeds: Record<string, number[]> = {};
  const frames: Angles[] = [], pel: number[][] = [], props: Prop[][] = [];
  let worst = 0, at = "";
  for (let k = 0; k < K; k++) {
    const s = k / (K - 1);
    const f = m.frame(s);
    const p = v(f.pelvis); p.y -= FLOOR;
    const shift = (t: Target): Target => ({ ...t, at: t.at && [t.at[0], t.at[1] - FLOOR, t.at[2]], mid: t.mid && [t.mid[0], t.mid[1] - FLOOR, t.mid[2]] });
    const angles = trunk(f);
    const done: Angles = trunk(f);
    for (const [kind, spec] of [["arm", f.hand], ["leg", f.foot]] as const) {
      for (const side of ["r", "l"] as const) {
        const given = kind === "arm" ? (side === "l" ? f.handL ?? spec : spec) : (side === "l" ? f.footL ?? spec : spec);
        if (!given) continue;
        // 왼쪽은 거울상으로 오른쪽처럼 푼다
        const own = side === "l" && (kind === "arm" ? f.handL : f.footL);
        if (side === "l" && !own && !f.bend) { // 대칭
          for (const j of kind === "arm" ? ["upper_arm", "forearm", "radius", "hand"] : ["thigh", "shin", "foot"]) done[`${j}_l`] = { ...done[`${j}_r`] };
          continue;
        }
        const t = shift(own ? mirror(given) : given);
        const key = kind + side;
        const sol = solveLimb(kind, side === "l" ? trunk(f, -1) : angles, side === "l" ? new THREE.Vector3(-p.x, p.y, p.z) : p, t, seeds[key] ? [seeds[key]] : kind === "arm" ? ARM_SEEDS : LEG_SEEDS);
        seeds[key] = sol.x;
        (kind === "arm" ? ARM : LEG).forEach(([j, d], i) => { const n = j.replace(/_r$/, `_${side}`); done[n] = { ...done[n], [d]: sol.x[i] }; });
        if (t.wrist !== undefined) done[`hand_${side}`] = { ...done[`hand_${side}`], flexion: t.wrist };
        // 확인: 목표에서 얼마나 떨어졌나
        const w = place(Object.assign(side === "l" ? trunk(f, -1) : trunk(f), Object.fromEntries((kind === "arm" ? ARM : LEG).map(([j]) => [j, done[j.replace(/_r$/, `_${side}`)]]))), side === "l" ? new THREE.Vector3(-p.x, p.y, p.z) : p);
        const off = Math.max(t.at ? (kind === "arm" ? palm(w) : w.position[idx("foot_r")].clone()).distanceTo(v(t.at)) : 0, t.mid ? w.position[idx(kind === "arm" ? "forearm_r" : "shin_r")].distanceTo(v(t.mid)) : 0);
        if (off > worst && t.wrist === undefined) { worst = off; at = `${key}@${s.toFixed(2)}`; }
      }
    }
    if (f.toes !== undefined) for (const x of ["r", "l"]) done[`toes_${x}`] = { extension: f.toes };
    if (f.grip !== false) for (const [j, a] of Object.entries(grip)) done[j] = a;
    const w = place(done, p);
    const lift = (q: THREE.Vector3): V => [q.x, q.y + FLOOR, q.z];
    const hand = (x: "r" | "l") => { const a = meta.anchors[`palm_${x}`], h = idx(`hand_${x}`); return { p: lift(v(a.offset!).applyQuaternion(w.rotation[h]).add(w.position[h])), along: v(a.along!).applyQuaternion(w.rotation[h]).toArray() as V }; };
    const j = (n: string) => lift(w.position[idx(n)].clone());
    props.push(m.props?.({ s, r: hand("r"), l: hand("l"), j, f } as Ctx) ?? []);
    frames.push(done); pel.push([...p.toArray()]);
  }
  // 각도: [관절.회전] 이름 목록과 프레임별 값
  const names = [...new Set(frames.flatMap((a) => Object.entries(a).flatMap(([j, d]) => Object.keys(d).map((r) => `${j}.${r}`))))].filter((n) => !(n.split(".")[0] in grip));
  const get = (a: Angles, n: string) => { const [j, d] = n.split("."); return a[j]?.[d] ?? 0; };
  const r1 = (x: number) => Math.round(x * 10) / 10, r3 = (x: number) => Math.round(x * 1000) / 1000;
  const moving = names.filter((n) => frames.some((a) => Math.abs(get(a, n) - get(frames[0], n)) > 0.05));
  const still = Object.fromEntries(names.filter((n) => !moving.includes(n) && Math.abs(get(frames[0], n)) > 0.05).map((n) => [n, r1(get(frames[0], n))]));
  const flat = (p: Prop) => p.v.flat().map(r3);
  const pr = props[0].map((p, i) => { const all = props.map((q) => flat(q[i])); const same = all.every((a) => a.every((x, k) => Math.abs(x - all[0][k]) < 0.0015)); return { k: p.k, o: p.o, v: same ? [all[0]] : all }; });
  out[id] = { cam: m.cam, grip: m.frame(0).grip !== false ? 1 : 0, still, names: moving, a: frames.map((a) => moving.map((n) => r1(get(a, n)))), p: pel.map((a) => a.map(r3)), props: pr, tempo: m.tempo };
  if (worst > 0.03) bad++;
  console.log(id.padEnd(22), (worst * 100).toFixed(1).padStart(5), "cm", at, worst > 0.03 ? "  <<<" : "");
}
writeFileSync("src/engine/motions.json", JSON.stringify(out));
console.log(Object.keys(out).length, "motions", bad, "off target");
