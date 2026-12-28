import { claim } from "./live";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import type { Exercise } from "./data";
import { find, use } from "./store";

export const BASE = import.meta.env.BASE_URL;

const P: Record<string, ReactNode> = {
  play: <path d="M8.5 5.8v12.4a.6.6 0 0 0 .9.5l9.8-6.2a.6.6 0 0 0 0-1L9.4 5.3a.6.6 0 0 0-.9.5z" fill="currentColor" stroke="none" />, pause: <><rect x="6.5" y="5.5" width="4" height="13" rx="1.4" fill="currentColor" stroke="none" /><rect x="13.5" y="5.5" width="4" height="13" rx="1.4" fill="currentColor" stroke="none" /></>,
  skip: <><path d="M6 6.5v11l8-5.5z" fill="currentColor" /><path d="M17.5 6.5v11" /></>,
  check: <path d="M5 12.5l4.6 4.6L19.5 7" pathLength="1" />, plus: <path d="M12 5v14M5 12h14" />, minus: <path d="M5 12h14" />, back: <path d="M15 5l-7 7 7 7" />, next: <path d="M9 5l7 7-7 7" />, x: <path d="M6 6l12 12M18 6L6 18" />, swap: <path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" />,
  chart: <path d="M5 19v-6M12 19V5M19 19v-9" strokeWidth="2.6" />, gear: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>, cal: <><rect x="4" y="5.5" width="16" height="14.5" rx="3.5" /><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" /></>, new: <><rect x="4.5" y="4.5" width="15" height="15" rx="4" /><path d="M12 8.8v6.4M8.8 12h6.4" /></>, pen: <path d="M5 19l1-4L16 5l3 3L9 18z" />,
  up: <path d="M12 19V6M6 11.5L12 5.5l6 6" />, down: <path d="M12 5v13M6 12.5l6 6 6-6" />, share: <path d="M12 15V4M8 7.5L12 3.5l4 4M5 12v7.5h14V12" />, copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  paste: <><rect x="5.5" y="5" width="13" height="15" rx="2.5" /><path d="M9.5 5V3.5h5V5M12 9.5v6M9.5 13l2.5 2.5 2.5-2.5" /></>, save: <path d="M12 4v11M8 11.5l4 4 4-4M5 19.5h14" />, open: <path d="M12 16V5M8 8.5l4-4 4 4M5 19.5h14" />, bell: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4" />, clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>,
  film: <><rect x="3.5" y="5.5" width="17" height="13" rx="3.5" /><path d="M10.5 9.5v5l4-2.5z" fill="currentColor" /></>, ban: <><circle cx="12" cy="12" r="8" /><path d="M6.5 6.5l11 11" /></>, grip: <path d="M5 9h14M5 15h14" />, stop: <rect x="5.5" y="5.5" width="13" height="13" rx="3" fill="currentColor" stroke="none" />, tint: <><path d="M12 3.5s6.5 6.6 6.5 11a6.5 6.5 0 0 1-13 0c0-4.4 6.5-11 6.5-11z" /><path d="M12 17.5a3 3 0 0 0 3-3" /></>, qr: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2v2M20 14v6h-6v-2" /></>, share2: <path d="M12 15V3.5M8 7l4-3.8L16 7M7 11H5.5v9.5h13V11H17" />, reset: <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 3.5v5h5" />, cloud: <path d="M7.5 18.5h9.8a3.9 3.9 0 0 0 .5-7.8 6 6 0 0 0-11.5 1.2 3.4 3.4 0 0 0 1.2 6.6z" />, folder: <path d="M4 18V7.5A1.5 1.5 0 0 1 5.5 6h4l2 2.2h7A1.5 1.5 0 0 1 20 9.7V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z" />, file: <path d="M7 4h6.5L18 8.5V20H7zM13 4v5h5" />, trash: <path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7" />, search: <><circle cx="11" cy="11" r="6" /><path d="M15.5 15.5L20 20" /></>, book: <path d="M5 5.5c3-1 5-.5 7 1 2-1.5 4-2 7-1v13c-3-1-5-.5-7 1-2-1.5-4-2-7-1zM12 6.5v13" />, half: <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" /></>, name: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 19.5c1-4 4-5 7-5s6 1 7 5" /></>, all: <><circle cx="12" cy="4.8" r="2.2" fill="currentColor" /><path d="M5.5 9.3h13M9.3 9.3v11M14.7 9.3v11M9.3 15h5.4" strokeWidth="2.2" /></>, 
};
export const Icon = ({ n, s = 22, w = 2 }: { n: string; s?: number; w?: number }) => <svg className={`i-${n}`} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{P[n]}</svg>;

/** 말 대신 표정. 입 모양과 눈으로 네 단계 */
export const Face = ({ k, s = 40 }: { k: 1 | 2 | 3 | 4 | "x"; s?: number }) => {
  const mouth = { 1: "M8 17q4-3.6 8 0", 2: "M8.3 15.9h7.4", 3: "M8 14.7q4 3 8 0", 4: "M7.4 13.8h9.2q-.6 5-4.6 5t-4.6-5z", x: "M7.5 16.5l1.8-1.5 1.8 1.5 1.8-1.5 1.8 1.5 1.8-1.5" }[k];
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="10.2" />{k === "x" ? <path d="M7 8.3l2.4 1.5L7 11.2M17 8.3l-2.4 1.5 2.4 1.4" /> : k === 1 ? <path d="M7.3 10.2h2.4M14.3 10.2h2.4" /> : k === 4 ? <path d="M7 10.3q1.3-2 2.6 0M14.4 10.3q1.3-2 2.6 0" /> : <path d="M8.6 9.5v.9M15.4 9.5v.9" strokeWidth="2.4" />}<path d={mouth} fill={k === 4 ? "currentColor" : "none"} /></svg>;
};

type B = ButtonHTMLAttributes<HTMLButtonElement> & { label?: string };
export const Btn = ({ label, className = "", ...p }: B) => <button type="button" aria-label={label} className={className} {...p} />;
export const Ico = ({ n, label, on, s = 22, className = "", ...p }: B & { n: string; label: string; on?: boolean; s?: number }) => <Btn label={label} aria-pressed={on} className={`ico ${on ? "on" : ""} ${className}`} {...p}><Icon n={n} s={s} /></Btn>;

/** 사람 그림의 모습: 바탕 + 자극 부위 색 */
export const lookOf = (q: { theme: string; tint?: boolean }) => q.theme + (q.tint ? "-c" : "");
const src = (d: string, t: string, m: string) => `${BASE}${d}/${t}/${m}.webp`;
export const Thumb = ({ e, size = 56 }: { e?: Exercise; size?: number }) => {
  const theme = use((s) => lookOf(s.settings));
  return <span className="thumb" style={{ width: size, height: size }}>{e?.motion ? <img src={src("thumb", theme, e.motion)} alt="" loading="lazy" draggable={false} /> : <b>{e?.name.slice(0, 1)}</b>}</span>;
};
/** 크게 보여 주는 반복 동작. 정지 그림을 깔고, play 인 자리에만 실시간 3D 가 얹힌다 */
export const Move = ({ e, play, half }: { e?: Exercise; play?: boolean; half?: boolean }) => {
  const theme = use((s) => lookOf(s.settings)), box = useRef<HTMLSpanElement>(null), m = e?.motion;
  useEffect(() => (play && m && box.current ? claim(box.current, m, theme, half) : undefined), [play, m, theme, half]);
  return <span className="mv">{m ? <span className="sq" ref={box}><img src={src("still", theme, m)} alt="" draggable={false} decoding="async" /></span> : <b>{e?.name.slice(0, 1)}</b>}</span>;
};
export const exName = (id: string) => find(id)?.name ?? id;
export const css = (o: Record<string, string | number>) => o as CSSProperties;

/** 자리마다 굴러가는 숫자 */
export const Roll = ({ v }: { v: string }) => <span className="roll" role="text" aria-label={v}>{[...v].map((c, i) => /\d/.test(c) ? <i key={v.length - i} aria-hidden><u style={{ transform: `translateY(${-c * 10}%)` }}>{"0123456789".split("").map((d) => <b key={d}>{d}</b>)}</u></i> : <em key={"s" + (v.length - i)} aria-hidden>{c}</em>)}</span>;

export function Sheet({ open, close, children, tall }: { open: boolean; close: () => void; children: ReactNode; tall?: boolean }) {
  const [live, setLive] = useState(open), ref = useRef<HTMLDivElement>(null), y = useRef<{ at: number; top: boolean } | null>(null), kept = useRef(children); if (open) kept.current = children;
  useEffect(() => { if (open) setLive(true); else { const t = setTimeout(() => setLive(false), 300); return () => clearTimeout(t); } }, [open]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && close(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open, close]);
  if (!live) return null;
  return <div className={`scrim ${open ? "in" : "out"}`} onClick={(e) => e.target === e.currentTarget && close()}>
    <div className={`sheet ${tall ? "tall" : ""}`} ref={ref} role="dialog" aria-modal="true"
      onTouchStart={(e) => { const t = e.target as HTMLElement; y.current = { at: e.touches[0].clientY, top: !t.closest("textarea") && (!t.closest(".scroll") || (ref.current!.querySelector(".scroll")?.scrollTop ?? 0) <= 0) }; }}
      onTouchMove={(e) => { const d = e.touches[0].clientY - y.current!.at; if (y.current!.top && d > 0) ref.current!.style.transform = `translateY(${d}px)`; }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientY - y.current!.at; ref.current!.style.transform = ""; if (y.current!.top && d > 90) close(); }}><i className="grab" />{kept.current}</div></div>;
}
let say: (t: string) => void = () => {};
export const toast = (t: string) => say(t);
export function Toast() {
  const [t, set] = useState<{ t: string; k: number } | null>(null);
  useEffect(() => { let id = 0; say = (x) => { set({ t: x, k: Date.now() }); clearTimeout(id); id = window.setTimeout(() => set(null), 1500); }; }, []);
  return t ? <div className="toast" role="status" key={t.k}>{t.t}</div> : null;
}
export function Pad({ value, unit, done, step, rir, setRir, drop }: { value: number | null; unit: string; step: number; done: (v: number) => void; rir?: number; setRir?: (r: number) => void; drop?: () => void }) {
  const [t, set] = useState(""), now = t === "" ? value ?? 0 : parseFloat(t) || 0;
  const hit = (k: string) => set((s) => (k === "<" ? s.slice(0, -1) : k === "." ? (s.includes(".") ? s : (s || "0") + ".") : (s + k).replace(/^0+(?=\d)/, "").slice(0, 6)));
  const nudge = (d: number) => set(String(Math.max(0, Math.round((now + d) * 100) / 100)));
  return <div className="pad"><div className="padtop"><Ico n="minus" label="줄이기" s={28} onClick={() => nudge(-step)} /><output className={t === "" ? "ghost" : ""}>{t === "" ? value ?? 0 : t}<small>{unit}</small></output><Ico n="plus" label="늘리기" s={28} onClick={() => nudge(step)} /></div>
    {rir !== undefined && <div className="rirs" role="group" aria-label="남긴 횟수"><span>RIR</span>{[0, 1, 2, 3, 4].map((r) => <button type="button" key={r} aria-pressed={r === rir} className={r === rir ? "on" : ""} onClick={() => setRir?.(r)}>{r}</button>)}</div>}
    <div className="keys">{["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "<"].map((k) => <Btn key={k} label={k === "<" ? "지우기" : k} onClick={() => hit(k)}>{k === "<" ? <Icon n="back" /> : k}</Btn>)}</div>
    <div className="acts">{drop && <Ico n="trash" label="세트 지우기" s={26} onClick={drop} />}<Btn className="cta" label="확인" onClick={() => done(now)}><Icon n="check" s={30} w={2.8} /></Btn></div></div>;
}
let ac: AudioContext | null = null;
export const unlock = () => { try { ac ??= new AudioContext(); ac.resume(); } catch { /* 없음 */ } };
export function beep(n = 2) { navigator.vibrate?.([60, 80, 120]); if (!ac) return; for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.22; o.frequency.value = i === n - 1 ? 1175 : 880; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.19); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2); } }
export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement("textarea"); a.value = text; document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); }
  toast("복사됨");
}
