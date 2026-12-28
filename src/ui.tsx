import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { Stage, type Pane } from "./engine/stage";
import { PARTS, GLOW_OF, type Exercise } from "./data";
import { find, use } from "./store";

export const BASE = import.meta.env.BASE_URL;
export let stage: Stage;
export const mount = (c: HTMLCanvasElement, p: (x: number) => void) => { stage = new Stage(c, BASE, p); return stage; };

/** data-glass 요소의 자리를 셰이더에 넘긴다 */
export function panesOf(root: HTMLElement): Pane[] {
  const o = root.getBoundingClientRect();
  return [...root.querySelectorAll<HTMLElement>("[data-glass]")].map((e) => {
    const b = e.getBoundingClientRect();
    return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height, r: parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, frost: +(e.dataset.glass || 3) };
  }).filter((p) => p.w > 4 && p.h > 4 && p.y < o.height && p.y + p.h > 0);
}

const P: Record<string, ReactNode> = {
  play: <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" />, check: <path d="M5 12.5l4.6 4.6L19.5 7" />, plus: <path d="M12 5v14M5 12h14" />, minus: <path d="M5 12h14" />,
  back: <path d="M15 5l-7 7 7 7" />, next: <path d="M9 5l7 7-7 7" />, x: <path d="M6 6l12 12M18 6L6 18" />, swap: <path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" />,
  body: <><circle cx="12" cy="4.6" r="2.3" /><path d="M5 9.5c4.6 1.4 9.4 1.4 14 0M9.2 10.4v10.1M14.8 10.4v10.1M9.2 15.4h5.6" /></>, list: <path d="M4 7h16M4 12h16M4 17h10" />,
  chart: <path d="M4 19V11M10 19V5M16 19v-6M21 19H3" />, gear: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  up: <path d="M12 19V6M6 11.5L12 5.5l6 6" />, down: <path d="M12 5v13M6 12.5l6 6 6-6" />, even: <path d="M5 12h14" />, share: <path d="M12 15V4M8 7.5L12 3.5l4 4M5 12v7.5h14V12" />, copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  save: <path d="M12 4v11M8 11.5l4 4 4-4M5 19.5h14" />, bell: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4" />, film: <><rect x="3.5" y="5.5" width="17" height="13" rx="3.5" /><path d="M10.5 9.5v5l4-2.5z" fill="currentColor" /></>,
  ban: <><circle cx="12" cy="12" r="8" /><path d="M6.5 6.5l11 11" /></>, tip: <><path d="M9 17.5h6M10 20.5h4" /><path d="M8.6 14.4a6 6 0 1 1 6.8 0c-.5.4-.6 1-.6 1.6H9.2c0-.6-.1-1.2-.6-1.6z" /></>, slow: <><circle cx="12" cy="13" r="7.5" /><path d="M12 13V8.5M9.5 2.8h5" /></>,
  feather: <path d="M5 19l9.5-9.5M6.5 17.5c-1-6 3-12 12.5-12.5.5 8-4.5 13-11 12.5M10 13.5h5" />, weight: <path d="M3.5 10v4M6.5 7v10M17.5 7v10M20.5 10v4M6.5 12h11" />, bolt: <path d="M13 3L5.5 13.5H12L11 21l7.5-10.5H12z" />, grip: <path d="M8 6.5h.01M8 12h.01M8 17.5h.01M16 6.5h.01M16 12h.01M16 17.5h.01" strokeWidth="3" />,
  trash: <path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7" />, star: <path d="M12 4l2.3 5.200 5.700.6-4.3 3.800 1.3 5.600L12 16.3 7 19.200l1.3-5.600L4 9.800l5.700-.6z" />, spark: <path d="M12 3.5c.7 5 3 7.5 8 8.5-5 1-7.3 3.5-8 8.5-.7-5-3-7.5-8-8.5 5-1 7.3-3.5 8-8.5z" />, search: <><circle cx="11" cy="11" r="6" /><path d="M15.5 15.5L20 20" /></>, book: <path d="M5 5.5c3-1 5-.5 7 1 2-1.5 4-2 7-1v13c-3-1-5-.5-7 1-2-1.5-4-2-7-1zM12 6.5v13" />,
};
export const Icon = ({ n, s = 22, w = 1.8 }: { n: string; s?: number; w?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{P[n]}</svg>;

type B = ButtonHTMLAttributes<HTMLButtonElement> & { label?: string };
export const Btn = ({ label, className = "", ...p }: B) => <button type="button" aria-label={label} className={className} {...p} />;
export const Round = ({ n, label, on, glass = true, size = 46, ...p }: B & { n: string; label: string; on?: boolean; glass?: boolean; size?: number }) => (
  <Btn label={label} className={`round ${on ? "on" : ""} ${glass ? "" : "soft"}`} style={{ width: size, height: size }} {...(glass && !on ? { "data-glass": "2.5" } : {})} {...p}><Icon n={n} s={size * 0.48} /></Btn>
);

export const Thumb = ({ e, size = 64 }: { e?: Exercise; size?: number }) => {
  const theme = use((s) => s.settings.theme);
  return <span className="thumb" style={{ width: size, height: size }}>{e?.motion ? <img src={`${BASE}thumb/${theme}/${e.motion}.webp`} alt="" loading="lazy" width={size} height={size} draggable={false} /> : <b>{e?.name.slice(0, 1)}</b>}</span>;
};

export const glowOf = (o: Record<string, number>) => { const g: Record<string, number> = {}; for (const [k, v] of Object.entries(o)) for (const m of GLOW_OF[k] ?? [k]) g[m] = Math.max(g[m] ?? 0, v); return g; };
export const glowEx = (e?: Exercise) => (e ? glowOf(Object.fromEntries(Object.entries(e.muscles).map(([m, k]) => [m, k >= 0.8 ? 1 : k * 0.55]))) : {});
export const partName = (p: string) => PARTS[p] ?? p;
export const exName = (id: string) => find(id)?.name ?? id;

export function Sheet({ open, close, children, tall }: { open: boolean; close: () => void; children: ReactNode; tall?: boolean }) {
  const [live, setLive] = useState(open);
  const ref = useRef<HTMLDivElement>(null); const y = useRef<{ at: number; top: boolean } | null>(null);
  useEffect(() => { if (open) setLive(true); else { const t = setTimeout(() => setLive(false), 280); return () => clearTimeout(t); } }, [open]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && close(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open, close]);
  if (!live) return null;
  return (
    <div className={`scrim ${open ? "in" : "out"}`} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className={`sheet ${tall ? "tall" : ""}`} ref={ref} role="dialog" aria-modal="true"
        onTouchStart={(e) => { y.current = { at: e.touches[0].clientY, top: (ref.current!.querySelector(".scroll")?.scrollTop ?? 0) <= 0 || !(e.target as HTMLElement).closest(".scroll") }; }}
        onTouchMove={(e) => { const d = e.touches[0].clientY - y.current!.at; if (y.current!.top && d > 0) ref.current!.style.transform = `translateY(${d}px)`; }}
        onTouchEnd={(e) => { const d = e.changedTouches[0].clientY - y.current!.at; ref.current!.style.transform = ""; if (y.current!.top && d > 90) close(); }}>
        <i className="grab" />{children}
      </div>
    </div>
  );
}

let say: (t: string) => void = () => {};
export const toast = (t: string) => say(t);
export function Toast() {
  const [t, set] = useState<string | null>(null);
  useEffect(() => { let id = 0; say = (x) => { set(x); clearTimeout(id); id = window.setTimeout(() => set(null), 1700); }; }, []);
  return t ? <div className="toast" role="status">{t}</div> : null;
}

/** 큰 숫자판. 아이폰 키보드가 화면을 밀지 않게 직접 그린다 */
export function Pad({ value, unit, done, step }: { value: number | null; unit: string; step: number; done: (v: number) => void }) {
  const [t, set] = useState(""); const now = t === "" ? value ?? 0 : parseFloat(t) || 0;
  const hit = (k: string) => set((s) => (k === "<" ? s.slice(0, -1) : k === "." ? (s.includes(".") ? s : (s || "0") + ".") : (s + k).replace(/^0+(?=\d)/, "").slice(0, 6)));
  const nudge = (d: number) => set(String(Math.max(0, Math.round((now + d) * 100) / 100)));
  return (
    <div className="pad">
      <div className="padtop"><Round n="minus" label="줄이기" glass={false} size={56} onClick={() => nudge(-step)} /><output className={`big ${t === "" ? "ghost" : ""}`}>{t === "" ? value ?? 0 : t}<small>{unit}</small></output><Round n="plus" label="늘리기" glass={false} size={56} onClick={() => nudge(step)} /></div>
      <div className="keys">{["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "<"].map((k) => <Btn key={k} label={k === "<" ? "지우기" : k} onClick={() => hit(k)}>{k === "<" ? <Icon n="back" /> : k}</Btn>)}</div>
      <Btn className="cta" onClick={() => done(now)}><Icon n="check" s={26} w={2.4} /></Btn>
    </div>
  );
}
export const css = (o: Record<string, string | number>) => o as CSSProperties;

// 소리·진동
let ac: AudioContext | null = null;
export const unlock = () => { try { ac ??= new AudioContext(); ac.resume(); } catch { /* 없음 */ } };
export function beep(n = 2) { if (!ac) return; for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.22; o.frequency.value = i === n - 1 ? 1175 : 880; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.19); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2); } navigator.vibrate?.([60, 80, 120]); }
export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement("textarea"); a.value = text; document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); }
  toast("복사했어요");
}
