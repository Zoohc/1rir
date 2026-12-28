export type V = [number, number, number];
/** at: 손바닥(팔)·발목(다리) 자리, mid: 팔꿈치·무릎 자리, pole: 팔꿈치·무릎이 향할 쪽, along: 손바닥의 새끼손가락 쪽 봉 방향 */
export interface Target { at?: V; mid?: V; pole?: V; along?: V; back?: V; toe?: V; sole?: V; wrist?: number; neutral?: Record<string, number> }
export interface Frame {
  pelvis: V; pitch?: number; spine?: number; bend?: number; neck?: number; protract?: number; shrug?: number; toes?: number; grip?: boolean;
  hand?: Target; handL?: Target; foot?: Target; footL?: Target;
}
export interface Prop { k: "rod" | "box" | "disc" | "cable"; v: V[]; o: number[] }
export interface Ctx { s: number; r: { p: V; along: V }; l: { p: V; along: V }; j: (n: string) => V; f: Frame }
export interface Motion { cam: [number, number, number, number]; tempo?: [number, number]; frame: (s: number) => Frame; props?: (c: Ctx) => Prop[] }

const D = Math.PI / 180;
const mix = (a: number, b: number, s: number) => a + (b - a) * s;
const mv = (a: V, b: V, s: number): V => [mix(a[0], b[0], s), mix(a[1], b[1], s), mix(a[2], b[2], s)];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mid = (a: V, b: V): V => mv(a, b, 0.5);
const norm = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** 몸통 좌표: x 옆, u 척추를 따라 위, f 가슴 앞 */
const T = (pelvis: V, pitch: number) => {
  const c = Math.cos(pitch * D), n = Math.sin(pitch * D);
  const dir = (x: number, u: number, f: number): V => [x, u * c - f * n, u * n + f * c];
  return { at: (x: number, u: number, f: number): V => add(pelvis, dir(x, u, f)), dir };
};
// 소품
const rod = (a: V, b: V, r = 0.014): Prop => ({ k: "rod", v: [a, b], o: [r] });
const cable = (a: V, b: V): Prop => ({ k: "cable", v: [a, b], o: [0.004] });
const disc = (c: V, axis: V, r: number, w: number): Prop => ({ k: "disc", v: [c, norm(axis)], o: [r, w] });
const box = (c: V, pitch: number, size: V): Prop => ({ k: "box", v: [c, [pitch, 0, 0]], o: size });
const X: V = [1, 0, 0];
const barbell = (r: V, l: V, R = 0.2, half = 0.86): Prop[] => {
  const m = mid(r, l);
  return [rod(add(m, X, -half), add(m, X, half)), ...[-1, 1].flatMap((s) => [disc(add(m, X, s * (half - 0.14)), X, R, 0.035), disc(add(m, X, s * (half - 0.09)), X, R * 0.8, 0.03)])];
};
const dumbbell = (h: { p: V; along: V }, k = 1): Prop[] => {
  const a = h.along;
  return [rod(add(h.p, a, -0.09), add(h.p, a, 0.09), 0.013), disc(add(h.p, a, -0.105 * k), a, 0.058 * k, 0.06), disc(add(h.p, a, 0.105 * k), a, 0.058 * k, 0.06)];
};
const handle = (h: { p: V; along: V }) => rod(add(h.p, h.along, -0.065), add(h.p, h.along, 0.065), 0.014);
const stand = (w = 0.12, z = 0.02, out = 14, y = 0.066): Target => ({ at: [-w, y, z], pole: [-Math.sin(out * D), 0.1, 1], toe: [-Math.sin((out + 14) * D), -0.03, Math.cos((out + 14) * D)], sole: [0, 1, 0] });
const seatFeet = (z = 0.46, w = 0.14, y = 0.066): Target => ({ ...stand(w, z, 10, y), pole: [-0.15, 1, 0.5] });
const bench = (pelvis: V, pitch: number, len = 0.8, back = 0.13): Prop[] => { // 등받이 + 좌판
  const t = T(pelvis, pitch);
  return [box(t.at(0, len / 2 - 0.02, -back - 0.03), pitch, [0.3, len, 0.06]), box([0, pelvis[1] - 0.14, pelvis[2] + 0.14], 0, [0.34, 0.06, 0.4])];
};
const NEUTRAL = (d: V): V => [0, -d[2], d[1]]; // 엄지가 위로 오는 중립 그립

const seatedPress = (pitch: number, a: V, b: V, extra: (c: Ctx, p: V, pitch: number) => Prop[], opt: Partial<Target> = {}, y = 0.52) => (): Motion => {
  const pelvis: V = [0, y, 0], t = T(pelvis, pitch);
  return {
    cam: [-38, 6, 0.86, 1.75],
    frame: (s) => ({ pelvis, pitch, neck: -pitch * 0.5, foot: seatFeet(), hand: { at: t.at(...mv(a, b, s)), along: [-1, 0, 0], pole: t.dir(-1, -0.7, -0.4), ...opt } }),
    props: (c) => [...bench(pelvis, pitch), ...extra(c, pelvis, pitch)],
  };
};
const fly = (pitch: number, dumb: boolean, y = 0.52) => (): Motion => {
  const pelvis: V = [0, y, 0], t = T(pelvis, pitch);
  return {
    cam: dumb ? [-30, 22, 0.75, 1.75] : [-28, 14, 0.9, 1.7],
    frame: (s) => { // 어깨를 중심으로 도는 호
      const w = mix(4, 78, s) * D, R = mix(0.5, 0.52, s);
      return { pelvis, pitch, neck: dumb ? 0 : 5, protract: mix(-10, 8, s), foot: seatFeet(dumb && pitch < -70 ? 0.44 : 0.46), hand: { at: t.at(-0.16 - Math.cos(w) * R, 0.44, 0.05 + Math.sin(w) * R), along: t.dir(0, -1, 0), pole: t.dir(-0.4, -0.25, -1) } };
    },
    props: (c) => [...bench(pelvis, pitch), ...(dumb ? [...dumbbell(c.r), ...dumbbell(c.l)] : [handle(c.r), handle(c.l), rod(c.r.p, t.at(-0.2, 0.95, -0.12), 0.018), rod(c.l.p, t.at(0.2, 0.95, -0.12), 0.018), rod(t.at(-0.3, 0.95, -0.12), t.at(0.3, 0.95, -0.12), 0.025)])],
  };
};
const pulldown = (o: { x: number; along: V; one?: boolean; u?: [number, number] }) => (): Motion => {
  const pelvis: V = [0, 0.52, 0];
  const [u0, u1] = o.u ?? [1.0, 0.5];
  return {
    cam: [o.one ? -28 : -38, 4, 1.0, 1.95],
    frame: (s) => {
      const pitch = mix(-3, -13, s), t = T(pelvis, pitch);
      return {
        pelvis, pitch, bend: o.one ? mix(-14, 12, s) : 0, neck: mix(-8, 4, s), shrug: mix(14, -4, s), protract: mix(4, -10, s), foot: seatFeet(0.42),
        hand: { at: t.at(o.x * mix(1, o.one ? 1.05 : 1, s), mix(u0, u1, s), mix(0.12, 0.24, s)), along: o.along, pole: [-1, -0.8, 0.1] },
        handL: o.one ? { at: [0.17, 0.62, 0.3], pole: [1, 0.2, -0.6], along: [1, 0, 0] } : undefined,
      };
    },
    props: (c) => {
      const top: V = o.one ? [c.r.p[0] * 0.7, 2.05, 0.16] : [0, 2.05, 0.16];
      const seat = [box([0, 0.38, 0.1], 0, [0.34, 0.06, 0.4]), rod([-0.24, 0.7, 0.3], [0.24, 0.7, 0.3], 0.05), rod([-0.3, 2.05, 0.16], [0.3, 2.05, 0.16], 0.02)];
      if (o.one) return [...seat, handle(c.r), cable(c.r.p, top)];
      const m = mid(c.r.p, c.l.p);
      return [...seat, ...(Math.abs(o.x) < 0.2 ? [handle(c.r), handle(c.l), rod(add(m, X, -0.13), add(m, X, 0.13))] : [rod(add(m, X, -0.56), add(m, X, 0.56))]), cable(m, top)];
    },
  };
};
/** 팔꿈치를 고정하고 접었다 펴는 운동. d(s): 팔뚝 방향 */
const hinge = (base: (s: number) => Omit<Frame, "hand">, elbow: V | ((s: number) => V), d: (s: number) => V, along: "sup" | "pro" | "neu", props: (c: Ctx) => Prop[], cam: Motion["cam"], one = false, rest?: Target) => (): Motion => ({
  cam,
  frame: (s) => {
    const b = base(s), e = typeof elbow === "function" ? elbow(s) : elbow, w = norm(d(s));
    const at = add(e, w, 0.325);
    return { ...b, hand: { mid: e, at, along: along === "sup" ? [1, 0, 0] : along === "pro" ? [-1, 0, 0] : NEUTRAL(w) }, handL: one ? rest : undefined };
  },
  props,
});
const arc = (a: number, b: number, s: number): V => { const t = mix(a, b, s) * D; return [0, -Math.cos(t), Math.sin(t)]; }; // 0 아래, 90 앞, 180 위

const squat = (o: { bottom: V; top: V; lean: [number, number]; w?: number; z?: number; heel?: number; out?: number; hand: (t: ReturnType<typeof T>, s: number) => Target; props: (c: Ctx, t: ReturnType<typeof T>) => Prop[]; cam?: Motion["cam"] }) => (): Motion => {
  const heel = o.heel ?? 0, w = o.w ?? 0.16, z = o.z ?? 0.05, out = o.out ?? 16;
  const foot: Target = heel ? { ...stand(w, z, out, 0.066 + 0.16 * Math.sin(heel * D)), toe: [-Math.sin((out + 14) * D), -Math.sin(heel * D), Math.cos((out + 14) * D)], sole: [0, Math.cos(heel * D), Math.sin(heel * D)] } : stand(w, z, out);
  return {
    cam: o.cam ?? [-52, 6, 0.86, 2.05], tempo: [1.2, 2.4],
    frame: (s) => { const pitch = mix(o.lean[0], o.lean[1], s), pelvis = mv(o.bottom, o.top, s); return { pelvis, pitch, neck: -pitch * 0.6, foot: { ...foot, pole: [-0.34, 0.2, 1] }, hand: o.hand(T(pelvis, pitch), s) }; },
    props: (c) => [...(heel ? [box([-w - 0.03, 0.022, z - 0.03], heel, [0.13, 0.03, 0.12]), box([w + 0.03, 0.022, z - 0.03], heel, [0.13, 0.03, 0.12])] : []), ...o.props(c, T(c.f.pelvis, c.f.pitch ?? 0))],
  };
};
const backBar = (t: ReturnType<typeof T>): Target => ({ at: t.at(-0.36, 0.49, -0.07), along: [-1, 0, 0], pole: t.dir(-0.4, -1, -0.5) });
const rails = (z: number): Prop[] => [rod([-0.62, 0, z], [-0.62, 2.0, z], 0.02), rod([0.62, 0, z], [0.62, 2.0, z], 0.02)];

export const MOTIONS: Record<string, () => Motion> = {
  // 가슴
  machine_press: seatedPress(-10, [-0.36, 0.36, 0.17], [-0.25, 0.4, 0.58], (c, p, a) => { const t = T(p, a); return [handle(c.r), handle(c.l), rod(c.r.p, t.at(-0.42, 1.05, 0.1), 0.02), rod(c.l.p, t.at(0.42, 1.05, 0.1), 0.02), rod(t.at(-0.42, 1.05, 0.1), t.at(0.42, 1.05, 0.1), 0.025), disc(t.at(-0.5, 1.0, 0.12), X, 0.17, 0.05), disc(t.at(0.5, 1.0, 0.12), X, 0.17, 0.05)]; }),
  bench_press: () => {
    const pelvis: V = [0, 0.56, 0.08], pitch = -90, t = T(pelvis, pitch);
    return { cam: [-58, 14, 0.7, 1.95], frame: (s) => ({ pelvis, pitch, spine: -14, protract: -8, foot: { ...seatFeet(0.5, 0.24), pole: [-0.3, 1, 0.4] }, hand: { at: t.at(-0.38, mix(0.34, 0.42, s), mix(0.2, 0.54, s)), along: [-1, 0, 0], pole: t.dir(-1, -0.7, -0.6) } }), props: (c) => [box([0, 0.4, -0.3], 0, [0.3, 0.06, 1.1]), rod([0, 0, 0.1], [0, 0.4, 0.1], 0.03), rod([0, 0, -0.7], [0, 0.4, -0.7], 0.03), ...barbell(c.r.p, c.l.p)] };
  },
  incline_db_press: () => {
    const pelvis: V = [0, 0.52, 0], pitch = -55, t = T(pelvis, pitch);
    return { cam: [-42, 10, 0.78, 1.85], frame: (s) => ({ pelvis, pitch, foot: seatFeet(), hand: { at: t.at(mix(-0.4, -0.16, s), mix(0.42, 0.48, s), mix(0.15, 0.6, s)), along: [-1, 0, 0], pole: t.dir(-1, -0.7, -0.6) } }), props: (c) => [...bench(pelvis, pitch), ...dumbbell(c.r), ...dumbbell(c.l)] };
  },
  incline_db_fly: fly(-58, true),
  pec_deck: fly(-6, false),
  push_up: () => {
    const hand: Target = { at: [-0.3, 0.02, 0.42], along: [-1, 0, 0], back: [0, 1, 0.1], pole: [-0.7, 0.3, -1] };
    return { cam: [-62, 10, 0.4, 1.7], frame: (s) => { const pitch = mix(86, 71, s), a: V = [0, 0.13, -0.95], L = 0.885; const pelvis: V = [0, a[1] + L * Math.cos(pitch * D), a[2] + L * Math.sin(pitch * D)]; return { pelvis, pitch, neck: -14, protract: mix(-10, 10, s), grip: false, toes: 42, hand: { ...hand, at: [-0.3, 0.02, mix(0.32, 0.32, s)] }, foot: { at: [-0.07, 0.13, -0.95], pole: [0, -1, 0.3], toe: [-0.3, -0.85, 0.4] } }; }, props: () => [box([0, -0.012, -0.25], 0, [0.8, 0.02, 1.75])] };
  },
  // 등
  one_arm_pulldown: pulldown({ x: -0.3, along: [0, 0, 1], one: true, u: [0.98, 0.46] }),
  neutral_pulldown: pulldown({ x: -0.11, along: [0, 0, 1] }),
  wide_pulldown: pulldown({ x: -0.4, along: [-1, 0, 0], u: [0.92, 0.52] }),
  pull_up: () => ({ cam: [-150, 6, 1.35, 2.3], frame: (s) => ({ pelvis: [0, mix(1.2, 1.56, s), mix(0, -0.12, s)], pitch: mix(0, -12, s), neck: -6, shrug: mix(16, -2, s), hand: { at: [-0.32, 2.2, 0.06], along: [-1, 0, 0], pole: [-1, -1, 0.1] }, foot: { at: [-0.06, mix(0.62, 0.98, s), mix(-0.28, -0.4, s)], pole: [0, 0.2, 1], toe: [-0.2, -0.9, 0.1] } }), props: (c) => { const m = mid(c.r.p, c.l.p); return [rod(add(m, X, -0.6), add(m, X, 0.6), 0.016)]; } }),
  tbar_row: () => {
    const pelvis: V = [0, 0.86, -0.12], pitch = 42, t = T(pelvis, pitch);
    return { cam: [-62, 8, 0.95, 1.95], frame: (s) => ({ pelvis, pitch, neck: -20, protract: mix(16, -16, s), foot: { ...stand(0.14, -0.22, 8) }, hand: { at: t.at(-0.27, mix(0.38, 0.27, s), mix(0.6, 0.19, s)), along: [-1, 0, 0], pole: t.dir(-0.8, -0.4, -1) } }), props: (c) => { const m = mid(c.r.p, c.l.p); return [box(t.at(0, 0.27, 0.17), pitch, [0.24, 0.5, 0.06]), rod(t.at(0, 0.1, 0.2), [0, 0, 0.22], 0.03), rod(add(m, X, -0.34), add(m, X, 0.34)), rod(m, [0, 0.06, 1.15], 0.02), disc(mv(m, [0, 0.06, 1.15], 0.25), [0, 0.3, 1], 0.19, 0.06)]; } };
  },
  kelso_shrug: () => {
    const pelvis: V = [0, 0.86, -0.12], pitch = 42, t = T(pelvis, pitch);
    return { cam: [-125, 14, 1.0, 1.9], frame: (s) => ({ pelvis, pitch, neck: -20, protract: mix(22, -18, s), foot: { ...stand(0.14, -0.22, 8) }, hand: { at: t.at(-0.25, 0.4, mix(0.63, 0.55, s)), along: [-1, 0, 0], pole: t.dir(-0.8, -0.4, -1) } }), props: (c) => { const m = mid(c.r.p, c.l.p); return [box(t.at(0, 0.27, 0.17), pitch, [0.24, 0.5, 0.06]), rod(t.at(0, 0.1, 0.2), [0, 0, 0.22], 0.03), rod(add(m, X, -0.34), add(m, X, 0.34)), rod(m, [0, 0.06, 1.15], 0.02), disc(mv(m, [0, 0.06, 1.15], 0.25), [0, 0.3, 1], 0.19, 0.06)]; } };
  },
  cable_row: () => ({ cam: [-62, 6, 0.75, 1.9], frame: (s) => { const pelvis: V = [0, 0.42, -0.2], pitch = mix(14, -6, s), t = T(pelvis, pitch); return { pelvis, pitch, neck: -pitch * 0.5, protract: mix(18, -16, s), foot: { at: [-0.13, 0.36, 0.52], pole: [-0.1, 1, 0], toe: [-0.3, 0.95, 0.2] }, hand: { at: [-0.07, mix(0.72, 0.68, s), mix(0.42, -0.02, s)], along: [0, -1, 0], pole: [-0.5, -0.4, -1] } }; }, props: (c) => { const m = mid(c.r.p, c.l.p); return [box([0, 0.27, -0.25], 0, [0.34, 0.06, 0.6]), box([0, 0.36, 0.66], -12, [0.5, 0.3, 0.04]), handle(c.r), handle(c.l), cable(m, [0, 0.6, 1.1]), box([0, 0.75, 1.15], 0, [0.1, 1.5, 0.08])]; } }),
  db_row: () => {
    const pelvis: V = [0, 0.82, -0.12], pitch = 72, t = T(pelvis, pitch);
    return { cam: [-60, 10, 0.75, 1.8], frame: (s) => ({ pelvis, pitch, neck: -24, protract: mix(12, -10, s), foot: stand(0.16, -0.18, 6), footL: { ...stand(0.12, 0.02, 6), at: [0.14, 0.066, 0.06], pole: [0.1, 0, 1], toe: [0.4, 0, 0.9] }, hand: { at: t.at(-0.2, mix(0.44, 0.16, s), mix(0.6, 0.12, s)), along: t.dir(0, -1, 0), pole: t.dir(-0.25, -0.2, -1) }, handL: { at: [0.16, 0.49, 0.42], along: [0.5, 0, -0.9], pole: [1, 0.4, -0.3] } }), props: (c) => [...dumbbell(c.r, 1.15), box([0.18, 0.42, 0.5], 0, [0.3, 0.07, 0.75])] };
  },
  straight_pulldown: () => ({ cam: [-62, 6, 1.0, 2.05], frame: (s) => { const pitch = 22, pelvis: V = [0, 0.88, -0.1], t = T(pelvis, pitch), a = mix(28, 158, s) * D; return { pelvis, pitch, neck: -10, foot: stand(0.13, 0.02), hand: { at: t.at(-0.19, 0.46 + Math.cos(a) * 0.55, 0.04 + Math.sin(a) * 0.55), along: [-1, 0, 0], pole: t.dir(-1, 0, 0) } }; }, props: (c) => { const m = mid(c.r.p, c.l.p); return [rod(add(m, X, -0.3), add(m, X, 0.3)), cable(m, [0, 2.0, 0.85]), box([0, 1.02, 0.9], 0, [0.1, 2.04, 0.08])]; } }),
  // 어깨
  smith_ohp: seatedPress(-8, [-0.33, 0.5, 0.2], [-0.3, 1.0, 0.12], (c) => [...barbell(c.r.p, c.l.p, 0.17, 0.74), ...rails(c.r.p[2])], { pole: [-1, -1, 0.2] }),
  db_ohp: seatedPress(-10, [-0.42, 0.52, 0.08], [-0.2, 1.0, 0.08], (c) => [...dumbbell(c.r), ...dumbbell(c.l)], { pole: [-1, -1, 0] }),
  cable_lateral: () => ({ cam: [-10, 4, 0.98, 1.95], frame: (s) => { const pelvis: V = [0, 0.92, 0.0], a = mix(-14, 88, s) * D; return { pelvis, pitch: 2, bend: 0, foot: stand(0.13, 0.0), hand: { at: [-0.19 - Math.sin(a) * 0.54, 1.38 - Math.cos(a) * 0.54, mix(0.16, 0.1, s)], along: [0, 0, -1], pole: [-0.3, -0.2, -1] }, handL: { at: [0.42, 1.0, 0.0], along: [0, 1, 0], pole: [0.6, 0, -1] } }; }, props: (c) => [handle(c.r), cable(c.r.p, [0.46, 0.12, 0.06]), rod([0.46, 0, 0], [0.46, 2.0, 0], 0.03)] }),
  db_lateral: () => ({ cam: [-10, 4, 0.98, 1.95], frame: (s) => { const a = mix(6, 86, s) * D; return { pelvis: [0, 0.92, 0], pitch: 6, foot: stand(0.13, 0.0), hand: { at: [-0.18 - Math.sin(a) * 0.55, 1.38 - Math.cos(a) * 0.55, 0.13], along: [0, 0, -1], pole: [-0.2, -0.3, -1] } }; }, props: (c) => [...dumbbell(c.r), ...dumbbell(c.l)] }),
  reverse_pec_deck: () => {
    const pelvis: V = [0, 0.52, 0], t = T(pelvis, 4);
    return { cam: [-140, 14, 0.98, 1.85], frame: (s) => { const a = mix(118, -4, s) * D; return { pelvis, pitch: 4, neck: 0, protract: mix(8, -4, s), foot: seatFeet(0.4, 0.2), hand: { at: t.at(-0.16 - Math.cos(a) * 0.53, 0.43, 0.06 + Math.sin(a) * 0.5), along: t.dir(0, -1, 0), pole: t.dir(-0.5, -0.4, 0.3) }, handL: { at: [0.16, 0.78, 0.3], pole: [1, -0.3, 0], along: [0, -1, 0] } }; }, props: (c) => [box(t.at(0, 0.28, 0.17), 4, [0.24, 0.6, 0.06]), box([0, 0.38, 0.0], 0, [0.34, 0.06, 0.34]), handle(c.r), rod(c.r.p, [-0.1, 1.72, 0.1], 0.018), rod([-0.1, 1.72, 0.1], [0, 1.72, 0.45], 0.025), box([0, 0.9, 0.5], 0, [0.12, 1.7, 0.1])] };
  },
  face_pull: () => ({ cam: [-130, 10, 1.15, 1.85], frame: (s) => { const pelvis: V = [0, 0.91, -0.05], t = T(pelvis, -4); return { pelvis, pitch: -4, protract: mix(14, -14, s), foot: { ...stand(0.13, 0.03) }, hand: { at: t.at(mix(-0.07, -0.26, s), mix(0.52, 0.62, s), mix(0.6, 0.16, s)), along: [mix(0, 0.4, s), -1, 0], pole: [-1, 0.1, -0.3] } }; }, props: (c) => { const k: V = [0, 1.55, Math.max(c.r.p[2] + 0.18, 0.5)]; return [cable(c.r.p, k), cable(c.l.p, k), cable(k, [0, 1.6, 1.1]), box([0, 1.0, 1.15], 0, [0.1, 2.0, 0.08])]; } }),
  // 이두
  incline_curl: () => {
    const pelvis: V = [0, 0.52, 0], pitch = -38, t = T(pelvis, pitch), e = add(t.at(-0.22, 0.44, 0.02), [0, -0.265, -0.03]);
    return hinge(() => ({ pelvis, pitch, neck: 14, foot: seatFeet() }), e, (s) => arc(14, 142, s), "sup", (c) => [...bench(pelvis, pitch), ...dumbbell(c.r), ...dumbbell(c.l), box(add(c.j("forearm_r"), [0, 0.02, -0.06]), 14, [0.1, 0.16, 0.05]), box(add(c.j("forearm_l"), [0, 0.02, -0.06]), 14, [0.1, 0.16, 0.05])], [-58, 6, 0.8, 1.75])();
  },
  preacher_curl: () => {
    const pelvis: V = [0, 0.55, -0.1], pitch = 12, t = T(pelvis, pitch), e = t.at(-0.17, 0.26, 0.27);
    return hinge(() => ({ pelvis, pitch, neck: 6, foot: seatFeet(0.3, 0.2) }), e, (s) => arc(46, 150, s), "sup", (c) => { const m = mid(c.r.p, c.l.p); return [box(add(mid(c.j("forearm_r"), c.j("forearm_l")), [0, -0.03, -0.0]), -46, [0.5, 0.34, 0.05]), rod([0, 0, 0.2], [0, 0.62, 0.2], 0.03), box([0, 0.41, -0.1], 0, [0.34, 0.06, 0.3]), rod(add(m, X, -0.36), add(m, X, 0.36)), disc(add(m, X, -0.32), X, 0.12, 0.05), disc(add(m, X, 0.32), X, 0.12, 0.05)]; }, [-60, 8, 0.85, 1.75])();
  },
  barbell_curl: hinge(() => ({ pelvis: [0, 0.92, 0], pitch: -2, foot: stand() }), (s) => [-0.2, 1.12, mix(0.07, 0.12, s)], (s) => arc(8, 142, s), "sup", (c) => { const m = mid(c.r.p, c.l.p); return [rod(add(m, X, -0.5), add(m, X, 0.5)), disc(add(m, X, -0.42), X, 0.13, 0.05), disc(add(m, X, 0.42), X, 0.13, 0.05)]; }, [-46, 5, 0.98, 1.95]),
  hammer_curl: hinge(() => ({ pelvis: [0, 0.92, 0], pitch: -2, foot: stand() }), (s) => [-0.21, 1.12, mix(0.07, 0.11, s)], (s) => arc(6, 138, s), "neu", (c) => [...dumbbell(c.r), ...dumbbell(c.l)], [-46, 5, 0.98, 1.95]),
  // 삼두
  overhead_cable_ext: () => {
    const pelvis: V = [0, 0.86, -0.12], pitch = 30, t = T(pelvis, pitch);
    return hinge(() => ({ pelvis, pitch, neck: -6, foot: { ...stand(0.12, 0.2, 6) }, footL: { at: [0.12, 0.09, -0.42], pole: [0.1, 0, 1], toe: [0.3, -0.35, 0.9] } }), t.at(-0.16, 0.69, 0.15), (s) => { const a = mix(-112, 4, s) * D; return t.dir(0, Math.cos(a), Math.sin(a)); }, "neu", (c) => { const m = mid(c.r.p, c.l.p), k: V = add(m, [0, 0.02, -0.12]); return [cable(c.r.p, k), cable(c.l.p, k), cable(k, [0, 1.25, -1.05]), box([0, 1.0, -1.1], 0, [0.1, 2.0, 0.08])]; }, [-66, 6, 1.02, 2.1])();
  },
  overhead_db_ext: () => {
    const pelvis: V = [0, 0.52, 0], pitch = -4, t = T(pelvis, pitch);
    return hinge(() => ({ pelvis, pitch, foot: seatFeet() }), t.at(-0.2, 0.71, 0.1), (s) => { const a = mix(-128, 0, s) * D; return t.dir(0.1 * (1 - s), Math.cos(a), Math.sin(a)); }, "neu", (c) => [...bench(pelvis, pitch, 0.55), ...dumbbell(c.r)], [-112, 8, 0.98, 1.95], true, { at: [0.17, 0.62, 0.3], pole: [1, 0.2, -0.6], along: [1, 0, 0] })();
  },
  pushdown: hinge(() => ({ pelvis: [0, 0.9, -0.05], pitch: 9, neck: -4, foot: stand() }), [-0.2, 1.1, 0.1], (s) => arc(118, 8, s), "pro", (c) => { const m = mid(c.r.p, c.l.p); return [rod(add(m, X, -0.26), add(m, X, 0.26)), cable(m, [0, 2.0, 0.55]), box([0, 1.02, 0.6], 0, [0.1, 2.04, 0.08])]; }, [-60, 6, 1.0, 2.05]),
  wrist_curl: () => {
    const pelvis: V = [0, 0.52, -0.1];
    return { cam: [-55, 14, 0.7, 1.3], frame: (s) => ({ pelvis, pitch: 32, neck: 10, foot: seatFeet(0.34, 0.17), hand: { mid: [-0.19, 0.66, 0.16], at: [-0.17, 0.6, 0.49], along: [1, 0, 0], wrist: mix(-48, 52, s) } }), props: (c) => { const m = mid(c.r.p, c.l.p); return [rod(add(m, X, -0.42), add(m, X, 0.42)), disc(add(m, X, -0.36), X, 0.11, 0.05), disc(add(m, X, 0.36), X, 0.11, 0.05), box([0, 0.38, -0.05], 0, [0.36, 0.06, 0.4])]; } };
  },
  // 대퇴사두
  smith_squat: squat({ bottom: [0, 0.42, -0.16], top: [0, 0.95, 0.03], lean: [20, 3], heel: 16, z: 0.06, hand: backBar, props: (c) => { const m = mid(c.r.p, c.l.p); return [...barbell(c.r.p, c.l.p), ...rails(m[2])]; } }),
  back_squat: squat({ bottom: [0, 0.44, -0.24], top: [0, 0.92, 0.02], lean: [32, 4], w: 0.18, z: 0.04, hand: backBar, props: (c) => barbell(c.r.p, c.l.p) }),
  goblet_squat: squat({ bottom: [0, 0.4, -0.15], top: [0, 0.95, 0.03], lean: [14, 2], heel: 16, z: 0.06, hand: (t) => ({ at: t.at(-0.05, 0.36, 0.24), along: t.dir(0.3, -0.2, -0.9), pole: t.dir(-0.4, -1, 0.1) }), props: (c, t) => { const m = add(mid(c.r.p, c.l.p), t.dir(0, -0.02, 0)); const u = t.dir(0, 1, 0); return [rod(add(m, u, -0.1), add(m, u, 0.1), 0.016), disc(add(m, u, 0.08), u, 0.085, 0.07), disc(add(m, u, -0.16), u, 0.085, 0.07)]; } }),
  spanish_squat: squat({ bottom: [0, 0.5, -0.38], top: [0, 0.91, -0.06], lean: [10, 0], z: 0.02, w: 0.13, out: 8, hand: (t) => ({ at: t.at(-0.06, 0.36, 0.26), along: [0.2, 0, -1], pole: t.dir(-0.6, -1, 0) }), props: (c) => { const b = (x: string) => add(c.j(`shin_${x}`), [0, -0.02, -0.075]); return [rod(add(b("r"), X, -0.08), add(b("l"), X, 0.08), 0.022), rod(add(b("r"), X, -0.08), [-0.12, 0.46, 0.95], 0.013), rod(add(b("l"), X, 0.08), [0.12, 0.46, 0.95], 0.013), rod([0, 0, 0.98], [0, 1.5, 0.98], 0.04), ...dumbbell({ p: mid(c.r.p, c.l.p), along: [0, 1, 0] })]; }, cam: [-68, 5, 0.86, 2.05] }),
  hack_squat: () => {
    const pitch = -32, dir = T([0, 0, 0], pitch).dir(0, 1, 0), foot: Target = { ...stand(0.16, 0.42, 12, 0.2), toe: [-0.45, 0.32, 0.85], sole: [0, 0.93, -0.36], pole: [-0.25, 0.9, 0.6] };
    const top: V = [0, 0.94, 0.0];
    return { cam: [-64, 5, 0.95, 2.1], tempo: [1.2, 2.4], frame: (s) => { const pelvis = add(top, dir, -mix(0.44, 0, s)), t = T(pelvis, pitch); return { pelvis, pitch, neck: 14, foot, hand: { at: t.at(-0.25, 0.52, 0.13), along: t.dir(-0.6, 0.2, -0.7), pole: t.dir(-0.7, -1, 0.3) } }; }, props: (c) => { const t = T(c.f.pelvis, pitch); return [box(t.at(0, 0.24, -0.16), pitch, [0.34, 0.8, 0.06]), box(t.at(-0.16, 0.6, 0.0), pitch, [0.1, 0.07, 0.2]), box(t.at(0.16, 0.6, 0.0), pitch, [0.1, 0.07, 0.2]), box([0, 0.12, 0.5], -20, [0.62, 0.03, 0.46]), ...[-1, 1].map((k) => rod(add(add(top, dir, -0.85), [k * 0.27, 0, -0.2]), add(add(top, dir, 0.85), [k * 0.27, 0, -0.2]), 0.02)), ...[-1, 1].map((k) => disc(t.at(k * 0.36, 0.3, -0.18), X, 0.19, 0.06))]; } };
  },
  leg_press: () => {
    const pelvis: V = [0, 0.36, -0.1], pitch = -48, t = T(pelvis, pitch);
    return { cam: [-68, 8, 0.75, 1.95], tempo: [1.2, 2.4], frame: (s) => { const f = mv([-0.16, 0.7, 0.36], [-0.16, 0.95, 0.52], s); return { pelvis, pitch, neck: 16, foot: { at: f, pole: [-0.35, 0.6, -0.4], toe: [-0.35, 0.8, -0.5], sole: [0, -0.5, -0.86] }, hand: { at: [-0.25, 0.32, 0.0], along: [-0.2, 0, -1], pole: [-1, 0, -0.5] } }; }, props: (c) => { const f = c.f.foot!.at!; return [box(t.at(0, 0.32, -0.17), pitch, [0.36, 0.8, 0.06]), box([0, 0.24, 0.02], -8, [0.36, 0.06, 0.3]), box([0, f[1] + 0.08, f[2] + 0.08], -30, [0.6, 0.5, 0.04]), rod([-0.36, 0.2, 0.2], [-0.36, 1.25, 0.82], 0.022), rod([0.36, 0.2, 0.2], [0.36, 1.25, 0.82], 0.022), disc([-0.44, f[1] + 0.1, f[2] + 0.12], X, 0.2, 0.08), disc([0.44, f[1] + 0.1, f[2] + 0.12], X, 0.2, 0.08), rod([-0.26, 0.32, -0.08], [-0.26, 0.32, 0.1]), rod([0.26, 0.32, -0.08], [0.26, 0.32, 0.1])]; } };
  },
  split_squat: () => ({ cam: [-66, 6, 0.8, 2.0], tempo: [1.2, 2.2], frame: (s) => { const pelvis: V = [0, mix(0.5, 0.88, s), mix(-0.12, 0.02, s)], pitch = mix(26, 12, s), t = T(pelvis, pitch); return { pelvis, pitch, neck: -8, foot: { ...stand(0.09, 0.22, 4), pole: [-0.08, 0.2, 1] }, footL: { at: [0.11, 0.53, -0.62], pole: [0.1, -1, 0.4], toe: [0.2, -0.25, -1] }, hand: { at: [-0.24, t.at(0, 0.44, 0)[1] - 0.57, t.at(0, 0.44, 0.03)[2]], along: [0, 0, -1], pole: [-0.4, 0, -1] } }; }, props: (c) => [...dumbbell(c.r, 1.1), ...dumbbell(c.l, 1.1), box([0.05, 0.42, -0.72], 0, [0.6, 0.08, 0.3])] }),
  reverse_nordic: () => ({ cam: [-72, 4, 0.72, 1.75], tempo: [1.4, 2.8], frame: (s) => { const a = -mix(58, 0, s), k: V = [0, 0.085, 0.22], dir = T([0, 0, 0], a).dir(0, 1, 0), pelvis = add(add(k, dir, 0.46), T([0, 0, 0], a).dir(0, 0, 1), -0.04), t = T(pelvis, a); return { pelvis, pitch: a, neck: mix(16, 0, s), toes: 0, foot: { mid: [-0.1, 0.085, 0.22], at: [-0.1, 0.075, -0.18], toe: [-0.15, -0.12, -1] }, hand: { at: t.at(0.12, 0.42, 0.17), along: t.dir(0.3, -1, 0), pole: t.dir(-0.6, -1, 0.4) }, grip: false }; }, props: () => [box([0, 0.012, 0.1], 0, [0.6, 0.025, 0.75])] }),
  sissy_squat: () => ({ cam: [-72, 4, 0.86, 2.0], tempo: [1.4, 2.6], frame: (s) => {
    const shin = mix(62, 4, s) * D, back = mix(44, 0, s), heel = mix(34, 2, s) * D;
    const ank: V = [-0.1, 0.066 + Math.sin(heel) * 0.15, 0.02 + (1 - Math.cos(heel)) * 0.12], knee: V = [-0.11, ank[1] + Math.cos(shin) * 0.4, ank[2] + Math.sin(shin) * 0.4];
    const L = T([0, 0, 0], -back), hip = add(knee, L.dir(0, 1, 0), 0.42), pelvis: V = [0, hip[1] + 0.045, hip[2] - 0.04], t = T(pelvis, -back);
    return { pelvis, pitch: -back, neck: back * 0.4, toes: mix(34, 0, s), foot: { mid: knee, at: ank, toe: [-0.4, -Math.sin(heel), Math.cos(heel)] }, hand: { at: [-0.4, 1.02, 0.12], along: [0, -1, 0], pole: [-1, -0.4, -0.6] }, handL: { at: t.at(-0.06, 0.4, 0.17), along: t.dir(-0.3, -1, 0), pole: t.dir(0.6, -1, 0.4) } };
  }, props: () => [rod([-0.4, 0, 0.12], [-0.4, 1.7, 0.12], 0.022)] }),
  cable_leg_ext: () => {
    const pelvis: V = [0, 0.62, -0.18], pitch = -12, t = T(pelvis, pitch);
    return { cam: [-66, 6, 0.75, 1.85], frame: (s) => { const a = mix(-14, 84, s) * D, knee: V = [-0.11, 0.62, 0.27]; return { pelvis, pitch, neck: 6, foot: { mid: knee, at: [-0.11, knee[1] - Math.cos(a) * 0.4, knee[2] + Math.sin(a) * 0.4], toe: [-0.3, Math.sin(a) * 0.9, Math.cos(a)] }, footL: { at: [0.13, 0.22, 0.24], pole: [0.1, 0.3, 1], toe: [0.3, 0, 1] }, hand: { at: [-0.26, 0.5, -0.24], along: [0, 0, -1], pole: [-0.6, 0, -1] } }; }, props: (c) => [box([0, 0.46, -0.1], 0, [0.36, 0.08, 0.6]), rod([0, 0, -0.1], [0, 0.44, -0.1], 0.04), disc(add(c.j("foot_r"), [0, 0.02, 0]), T([0, 0, 0], 0).dir(0, 1, 0.01), 0.055, 0.05), cable(add(c.j("foot_r"), [0, 0.02, -0.05]), [-0.11, 0.1, -0.85]), rod([-0.11, 0, -0.88], [-0.11, 1.8, -0.88], 0.035)] };
  },
  leg_extension: () => {
    const pelvis: V = [0, 0.62, -0.18], pitch = -14, t = T(pelvis, pitch);
    return { cam: [-66, 6, 0.8, 1.9], frame: (s) => { const a = mix(-16, 82, s) * D, knee: V = [-0.11, 0.62, 0.27]; return { pelvis, pitch, neck: 6, foot: { mid: knee, at: [-0.11, knee[1] - Math.cos(a) * 0.4, knee[2] + Math.sin(a) * 0.4], toe: [-0.3, Math.sin(a) * 0.9, Math.cos(a)] }, hand: { at: [-0.27, 0.52, -0.02], along: [0, 0, -1], pole: [-0.6, 0, -1] } }; }, props: (c) => { const a = add(mid(c.j("foot_r"), c.j("foot_l")), [0, 0.05, 0.05]); return [box(t.at(0, 0.36, -0.17), pitch, [0.34, 0.75, 0.06]), box([0, 0.46, 0], 0, [0.36, 0.08, 0.5]), rod(add(a, X, -0.2), add(a, X, 0.2), 0.045), rod(add(a, X, -0.22), [-0.22, 0.6, 0.27], 0.02), rod(add(a, X, 0.22), [0.22, 0.6, 0.27], 0.02)]; } };
  },
  // 햄스트링·둔근
  rdl: () => ({ cam: [-66, 5, 0.86, 2.05], tempo: [1.2, 2.6], frame: (s) => { const pitch = mix(74, 2, s), pelvis: V = [0, mix(0.86, 0.92, s), mix(-0.24, 0.01, s)], t = T(pelvis, pitch), sh = t.at(0, 0.45, 0.04); return { pelvis, pitch, neck: -pitch * 0.35, protract: -4, foot: stand(0.12, 0.02, 8), hand: { at: [-0.23, sh[1] - 0.575, mix(0.19, 0.16, s)], along: [-1, 0, 0], pole: [-1, 0, -0.4] } }; }, props: (c) => barbell(c.r.p, c.l.p) }),
  lying_curl: () => {
    const pelvis: V = [0, 0.66, 0], pitch = 90, t = T(pelvis, pitch);
    return { cam: [-66, 14, 0.62, 1.85], frame: (s) => { const a = mix(4, 118, s) * D, knee: V = [-0.11, 0.645, -0.46]; return { pelvis, pitch, neck: -16, foot: { mid: knee, at: [-0.11, knee[1] + Math.sin(a) * 0.4, knee[2] - Math.cos(a) * 0.4], toe: [-0.3, -Math.cos(a) * 0.9 , -Math.sin(a) * 0.6] }, hand: { at: [-0.24, 0.4, 0.58], along: [0, -0.3, -1], pole: [-1, -0.2, 0] } }; }, props: (c) => { const a = add(mid(c.j("foot_r"), c.j("foot_l")), [0, 0.0, 0]); const n = norm(add(a, [0, 0.645, -0.46], -1)); const pad = add(a, [0, n[2] * -0.075, n[1] * 0.075]); return [box([0, 0.49, 0.12], 0, [0.36, 0.08, 1.15]), rod([0, 0, 0.5], [0, 0.45, 0.5], 0.04), rod([0, 0, -0.3], [0, 0.45, -0.3], 0.04), rod(add(pad, X, -0.2), add(pad, X, 0.2), 0.045), rod(add(pad, X, -0.23), [-0.23, 0.64, -0.46], 0.02), rod(add(pad, X, 0.23), [0.23, 0.64, -0.46], 0.02)]; } };
  },
  seated_curl: () => {
    const pelvis: V = [0, 0.62, -0.18], pitch = -10, t = T(pelvis, pitch);
    return { cam: [-66, 6, 0.8, 1.9], frame: (s) => { const a = mix(78, -22, s) * D, knee: V = [-0.11, 0.62, 0.27]; return { pelvis, pitch, neck: 6, foot: { mid: knee, at: [-0.11, knee[1] - Math.cos(a) * 0.4, knee[2] + Math.sin(a) * 0.4], toe: [-0.3, Math.sin(a) * 0.9, Math.cos(a)] }, hand: { at: [-0.27, 0.52, -0.02], along: [0, 0, -1], pole: [-0.6, 0, -1] } }; }, props: (c) => { const a = mid(c.j("foot_r"), c.j("foot_l")), n = norm(add(a, [0, 0.62, 0.27], -1)), p = add(a, [0, -n[2] * 0.08, n[1] * 0.08]); return [box(t.at(0, 0.36, -0.17), pitch, [0.34, 0.75, 0.06]), box([0, 0.46, 0], 0, [0.36, 0.08, 0.5]), rod([-0.24, 0.735, 0.16], [0.24, 0.735, 0.16], 0.045), rod(add(p, X, -0.2), add(p, X, 0.2), 0.045), rod(add(p, X, -0.22), [-0.22, 0.6, 0.27], 0.02), rod(add(p, X, 0.22), [0.22, 0.6, 0.27], 0.02)]; } };
  },
  hip_thrust: () => ({ cam: [-66, 8, 0.55, 1.75], frame: (s) => { const sh: V = [0, 0.5, -0.36], pitch = -mix(48, 90, s), dir = T([0, 0, 0], pitch).dir(0, 1, 0), pelvis = add(sh, dir, -0.42); return { pelvis, pitch, neck: mix(10, 40, s), foot: { ...stand(0.17, 0.52, 12), pole: [-0.3, 1, 0.5] }, hand: { at: add(T(pelvis, pitch).at(-0.34, 0.02, 0.17), [0, 0, 0]), along: [-1, 0, 0], pole: [-1, 0, -0.4] } }; }, props: (c) => [box([0, 0.33, -0.5], 0, [0.9, 0.1, 0.32]), rod([-0.36, 0, -0.5], [-0.36, 0.28, -0.5], 0.03), rod([0.36, 0, -0.5], [0.36, 0.28, -0.5], 0.03), ...barbell(c.r.p, c.l.p, 0.2)] }),
  // 종아리
  standing_calf: () => ({ cam: [-120, 4, 0.86, 2.05], tempo: [0.9, 1.8], frame: (s) => { const a = mix(-22, 34, s) * D, y = 0.15, ank: V = [-0.11, y + 0.075 + Math.sin(a) * 0.14, 0.17 - Math.cos(a) * 0.14 - 0.02]; const pelvis: V = [0, ank[1] + 0.85, ank[2] - 0.02], t = T(pelvis, 2); return { pelvis, pitch: 2, toes: Math.max(0, mix(-22, 34, s)), foot: { at: ank, pole: [0, 0, 1], toe: [-0.35, -Math.sin(a), Math.cos(a)] }, hand: { at: t.at(-0.25, 0.52, 0.16), along: [0, -0.4, -1], pole: [-0.6, -1, 0] } }; }, props: (c) => { const t = T(c.f.pelvis, 2); return [box([0, 0.075, 0.24], 0, [0.6, 0.15, 0.26]), box(t.at(-0.17, 0.6, 0.02), 2, [0.12, 0.07, 0.24]), box(t.at(0.17, 0.6, 0.02), 2, [0.12, 0.07, 0.24]), rod(t.at(-0.25, 0.58, 0.14), [-0.25, c.f.pelvis[1] + 0.62, 0.5], 0.022), rod(t.at(0.25, 0.58, 0.14), [0.25, c.f.pelvis[1] + 0.62, 0.5], 0.022), rod([-0.25, 0, 0.5], [-0.25, 1.9, 0.5], 0.03), rod([0.25, 0, 0.5], [0.25, 1.9, 0.5], 0.03)]; } }),
  seated_calf: () => ({ cam: [-66, 6, 0.6, 1.7], tempo: [0.9, 1.8], frame: (s) => { const a = mix(-20, 30, s) * D, ank: V = [-0.12, 0.17 + Math.sin(a) * 0.14, 0.42 - Math.cos(a) * 0.14], pelvis: V = [0, 0.55, -0.16]; return { pelvis, pitch: 4, toes: Math.max(0, mix(-20, 30, s)), foot: { at: ank, pole: [-0.05, 1, 0.4], toe: [-0.35, -Math.sin(a), Math.cos(a)] }, hand: { at: [-0.2, 0.66 + 0.1 * s, 0.24], along: [-1, 0, 0], pole: [-1, -0.2, -0.5] } }; }, props: (c) => { const k = add(mid(c.j("shin_r"), c.j("shin_l")), [0, 0.09, -0.04]); return [box([0, 0.41, -0.12], 0, [0.36, 0.06, 0.34]), box([0, 0.045, 0.42], 0, [0.5, 0.09, 0.2]), rod(add(k, X, -0.22), add(k, X, 0.22), 0.045), rod(k, [0, k[1], 0.75], 0.022), disc([-0.1, k[1], 0.7], X, 0.16, 0.06), disc([0.1, k[1], 0.7], X, 0.16, 0.06)]; } }),
  // 복근
  cable_crunch: () => ({ cam: [-66, 6, 0.75, 1.75], frame: (s) => { const pitch = mix(8, 44, s), pelvis: V = [0, 0.5, -0.12], spine = mix(-8, 60, s), eff = pitch + spine * 0.8, t = T(pelvis, pitch), h: V = [-0.08, mix(1.14, 0.74, s), mix(0.24, 0.42, s)]; void eff; void t; return { pelvis, pitch, spine, neck: mix(10, 30, s), foot: { mid: [-0.12, 0.08, 0.08], at: [-0.12, 0.075, -0.32], toe: [-0.15, -0.12, -1] }, hand: { at: h, along: [0, -0.6, 0.8], pole: [-0.7, -1, 0.5] } }; }, props: (c) => { const m = mid(c.r.p, c.l.p); return [cable(m, [0, 2.0, 0.62]), box([0, 1.02, 0.68], 0, [0.1, 2.04, 0.08]), handle(c.r), handle(c.l), box([0, 0.012, -0.05], 0, [0.6, 0.025, 0.7])]; } }),
  hanging_raise: () => ({ cam: [-58, 6, 1.25, 2.3], frame: (s) => { const h = mix(6, 112, s) * D, pelvis: V = [0, mix(1.18, 1.22, s), mix(0, -0.06, s)], pitch = mix(0, -26, s), knee: V = [-0.1, pelvis[1] - 0.045 - Math.cos(h) * 0.42, pelvis[2] + 0.05 + Math.sin(h) * 0.42], sh = mix(4, 40, s) * D; return { pelvis, pitch, spine: mix(0, 40, s), shrug: 16, hand: { at: [-0.24, 2.2, 0.06], along: [-1, 0, 0], pole: [-1, 0, 0] }, foot: { mid: knee, at: [-0.1, knee[1] - Math.cos(sh) * 0.4, knee[2] + Math.sin(sh) * 0.4], toe: [-0.2, -0.5, 0.8] } }; }, props: (c) => { const m = mid(c.r.p, c.l.p); return [rod(add(m, X, -0.6), add(m, X, 0.6), 0.016)]; } }),
};
