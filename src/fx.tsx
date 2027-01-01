// 모션그래픽 조각들. 색은 고리 셋의 색만 쓴다.
import { useEffect, useRef, useState } from "react";
import { DEEP, REST, Ring3D, TONE } from "./ring3d";
import { BASE, css } from "./ui";
import { use } from "./store";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** 누른 자리에서 점과 고리가 퍼진다. note 는 위로 떠오르는 글자 */
export function burst(el: Element | null, o: { n?: number; far?: number; note?: string; color?: boolean } = {}) {
  if (!el || calm()) return; const app = document.querySelector(".app"); if (!app) return;
  const b = el.getBoundingClientRect(), a = app.getBoundingClientRect(), box = document.createElement("div"), n = o.n ?? 14, far = o.far ?? 74; box.className = "burst"; box.style.left = `${b.left + b.width / 2 - a.left}px`; box.style.top = `${b.top + b.height / 2 - a.top}px`;
  const ring = document.createElement("i"); ring.className = "wave"; box.append(ring); ring.animate([{ transform: "scale(.4)", opacity: 0.9 }, { transform: `scale(${far / 34})`, opacity: 0 }], { duration: 620, easing: "cubic-bezier(.1,.8,.2,1)", fill: "both" });
  for (let i = 0; i < n; i++) { const d = document.createElement("i"), t = (i / n) * Math.PI * 2 + Math.random() * 0.3, r = far * (0.65 + Math.random() * 0.6), s = 4 + Math.random() * 6; d.style.cssText = `width:${s}px;height:${i % 3 ? s : s * 2.6}px;background:${o.color === false ? "var(--ink)" : TONE[i % 3]}`; box.append(d); d.animate([{ transform: `translate(-50%,-50%) rotate(${t}rad) translateY(-10px)`, opacity: 1 }, { transform: `translate(-50%,-50%) rotate(${t}rad) translateY(${-r}px)`, opacity: 1, offset: 0.55 }, { transform: `translate(-50%,-50%) rotate(${t}rad) translateY(${-r * 1.12}px) scale(0)`, opacity: 1 }], { duration: 620 + Math.random() * 260, easing: "cubic-bezier(.12,.85,.25,1)", fill: "both" }); }
  if (o.note) { const p = document.createElement("b"); p.textContent = o.note; box.append(p); p.animate([{ transform: "translate(-50%,0) scale(.5)", opacity: 0 }, { transform: "translate(-50%,-62px) scale(1.12)", opacity: 1, offset: 0.3 }, { transform: "translate(-50%,-70px) scale(1)", opacity: 1, offset: 0.7 }, { transform: "translate(-50%,-120px) scale(.9)", opacity: 0 }], { duration: 1050, easing: "cubic-bezier(.2,.9,.2,1)", fill: "both" }); }
  app.append(box); setTimeout(() => box.remove(), 1150);
}
/** 한 글자씩 솟는 글 */
export const Rise = ({ t, d = 0 }: { t: string; d?: number }) => <span className="rise" role="text" aria-label={t}>{[...t].map((c, i) => <i key={t + i} aria-hidden style={css({ "--i": i, "--d": `${d}ms` })}><u>{c === " " ? "\u00a0" : c}</u></i>)}</span>;

/** 3D 고리. 차오르며 자리를 잡고, 멈추면 빛을 모아 선명해진다. 끌면 돌아간다 */
export function Rings({ v, play }: { v: number[]; play?: boolean }) {
  const box = useRef<HTMLDivElement>(null), light = use((s) => s.settings.theme === "white"), key = v.map((x) => x.toFixed(3)).join();
  useEffect(() => {
    const el = box.current!, w = v; let live: Ring3D, fine: Ring3D | null = null, raf = 0, dead = false;
    try { live = new Ring3D(Math.round(Math.min(420, el.clientWidth * 1.15))); } catch { el.replaceChildren(flat(w, light)); return; }
    live.canvas.className = "live"; el.replaceChildren(live.canvas);
    let t0 = 0, spp = 2, last = 0, yaw = 0, tilt = 0, hold: { x: number; y: number } | null = null; const dur = play && !calm() ? 1900 : 0, out = (u: number) => 1 - Math.pow(1 - u, 4);
    const sharpen = () => {
      if (dead) return; if (!fine) { try { fine = new Ring3D(Math.round(Math.min(960, el.clientWidth * Math.min(2.4, devicePixelRatio || 1)))); } catch { return; } fine.canvas.className = "fine"; el.append(fine.canvas); }
      const f = fine; f.reset(); let k = 0; const go = () => { if (dead || hold) return; f.add(w, { ...REST, light }, 2); if (++k % 6 === 0 || k === 4) { f.show(light); if (k >= 12) f.canvas.classList.add("in"); } if (f.samples < 180) raf = requestAnimationFrame(go); }; go();
    };
    const frame = (t: number) => {
      if (dead) return; t0 ||= t; if (last && t - last > 45) spp = 1; last = t;
      const u = dur ? Math.min(1, (t - t0) / dur) : 1, e = out(u), q = w.map((x, i) => x * out(Math.max(0, Math.min(1, u * 1.35 - i * 0.12))));
      if (!hold) { yaw *= 0.86; tilt *= 0.86; } const still = u === 1 && !hold && Math.abs(yaw) + Math.abs(tilt) < 0.004;
      live.add(q, { ...REST, light, tilt: Math.max(0.12, Math.min(1.25, REST.tilt + (1 - e) * 0.62 + tilt)), yaw: (1 - e) * -1.5 + yaw }, spp, still ? 0.8 : 0.45); live.show(light);
      if (still) { sharpen(); return; } raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const down = (e: PointerEvent) => { hold = { x: e.clientX, y: e.clientY }; fine?.canvas.classList.remove("in"); el.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame); }, move = (e: PointerEvent) => { if (!hold) return; yaw += (e.clientX - hold.x) * 0.011; tilt -= (e.clientY - hold.y) * 0.005; hold = { x: e.clientX, y: e.clientY }; }, up = () => { hold = null; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { dead = true; cancelAnimationFrame(raf); live.drop(); fine?.drop(); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, [key, light]); // eslint-disable-line
  return <div className="rings" ref={box} aria-hidden />;
}
/** WebGL 이 없을 때: 납작한 고리 */
export function flat(v: number[], light: boolean, size = 720) {
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d")!; g.lineWidth = size * 0.082;
  v.forEach((p, k) => { const r = size * (0.44 - k * 0.095); g.strokeStyle = light ? "#eee" : "#1b1b1e"; g.beginPath(); g.arc(size / 2, size / 2, r, 0, 7); g.stroke(); g.strokeStyle = TONE[k]; g.beginPath(); g.arc(size / 2, size / 2, r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p) * Math.PI * 2); g.stroke(); if (p > 1.004) { g.strokeStyle = DEEP[k]; g.beginPath(); g.arc(size / 2, size / 2, r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p - 1) * Math.PI * 2); g.stroke(); } }); return c;
}
/** 화면 가득 지나가는 최고 기록 */
export const Peak = ({ t, k }: { t: string; k: number }) => <div className="peak" key={k} aria-live="polite">{TONE.map((h, i) => <s key={i} style={css({ "--i": i, background: h })} />)}<b><Rise t="PR" d={260} /></b><p><Rise t={t} d={420} /></p></div>;
/** 휴식 끝 3·2·1 */
export const Count = ({ n }: { n: number }) => <div className="count" aria-hidden><b key={n}>{n}</b><i key={"r" + n} /></div>;
/** 켤 때: 미리 구워 둔 고리 영상이 돌고 열린다 */
export function Splash() {
  const theme = use((s) => s.settings.theme), [on, set] = useState(!calm()), k = useState(Date.now)[0]; useEffect(() => { const t = setTimeout(() => set(false), 1450); return () => clearTimeout(t); }, []);
  return on ? <div className="splash" aria-hidden><img src={`${BASE}ring-${theme}.webp#${k}`} alt="" /></div> : null;
}
