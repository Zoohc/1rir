import { useMemo, useState } from "react";
import { points, stim, work, type Point } from "./stats";
import { bodyOf } from "./body";
import { dateOf, find, show, use } from "./store";
import { Icon, Thumb, css } from "./ui";
import type { Session, SessionEx } from "./coach";
import { DEEP, TONE } from "./ring3d";

type M = "kg" | "one" | "vol" | "idx";
const TAB: [M, string][] = [["kg", "무게"], ["one", "1RM"], ["vol", "볼륨"], ["idx", "근성장"]];
const day = (t: number) => dateOf(t).slice(5, -2);
/** 고리 하나. 지난번만큼이면 한 바퀴, 넘친 만큼은 진한 색으로 더 돈다 */
function Gauge({ t, rate, c, i }: { t: string; rate: number | null; c: string; i: number }) {
  const r = rate ?? 1, v = Math.min(1, r), L = 2 * Math.PI * 41, w = Math.max(0, Math.min(1, r - 1)), arc = (q: number, d: number, k: string) => <circle cx="50" cy="50" r="41" className="on" style={css({ stroke: k, strokeDasharray: `${q * L} ${L}`, "--l": q * L, "--i": i + d })} />;
  return <div className="gauge"><svg viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="41" />{arc(v, 0, c)}{w > 0.004 && arc(w, 5, DEEP[TONE.indexOf(c)])}</svg><b>{rate === null ? "–" : <>{Math.round(rate * 100)}<small>%</small></>}</b><span>{t}</span></div>;
}
/** 세트마다 동그라미 하나. 무거울수록 크고, 안의 숫자가 횟수 */
const Dots = ({ x, max, on }: { x: SessionEx; max: number; on?: boolean }) => <div className={`balls ${on ? "on" : ""}`}>{work(x).map((q, k) => <span key={k}><i style={{ width: 26 + 28 * Math.sqrt((q.kg || max) / (max || 1)), height: 26 + 28 * Math.sqrt((q.kg || max) / (max || 1)) }}>{q.reps}</i><small>{q.kg ? show(q.kg) : ""}</small></span>)}</div>;

/** 한 종목: 이번과 지난번, 늘어 온 선, 지표. at 을 주면 그날이 '이번' */
export function Stat({ ex, sessions, at, close }: { ex: string; sessions: Session[]; at?: string; close: () => void }) {
  const e = find(ex), unit = use((s) => s.settings.unit), all = useMemo(() => points(sessions, ex), [sessions, ex]), k0 = at ? all.findLastIndex((p) => p.id === at) : all.length - 1, body = all.length > 0 && all.every((p) => !p.kg && !bodyOf(p.x)), bare = all.length > 0 && all.every((p) => !p.kg);
  const [m, setM] = useState<M>(bare ? "one" : "kg"), [pick, setPick] = useState<number | null>(null), k = pick ?? k0, now = all[k] as Point | undefined, old = all[k - 1] as Point | undefined;
  if (!now) return <div className="stat"><header><Thumb e={e} size={72} /><h2>{e?.name}</h2></header><p className="none">아직 기록이 없어요</p></div>;
  const U = m === "idx" ? "" : m === "one" && body ? "회" : unit, val = (p: Point) => (m === "idx" || (m === "one" && body) ? Math.round(p[m]) : +show(p[m])), from = Math.max(0, Math.min(k - 6, all.length - 12)), view = all.slice(from, from + 12), W = 366, H = 170, v = view.map((p) => p[m]), hi = Math.max(...v), lo = Math.min(...v), pad = (hi - lo || hi || 1) * 0.18, X = (i: number) => (view.length === 1 ? W / 2 : 16 + ((W - 32) * i) / (view.length - 1)), Y = (z: number) => 26 + (1 - (z - lo + pad) / (hi - lo + pad * 2)) * (H - 52);
  const line = view.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(p[m]).toFixed(1)}`).join(""), sel = k - from, C = TONE[{ kg: 0, one: 2, vol: 0, idx: 1 }[m]], mx = Math.max(...work(now.x).concat(old ? work(old.x) : []).map((q) => q.kg ?? 0)), top = all.reduce((a, p) => (p.one > a.one ? p : a)), heavy = all.reduce((a, p) => (p.kg > a.kg || (p.kg === a.kg && p.reps > a.reps) ? p : a)), r = (f: (p: Point) => number) => (old && f(old) ? f(now) / f(old) : null), gap = old ? Math.round((now.at - old.at) / 864e5) : 0;
  const cells: [string, string, string][] = [[body ? "최다 횟수" : "최고 1RM", body ? `${Math.round(top.one)}회` : `${show(top.one)}${unit}`, day(top.at)], ...(bare ? [] : [["최고 무게", `${show(heavy.kg)}${unit}`, `${heavy.reps}회`] as [string, string, string]]), ["유효 반복", `${work(now.x).reduce((a, q) => a + stim(q), 0)}회`, old ? `지난번 ${work(old.x).reduce((a, q) => a + stim(q), 0)}회` : ""], ["지금까지", `${all.length}번`, `${all.reduce((a, p) => a + work(p.x).length, 0)}세트`]];
  return <div className="stat"><header><Thumb e={e} size={72} /><div><h2>{e?.name}</h2><p>{dateOf(now.at)}{old ? ` · ${gap}일 만에` : ""}</p></div></header>
    <div className="duel"><div className="was"><span>지난번</span><b>{old ? (old.kg ? <>{show(old.kg)}<small>{unit}</small></> : <>{old.reps}<small>회</small></>) : "–"}</b><em>{old?.kg ? `${old.reps}회` : ""}</em></div><Icon n="next" s={26} w={2.6} /><div><span>이번</span><b>{now.kg ? <>{show(now.kg)}<small>{unit}</small></> : <>{now.reps}<small>회</small></>}</b><em>{now.kg ? `${now.reps}회` : ""}</em></div></div>
    <div className="gauges"><Gauge t="볼륨" rate={body ? r((p) => work(p.x).reduce((a, q) => a + (q.reps ?? 0), 0)) : r((p) => p.vol)} c={TONE[0]} i={0} /><Gauge t="근성장" rate={r((p) => p.eff)} c={TONE[1]} i={1} /><Gauge t="스트렝스" rate={r((p) => p.one)} c={TONE[2]} i={2} /></div>
    <div className="seg">{TAB.filter(([z]) => (z !== "kg" || !bare) && (z !== "vol" || !body)).map(([z, t]) => <button key={z} aria-pressed={z === m} className={z === m ? "on" : ""} onClick={() => setM(z)}>{z === "one" && body ? "횟수" : t}</button>)}</div>
    <svg className="curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${e?.name} ${TAB.find((z) => z[0] === m)![1]} 변화`} key={m + from}>
      <defs><linearGradient id="under" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={C} stopOpacity=".3" /><stop offset="1" stopColor={C} stopOpacity="0" /></linearGradient></defs>
      {view.length > 1 && <><path d={`${line}L${X(view.length - 1)} ${H - 22}L${X(0)} ${H - 22}z`} fill="url(#under)" /><path d={line} className="ln" pathLength={1} style={{ stroke: C }} /></>}
      {view.map((p, i) => <g key={p.id + i}>{i === sel && <line x1={X(i)} x2={X(i)} y1={Y(p[m])} y2={H - 20} stroke={C} strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />}<circle cx={X(i)} cy={Y(p[m])} r={i === sel ? 8 : i === sel - 1 ? 6 : 4} fill={i === sel ? C : "var(--sheet)"} stroke={C} strokeWidth="3" />{(i === sel || i === sel - 1 || (sel < 1 && i === 0)) && <text x={Math.max(20, Math.min(W - 20, X(i)))} y={Y(p[m]) - 14} className={i === sel ? "on" : ""}>{val(p)}{i === sel ? U : ""}</text>}{(i === sel || i === 0 || i === view.length - 1) && <text x={Math.max(18, Math.min(W - 18, X(i)))} y={H - 4} className={i === sel ? "on" : ""}>{day(p.at)}</text>}<rect x={X(i) - (W / view.length) / 2} y="0" width={W / view.length} height={H} fill="transparent" onPointerDown={() => setPick(from + i)}><title>{`${dateOf(p.at)} ${val(p)}${U}`}</title></rect></g>)}
    </svg>
    <div className="rowsets">{old && <div><span>지난번</span><Dots x={old.x} max={mx} /></div>}<div><span>이번</span><Dots x={now.x} max={mx} on /></div></div>
    <div className="cells">{cells.map(([t, b, n]) => <div key={t}><span>{t}</span><b>{b}</b><small>{n}</small></div>)}</div>
    <button type="button" className="cta ghost" onClick={close}>닫기</button></div>;
}
