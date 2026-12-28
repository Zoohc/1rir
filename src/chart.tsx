import type * as React from "react";
import { useMemo, useState } from "react";
import { series, show, use, type Metric, type Span } from "./store";
import type { Session } from "./coach";

const SPANS: [Span, string][] = [["day", "일"], ["week", "주"], ["month", "월"], ["year", "연"]];
const NAMES: Record<Metric, string> = { kg: "총 중량", sets: "세트", reps: "횟수", min: "시간", one: "1RM", max: "최고" };
const fmt = (v: number, m: Metric) => (m === "kg" || m === "one" || m === "max" ? (+show(v)).toLocaleString("en-US", { maximumFractionDigits: m === "kg" ? 0 : 1 }) : Math.round(v).toLocaleString("en-US"));

/** 한 계열짜리 막대·선. 막대를 짚으면 그 칸의 값이 위 숫자가 된다. 점선은 평균 */
export function Trend({ sessions, ex, metrics }: { sessions: Session[]; ex?: string; metrics: Metric[] }) {
  const [span, setSpan] = useState<Span>("week"), [metric, setM] = useState<Metric>(metrics[0]), [pick, setPick] = useState<number | null>(null);
  const unit = use((s) => s.settings.unit), m = metrics.includes(metric) ? metric : metrics[0];
  const { b, avg } = useMemo(() => series(sessions, span, m, ex), [sessions, span, m, ex, unit]);
  const last = b.findLastIndex((x) => x.n), sel = pick ?? last, cur = b[sel], prev = b.slice(0, Math.max(0, sel)).findLast((x) => x.n);
  const u = m === "kg" || m === "one" || m === "max" ? unit : m === "sets" ? "세트" : m === "reps" ? "회" : "분";
  const line = m === "one" || m === "max", W = 366, H = 210, base = H - 18, vals = b.filter((x) => x.n).map((x) => x.v), top = Math.max(1e-9, ...vals, avg), low = line && vals.length ? Math.max(0, Math.min(...vals) - (top - Math.min(...vals)) * 0.6 - top * 0.03) : 0;
  const y = (v: number) => base - ((v - low) / (top - low || 1)) * (base - 10), cw = W / b.length, x = (i: number) => cw * (i + 0.5), bw = Math.min(18, cw - 6);
  const pts = b.map((p, i) => [p, i] as const).filter(([p]) => p.n), raw = prev && cur?.n && prev.v ? ((cur.v - prev.v) / prev.v) * 100 : null, d = raw !== null && raw < 0 && sel === b.length - 1 && !line ? null : raw;
  return (
    <div className="trend">
      <div className="row between"><div className="seg">{SPANS.map(([k, n]) => <button key={k} className={k === span ? "on" : ""} aria-pressed={k === span} onClick={() => { setSpan(k); setPick(null); }}>{n}</button>)}</div>
        <div className="seg bare">{metrics.map((k) => <button key={k} className={k === m ? "on" : ""} aria-pressed={k === m} onClick={() => { setM(k); setPick(null); }}>{NAMES[k]}</button>)}</div></div>
      <div className="figures"><div><output className="big">{cur?.n ? fmt(cur.v, m) : "0"}<small>{u}</small></output><p>{cur?.full}{d !== null && Math.abs(d) >= 0.1 ? <b> {d > 0 ? "▲" : "▼"} {Math.abs(d).toFixed(Math.abs(d) < 10 ? 1 : 0)}%</b> : null}</p></div><div className="right"><output className="mid">{fmt(avg, m)}<small>{u}</small></output><p>평균</p></div></div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${NAMES[m]}, 평균 ${fmt(avg, m)}${u}`}>
        <line x1="0" x2={W} y1={base + 0.5} y2={base + 0.5} className="axis" />
        {avg > 0 && <line x1="0" x2={W} y1={y(avg)} y2={y(avg)} className="avg" />}
        {line ? <><path d={pts.map(([p, i], k) => `${k ? "L" : "M"}${x(i)} ${y(p.v)}`).join("")} className="ln" />{pts.map(([p, i]) => <circle key={i} cx={x(i)} cy={y(p.v)} r={i === sel ? 6 : 4} className={i === sel ? "dot on" : "dot"} />)}</>
          : pts.map(([p, i]) => { const t = Math.min(y(p.v), base - 3), r = Math.min(4, (base - t) / 2); return <path key={i} style={{ "--i": i } as React.CSSProperties} className={i === sel ? "col on" : "col"} d={`M${x(i) - bw / 2} ${base}V${t + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${base}z`} />; })}
        {b.map((p, i) => <g key={p.at}>{((span !== "day" && span !== "week") || (b.length - 1 - i) % 2 === 0) && <text x={x(i)} y={H - 4} className={i === sel ? "on" : ""}>{p.label}</text>}<rect x={cw * i} y="0" width={cw} height={H} fill="transparent" onPointerDown={() => setPick(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setPick(i)}><title>{`${p.full} ${fmt(p.v, m)}${u}`}</title></rect></g>)}
      </svg>
    </div>
  );
}
