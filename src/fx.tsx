// 모션그래픽 조각들. 색은 고리 셋의 색만 쓴다.
import { useEffect, useRef, useState } from "react";
import { HUES, drawRings } from "./rings";
import { css } from "./ui";
import { use } from "./store";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** 누른 자리에서 점과 고리가 퍼진다. note 는 위로 떠오르는 글자 */
export function burst(el: Element | null, o: { n?: number; far?: number; note?: string; color?: boolean } = {}) {
  if (!el || calm()) return; const app = document.querySelector(".app"); if (!app) return;
  const b = el.getBoundingClientRect(), a = app.getBoundingClientRect(), box = document.createElement("div"), n = o.n ?? 14, far = o.far ?? 74; box.className = "burst"; box.style.left = `${b.left + b.width / 2 - a.left}px`; box.style.top = `${b.top + b.height / 2 - a.top}px`;
  const ring = document.createElement("i"); ring.className = "wave"; box.append(ring); ring.animate([{ transform: "scale(.4)", opacity: 0.9 }, { transform: `scale(${far / 34})`, opacity: 0 }], { duration: 620, easing: "cubic-bezier(.1,.8,.2,1)", fill: "both" });
  for (let i = 0; i < n; i++) { const d = document.createElement("i"), t = (i / n) * Math.PI * 2 + Math.random() * 0.3, r = far * (0.65 + Math.random() * 0.6), s = 4 + Math.random() * 6; d.style.cssText = `width:${s}px;height:${i % 3 ? s : s * 2.6}px;background:${o.color === false ? "var(--ink)" : HUES[i % 3][2]}`; box.append(d); d.animate([{ transform: `translate(-50%,-50%) rotate(${t}rad) translateY(-10px)`, opacity: 1 }, { transform: `translate(-50%,-50%) rotate(${t}rad) translateY(${-r}px)`, opacity: 1, offset: 0.55 }, { transform: `translate(-50%,-50%) rotate(${t}rad) translateY(${-r * 1.12}px) scale(0)`, opacity: 1 }], { duration: 620 + Math.random() * 260, easing: "cubic-bezier(.12,.85,.25,1)", fill: "both" }); }
  if (o.note) { const p = document.createElement("b"); p.textContent = o.note; box.append(p); p.animate([{ transform: "translate(-50%,0) scale(.5)", opacity: 0 }, { transform: "translate(-50%,-62px) scale(1.12)", opacity: 1, offset: 0.3 }, { transform: "translate(-50%,-70px) scale(1)", opacity: 1, offset: 0.7 }, { transform: "translate(-50%,-120px) scale(.9)", opacity: 0 }], { duration: 1050, easing: "cubic-bezier(.2,.9,.2,1)", fill: "both" }); }
  app.append(box); setTimeout(() => box.remove(), 1150);
}
/** 한 글자씩 솟는 글 */
export const Rise = ({ t, d = 0 }: { t: string; d?: number }) => <span className="rise" role="text" aria-label={t}>{[...t].map((c, i) => <i key={t + i} aria-hidden style={css({ "--i": i, "--d": `${d}ms` })}><u>{c === " " ? "\u00a0" : c}</u></i>)}</span>;

/** 고리. play 면 0 에서 차오른다 */
export function Rings({ v, play, size = 330, wait = 300 }: { v: number[]; play?: boolean; size?: number; wait?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), light = use((s) => s.settings.theme === "white"), key = v.map((x) => x.toFixed(3)).join(), from = useRef(play && !calm() ? v.map(() => 0) : v);
  useEffect(() => {
    const c = ref.current!, px = Math.min(3, devicePixelRatio || 1), g = c.getContext("2d")!; c.width = c.height = size * px; let raf = 0, t0 = 0; const a = from.current, still = a.every((x, i) => x === v[i]);
    const paint = (q: number[]) => { g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, size, size); drawRings(g, size / 2, size / 2, size / 2 - 2, q, light); };
    paint(a); if (still) return;
    const step = (t: number) => { t0 ||= t + wait; const q = v.map((x, i) => { const u = Math.max(0, Math.min(1, (t - t0 - i * 140) / 1350)), e = u === 1 ? 1 : 1 - Math.pow(1 - u, 4) * (1 + 1.1 * Math.sin(u * 5) * (1 - u) * 0.18); return a[i] + (x - a[i]) * e; }); paint(q); from.current = q; if (t - t0 < 1350 + 300) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [key, light, size]); // eslint-disable-line
  return <canvas ref={ref} aria-hidden style={{ width: "100%", aspectRatio: "1" }} />;
}
/** 화면 가득 지나가는 최고 기록 */
export const Peak = ({ t, k }: { t: string; k: number }) => <div className="peak" key={k} aria-live="polite">{HUES.map((h, i) => <s key={i} style={css({ "--i": i, background: h[2] })} />)}<b><Rise t="PR" d={260} /></b><p><Rise t={t} d={420} /></p></div>;
/** 휴식 끝 3·2·1 */
export const Count = ({ n }: { n: number }) => <div className="count" aria-hidden><b key={n}>{n}</b><i key={"r" + n} /></div>;
/** 켤 때 고리가 그려지고 열린다 */
export function Splash() {
  const [on, set] = useState(!calm()); useEffect(() => { const t = setTimeout(() => set(false), 1250); return () => clearTimeout(t); }, []);
  return on ? <div className="splash" aria-hidden><span><Rings v={[1, 1, 1]} play size={150} wait={0} /></span></div> : null;
}
