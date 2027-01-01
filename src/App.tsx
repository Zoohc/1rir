import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FREE, LIBRARY, LOADS, PARTS, newItem, type Day, type Exercise, type Load } from "./data";
import { activeMs, best, e1rm, past, review, suggest, DAY, type Call, type Feel, type Kind, type Session, type SetLog } from "./coach";
import * as S from "./store";
import { headline, judge } from "./judge";
import { added, bodyNow, loadOf } from "./body";
import { find, show, use, set } from "./store";
import { BASE, lookOf, Btn, Face, Ico, Icon, Move, Pad, Roll, Sheet, Thumb, Toast, beep, copy, css, exName, toast, unlock } from "./ui";
import { Trend } from "./chart";
import { Stat } from "./stat";
import { NAMES3, points, score } from "./stats";
import { Count, Peak, Rings, Rise, Splash, burst } from "./fx";
import { hold } from "./live";
import { MATE } from "./site";
import { again, isLink, join, linkText, login, logout, reached, same, site, useCloud, type Entry } from "./cloud";
import { canFolder, clear, connect, resume, take, takeText, useDisk } from "./disk";
import { calendar, give, picture } from "./share";

const KIND: Record<Kind, string> = { w: "웜업세트", t: "탑세트", m: "본세트" }, KG: Record<Kind, string> = { w: "저중량", t: "고중량", m: "중간중량" }, KINDS: Kind[] = ["w", "t", "m"];
const two = (n: number) => String(n).padStart(2, "0");
const mmss = (s: number) => { s = Math.max(0, Math.floor(s)); return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`; };
const big = (kg: number) => Math.round(+show(kg)).toLocaleString("en-US");
const useNow = (on: boolean) => { const [n, f] = useState(Date.now()); useEffect(() => { f(Date.now()); if (!on) return; const i = setInterval(() => f(Date.now()), 250); return () => clearInterval(i); }, [on]); return n; };
const Arrow = ({ c }: { c?: Call }) => (!c || c.dir === "learn" || c.dir === "hold" ? null : <span className={`arrow ${c.dir === "up" ? "up" : "down"}`} aria-label={c.dir === "up" ? "증량" : "감량"}><Icon n={c.dir === "up" ? "up" : "down"} s={13} w={3.2} />{show(Math.abs(c.to - c.from))}</span>);

function Dots({ days, k, go, tell }: { days: Day[]; k: number; go: (n: number) => void; tell: { current: ((n: number) => void) | null } }) {
  const st = use((s) => s), [n, setN] = useState(k); useEffect(() => { tell.current = setN; return () => { tell.current = null; }; }, [tell]); useEffect(() => setN(k), [k]);
  return <div className="dots">{days.map((d, i) => { const did = S.doneThisWeek(st, d.id); return <button type="button" key={d.id} aria-label={d.name} className={`${i === n ? "on" : ""} ${did ? "did" : ""}`} onClick={() => go(i)}><i>{did && <Icon n="check" s={12} w={4} />}</i></button>; })}</div>;
}
// ── 첫 화면: 오늘 할 것 하나. 옆으로 밀면 다른 날, 끝은 자유운동 ──────────
function Home({ at, setAt, edit, start, log, gear }: { at: string; setAt: (id: string) => void; edit: (id: string) => void; start: (d: Day) => void; log: () => void; gear: () => void }) {
  const st = use((s) => s), days = useMemo(() => [...st.routine, FREE], [st.routine]), rail = useRef<HTMLDivElement>(null), k = Math.max(0, days.findIndex((d) => d.id === at)), day = days[k], free = day.id === FREE.id;
  // 넘기는 동안에는 보이는 두 장만 직접 움직이고, 멈춘 뒤에 한 번만 화면을 고친다
  const dot = useRef<(n: number) => void>(null), wait = useRef(0), raf = useRef(0), w = useRef(0), seen = useRef<number[]>([]);
  const paint = () => { raf.current = 0; const r = rail.current; if (!r) return; w.current ||= (r.children[0] as HTMLElement).offsetWidth; const p = r.scrollLeft / w.current, now = [Math.floor(p), Math.ceil(p)];
    for (const n of new Set([...seen.current, ...now])) { const el = r.children[n] as HTMLElement | undefined; if (!el) continue; const x = Math.max(-1, Math.min(1, n - p)), a = Math.abs(x), [f, b] = el.children as unknown as HTMLElement[]; f.style.transform = `translate3d(${(x * -18).toFixed(2)}%,0,0) scale(${(1 - a * 0.26).toFixed(4)})`; b.style.transform = `translate3d(${(x * 30).toFixed(2)}%,0,0)`; f.style.opacity = b.style.opacity = (1 - a * 0.84).toFixed(3); }
    seen.current = now; dot.current?.(Math.max(0, Math.min(days.length - 1, Math.round(p)))); };
  const rest = () => { clearTimeout(wait.current); const r = rail.current; if (!r || !w.current) return; const n = Math.max(0, Math.min(days.length - 1, Math.round(r.scrollLeft / w.current))); hold(false); if (days[n].id !== at) setAt(days[n].id); };
  const scroll = () => { hold(true); raf.current ||= requestAnimationFrame(paint); clearTimeout(wait.current); wait.current = window.setTimeout(rest, 120); };
  const slide = (n: number, smooth = true) => { const r = rail.current; if (!r) return; w.current = (r.children[0] as HTMLElement).offsetWidth; r.scrollTo({ left: n * w.current, behavior: smooth ? "smooth" : "instant" }); if (!smooth) { seen.current = days.map((_, i) => i); paint(); } };
  useEffect(() => { slide(k, false); const f = () => slide(k, false); addEventListener("resize", f); return () => { removeEventListener("resize", f); clearTimeout(wait.current); cancelAnimationFrame(raf.current); hold(false); }; }, [days.length]); // eslint-disable-line
  return <main className="page home">
    <header className="top"><Saved /><span /><Ico n="gear" label="설정" s={26} onClick={gear} /></header>
    <div className="rail" ref={rail} onScroll={scroll}>{days.map((d, n) => <button type="button" key={d.id} className={`day ${n === k ? "on" : ""}`} aria-label={`${d.name}${n === k ? (d.id === FREE.id ? " 시작" : " 수정") : "로 바꾸기"}`} aria-current={n === k} onClick={() => (n !== k ? slide(n) : d.id === FREE.id ? start(d) : edit(d.id))}>
      <span className="fig">{d.items.length ? <Move e={find(d.items[0].ex)} play={n === k} /> : <Icon n="plus" s={120} w={0.9} />}</span><b>{d.name}</b></button>)}</div>
    <Dots days={days} k={k} go={slide} tell={dot} />
    <nav className="dock"><Ico n={free ? "new" : "pen"} label={free ? "새 루틴 만들기" : "루틴 수정"} s={26} onClick={() => edit(free ? S.newDay() : day.id)} /><Btn className="go" label={st.active ? "이어서 하기" : "운동 시작"} disabled={!st.active && !free && !day.items.length} onClick={(v) => { unlock(); burst(v.currentTarget, { far: 96, n: 18 }); start(day); }}>{st.active && <span className="pulse" />}<Icon n="play" s={38} /></Btn><Ico n="chart" label="기록" s={26} onClick={log} /></nav>
  </main>;
}

/** 표정을 누르면 시작. 뻐근한 곳은 아픈 얼굴을 눌렀을 때만 */
function Ready({ day, close, go }: { day: Day | null; close: () => void; go: (c: number, s: string[]) => void }) {
  const [sore, setSore] = useState<string[]>([]), [ask, setAsk] = useState(false), st = use((s) => s), ps = [...new Set((day?.items ?? []).map((i) => find(i.ex)?.main).filter(Boolean))] as string[], rest = st.deload || S.suggestDeload(st);
  useEffect(() => { if (day) { setSore([]); setAsk(false); } }, [day]);
  return <Sheet open={!!day} close={close}>
    {ask && <div className="chips mid">{ps.map((p) => <button key={p} aria-pressed={sore.includes(p)} className={sore.includes(p) ? "on" : ""} onClick={() => setSore((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]))}>{PARTS[p]}</button>)}</div>}
    <div className="faces" role="group" aria-label="오늘 컨디션, 누르면 시작">{([1, 2, 3, 4] as const).map((n) => <Btn key={n} label={["지침", "무거움", "보통", "최고"][n - 1]} onClick={() => go(n, sore)}><Face k={n} s={62} /></Btn>)}</div>
    <div className="chips mid"><button aria-label="근육통" aria-pressed={ask} className={ask ? "on" : ""} onClick={() => { setAsk(!ask); setSore([]); }}><Face k="x" s={24} /></button>{rest && <button aria-pressed={st.deload} className={st.deload ? "on" : ""} onClick={() => set((s) => ({ deload: !s.deload }))}>디로드</button>}</div>
  </Sheet>;
}

// ── 루틴 수정 ───────────────────────────
function Edit({ id, back, view, add }: { id: string; back: () => void; view: (f: Focus) => void; add: () => void }) {
  const st = use((s) => s), day = st.routine.find((d) => d.id === id), [drag, setDrag] = useState<{ k: number; y: number; dy: number } | null>(null), [again, setAgain] = useState(false), H = 84;
  if (!day) return null;
  const to = drag ? Math.max(0, Math.min(day.items.length - 1, drag.k + Math.round(drag.dy / H))) : 0;
  const move = (from: number, n: number) => n >= 0 && n < day.items.length && S.editRoutine(id, (q) => { const c = [...q], [m] = c.splice(from, 1); c.splice(n, 0, m); return c; });
  return <main className="page edit"><header className="top"><Ico n="back" label="뒤로" s={26} onClick={back} /><input value={day.name} maxLength={12} aria-label="루틴 이름" onChange={(e) => S.editDay(id, { name: e.target.value })} onBlur={(e) => !e.target.value.trim() && S.editDay(id, { name: "루틴" })} /><Ico n="reset" label="초기화" onClick={() => setAgain(true)} /></header>
    <div className="body">{day.items.map((i, k) => { const e = find(i.ex), me = drag?.k === k, shift = drag && !me ? (k > drag.k && k <= to ? -H : k < drag.k && k >= to ? H : 0) : 0;
      return <div key={i.uid} className={`item ${me ? "lift" : ""}`} style={me || shift ? { transform: `translateY(${me ? drag!.dy : shift}px)` } : undefined}>
        <Btn className="cut" label={`${e?.name} 빼기`} onClick={() => S.editRoutine(id, (q) => q.filter((z) => z.uid !== i.uid))}><Icon n="minus" s={15} w={3.4} /></Btn>
        <Btn className="line" label={e?.name} onClick={() => view({ id: i.ex, from: "routine", uid: i.uid, day: id })}><Thumb e={e} size={64} /><b>{e?.name}</b></Btn>
        <span className="handle" role="button" tabIndex={0} aria-label={`${e?.name} 순서 옮기기`} onKeyDown={(v) => { if (v.key === "ArrowUp") move(k, k - 1); if (v.key === "ArrowDown") move(k, k + 1); }} onPointerDown={(v) => { v.currentTarget.setPointerCapture(v.pointerId); setDrag({ k, y: v.clientY, dy: 0 }); }} onPointerMove={(v) => drag && setDrag({ ...drag, dy: v.clientY - drag.y })} onPointerUp={() => { if (drag && to !== drag.k) move(drag.k, to); setDrag(null); }} onPointerCancel={() => setDrag(null)}><Icon n="grip" /></span>
      </div>; })}</div>
    <nav className="dock"><Btn className="go" label="운동 추가" onClick={add}><Icon n="plus" s={36} w={2.4} /></Btn></nav>
    <Sheet open={again} close={() => setAgain(false)}><div className="undo"><Btn className="cta" onClick={() => { S.resetDay(id); setAgain(false); toast("처음으로 돌렸어요"); }}><Icon n="reset" s={22} />{S.isBase(id) ? `${day.name} 초기화` : `${day.name} 비우기`}</Btn><Btn className="cta ghost" onClick={() => { setAgain(false); back(); S.resetAll(); toast("처음으로 돌렸어요"); }}><Icon n="reset" s={22} />루틴 전체 초기화</Btn></div></Sheet>
  </main>;
}

// ── 운동: 한 화면에 한 종목. 아래로 내리면 다음 ────────────────
function Row({ q, n, x, e, on, unit, near, tick, pad }: { near?: boolean; q: SetLog; n: number; x: number; e: Exercise; on: boolean; unit: string; tick: () => void; pad: (f: "kg" | "reps") => void }) {
  const raw = q.kg ?? q.hint?.kg ?? null, kg = raw && bodyNow(e.id) ? added({ ex: e.id, bw: bodyNow(e.id) }, raw) : raw, reps = q.reps ?? q.hint?.reps ?? q.lo, body = e.load === "body";
  return <div className={`set ${q.done ? "done" : ""} ${on ? "now" : ""}`} data-set={`${x}.${n}`}>
    <span className="tag">{KIND[q.kind]}{on && q.kind !== "w" && <small>{q.rir} RIR</small>}</span>
    <button className={`cell ${kg === null || (body && !kg) ? "word" : ""}`} aria-label="중량" onClick={() => pad("kg")}>{body && !kg ? "맨몸" : kg === null ? KG[q.kind] : <>{near && !q.done && q.kg === null && <em>≈</em>}<b key={kg}>{show(kg)}</b><small>{unit}</small></>}</button>
    <button className="cell" aria-label="횟수" onClick={() => pad("reps")}><b>{q.reps === null && kg === null && q.kind !== "w" ? `${q.lo}-${q.hi}` : reps}</b><small>회</small></button>
    <button className="tick" aria-label={q.done ? "체크 취소" : "세트 체크"} aria-pressed={q.done} onClick={tick}><Icon n="check" s={on ? 30 : 17} w={on ? 2.8 : 3.4} /></button>
  </div>;
}
function Workout({ leave, done, view, add }: { leave: () => void; done: (s: Session | null) => void; view: (f: Focus) => void; add: () => void }) {
  const a = use((s) => s.active)!, g = use((s) => s.settings), now = useNow(!a.paused), t = a.paused ?? now, page = useRef<HTMLDivElement>(null);
  const full = (x: Session["ex"][0]) => x.sets.length > 0 && x.sets.every((q) => q.done), closed = (x: Session["ex"][0]) => full(x) && !!x.feel, first = () => { const k = S.get().active!.ex.findIndex((x) => !closed(x)); return k < 0 ? S.get().active!.ex.length : k; };
  const [cur, setCur] = useState(first), [pad, setPad] = useState<{ x: number; s: number; f: "kg" | "reps"; go?: boolean } | null>(null), [more, setMore] = useState(false), [peak, setPeak] = useState<{ t: string; k: number } | null>(null), hit = useRef(new Set<string>()), rang = useRef(0), many = useRef(a.ex.length), [halt, setHalt] = useState(false), [drop, setDrop] = useState(false);
  const left = a.rest ? (a.rest.end - t) / 1000 : 0, total = S.volume(a), any = a.ex.some((x) => x.sets.some((q) => q.done));
  useEffect(() => { if (a.rest && !a.paused && now >= a.rest.end) { if (g.sound && rang.current !== a.rest.end && now - a.rest.end < 5000) beep(); rang.current = a.rest.end; S.edit((s) => ({ ...s, rest: undefined })); } }, [now, a.rest, a.paused, g.sound]);
  useEffect(() => { let w: { release(): Promise<void> } | undefined; const ask = () => (navigator as unknown as { wakeLock?: { request(t: string): Promise<typeof w> } }).wakeLock?.request("screen").then((l) => (w = l)).catch(() => {}); ask(); const v = () => document.visibilityState === "visible" && ask(); document.addEventListener("visibilitychange", v); return () => { document.removeEventListener("visibilitychange", v); w?.release().catch(() => {}); }; }, []);
  const glide = useCallback((k: number, wait = 0, smooth = true) => setTimeout(() => { const p = page.current, el = p?.children[k] as HTMLElement | undefined; if (p && el) p.scrollTo({ top: el.offsetTop, behavior: smooth ? "smooth" : "instant" }); }, wait), []);
  useEffect(() => { glide(cur, 0, false); }, []); // eslint-disable-line
  useEffect(() => { if (a.ex.length > many.current) glide(a.ex.length - 1, 60); many.current = a.ex.length; }, [a.ex.length, glide]);
  const scroll = () => { const p = page.current!, y = p.scrollTop + p.clientHeight * 0.45; let k = 0; [...p.children].forEach((c, n) => { if ((c as HTMLElement).offsetTop <= y) k = n; }); if (k !== cur) { setCur(k); setMore(false); } };
  const log = (x: number, n: number, kg: number) => {
    const q = S.get().active!.ex[x].sets[n], reps = q.reps ?? q.hint?.reps ?? q.lo;
    S.setKg(x, n, kg); S.check(x, n, kg, reps); if (q.kind === "t" && kg > 0) S.guessMain(x, kg, reps, q.rir);
    navigator.vibrate?.(14); S.rest(g.rest[q.kind]);
    const X = S.get().active!.ex[x], e = find(X.ex)!, gain = Math.round(+show(loadOf(X, kg) * reps * e.mult)), dot = page.current?.querySelector(`[data-set="${x}.${n}"] .tick`) ?? null;
    burst(dot, { note: gain ? `+${gain.toLocaleString("en-US")}` : `${reps}회` });
    if (q.kind !== "w" && loadOf(X, kg) > 0 && !hit.current.has(X.uid)) { const old = Math.max(0, ...past(S.get().sessions, X.ex, true).map((h) => best(h.x))); if (old && e1rm(loadOf(X, kg), reps, q.rir) > old * 1.001) { hit.current.add(X.uid); const k = Date.now(); setTimeout(() => setPeak({ t: kg ? `${show(kg)}${g.unit} × ${reps}` : `${reps}회`, k }), 420); setTimeout(() => setPeak((p) => (p?.k === k ? null : p)), 2300); } }
  };
  const tick = (x: number, n: number) => { unlock(); const X = a.ex[x], q = X.sets[n], e = find(X.ex)!; if (q.done) return S.editSet(x, n, { done: false, at: undefined, gap: undefined, due: undefined }); const kg = q.kg ?? q.hint?.kg ?? (e.load === "body" ? 0 : null); if (kg === null) return setPad({ x, s: n, f: "kg", go: true }); log(x, n, kg); };
  const feel = (x: number, f: Feel) => { S.feel(x, f); const ex = S.get().active!.ex, n = ex.findIndex((q, k) => k > x && !closed(q)); glide(n >= 0 ? n : first(), 380); };
  const P = pad && a.ex[pad.x]?.sets[pad.s], pe = pad && a.ex[pad.x] && find(a.ex[pad.x].ex);
  return <main className={`page work ${a.paused ? "halt" : ""}`}>
    <header className="top"><Ico n="down" label="나가기 (기록은 유지)" s={26} onClick={leave} /><div className="track">{a.ex.map((x, k) => <button type="button" key={x.uid} aria-label={exName(x.ex)} className={k === cur ? "on" : ""} onClick={() => glide(k)}><i><u style={{ transform: `scaleX(${x.sets.length ? x.sets.filter((q) => q.done).length / x.sets.length : 0})` }} /></i></button>)}</div><Ico n="stop" label="운동 정지" s={24} onClick={() => setHalt(true)} /></header>
    <div className="reel" ref={page} onScroll={scroll}>
      {a.ex.map((x, k) => { const e = find(x.ex); if (!e) return <section key={x.uid} />; const at = x.sets.findIndex((q) => !q.done);
        return <section key={x.uid + x.ex} className={`ex ${k === cur ? "cur" : ""}`}>
          <Btn className="show" label={`${e.name} 크게 보기`} onClick={() => view({ id: x.ex, from: "workout", x: k, uid: x.uid })}><Move e={e} play={k === cur} half /><b>{k === cur ? <Rise t={e.name} /> : e.name}<Arrow c={x.call} /></b></Btn>
          <div className="sets">{x.sets.map((q, n) => <Row key={n} q={q} n={n} x={k} e={e} unit={g.unit} near={x.est === "near"} on={n === at} tick={() => tick(k, n)} pad={(f) => setPad({ x: k, s: n, f })} />)}
            {full(x) && <div className="faces small" role="group" aria-label="운동 느낌">{([["pain", "x", "통증"], ["heavy", 1, "무거움"], ["good", 3, "적당"], ["light", 4, "가벼움"]] as [Feel, 1 | 3 | 4 | "x", string][]).map(([f, m, n]) => <Btn key={f} label={n} aria-pressed={x.feel === f} className={x.feel === f ? "on" : ""} onClick={(v) => { burst(v.currentTarget, { far: 58, n: 12 }); feel(k, f); }}><Face k={m} s={44} /></Btn>)}</div>}
            <div className="more">{more && k === cur ? KINDS.map((q) => <button type="button" key={q} onClick={() => { S.addSet(k, q); setMore(false); }}>{KIND[q]}</button>) : <Btn label="세트 추가" onClick={() => { setCur(k); setMore(true); }}><Icon n="plus" s={24} w={2.4} /></Btn>}</div></div>
        </section>; })}
      <section className="ex last">{any ? <><output className="huge"><Roll v={big(total)} /><small>{g.unit}</small></output><Btn className="go" label="운동 완료" onClick={() => done(S.finish())}><Icon n="check" s={44} w={2.8} /></Btn><Ico n="plus" label="운동 추가" s={28} onClick={add} /></>
        : <><Btn className="go" label="운동 추가" onClick={add}><Icon n="plus" s={44} w={2.4} /></Btn><Ico n="trash" label="기록 없이 나가기" s={26} onClick={() => { leave(); set(() => ({ active: null })); }} /></>}</section>
    </div>
    {a.rest && !a.paused && left > 0 && left <= 3 && <Count n={Math.ceil(left)} />}{peak && <Peak {...peak} />}
    <div className={`pod ${a.rest ? "resting" : ""} ${a.rest && left <= 10 ? "soon" : ""}`} style={css({ "--p": a.rest ? Math.max(0, Math.min(1, left / a.rest.len)) : 0 })}>
      <Ico n={a.paused ? "play" : "pause"} label={a.paused ? "다시 시작" : "일시정지"} s={28} onClick={() => (a.paused ? S.resume() : S.pause())} />
      <output aria-label={a.rest ? "남은 휴식" : "운동 시간"}>{a.rest ? mmss(Math.ceil(left)) : mmss(activeMs(a, now) / 1000)}</output>
      {a.rest ? <Ico n="skip" label="휴식 건너뛰기" s={28} onClick={() => S.edit((s) => ({ ...s, rest: undefined }))} /> : <i />}
    </div>
    <Sheet open={halt} close={() => { setHalt(false); setDrop(false); }}><div className="undo">{any && <Btn className="cta" onClick={() => { setHalt(false); done(S.finish()); }}><Icon n="check" s={24} w={3} />여기까지 저장</Btn>}
      <Btn className={`cta ${any ? "ghost" : ""}`} onClick={() => { if (any && !drop) return setDrop(true); setHalt(false); leave(); set(() => ({ active: null })); toast("저장하지 않고 끝냈어요"); }}><Icon n="trash" s={22} />{any && drop ? "한 번 더 누르면 지워져요" : any ? "저장 안 하고 끝내기" : "운동 그만하기"}</Btn></div></Sheet>
    <Sheet open={!!pad} close={() => setPad(null)}>{pad && P && pe && <Pad key={`${pad.x}.${pad.s}${pad.f}`} unit={pad.f === "kg" ? g.unit : "회"} step={pad.f === "kg" ? Math.round(S.stepOf(pe) * (g.unit === "lb" ? S.LB : 1) * 10) / 10 : 1} value={pad.f === "kg" ? ((v) => (v === null ? null : +show(v)))(P.kg ?? P.hint?.kg ?? null) : P.reps ?? P.hint?.reps ?? null}
      rir={pad.f === "reps" && P.kind !== "w" ? P.rir : undefined} setRir={(r) => S.editSet(pad.x, pad.s, { rir: r })} drop={() => { const { x, s } = pad; setPad(null); S.dropAt(x, s); }}
      done={(v) => { if (pad.f === "reps") S.editSet(pad.x, pad.s, { reps: Math.max(1, Math.round(v)) }); else if (pad.go && (v > 0 || pe.load === "body")) log(pad.x, pad.s, S.toKg(v)); else if (v > 0 || pe.load === "body") S.setKg(pad.x, pad.s, S.toKg(v)); setPad(null); }} />}</Sheet>
  </main>;
}

// ── 완료: 고리 셋, 총 kg, 한 종목 ───────────────────
/** 공유하기 전에 오늘 운동을 되짚는다. 종목마다 한 일과 다음에 할 일 한 줄씩 */
const MARK = { up: "up", push: "up", rest: "clock", down: "down", stop: "x", good: "check" } as const;
function Talk({ s, back, share }: { s: Session; back: () => void; share: () => void }) {
  const st = use((q) => q), u = st.settings.unit, a = useMemo(() => judge(s, st.sessions, (id) => find(id), (kg) => `${show(kg)}${u}`), [s, st.sessions, u]);
  return <main className="page talk"><header className="top"><Ico n="back" label="뒤로" s={26} onClick={back} /><span /></header>
    <div className="body"><h1>{headline(a)}</h1>{a.map((q, k) => <div className={`say ${q.tone}`} key={q.ex + k} style={css({ "--i": k })}><Thumb e={find(q.ex)} size={56} /><div><b>{exName(q.ex)}</b>{q.to !== undefined && q.from !== undefined && Number.isInteger(+show(Math.abs(q.to - q.from))) && <em>{q.to > q.from ? "+" : "-"}{show(Math.abs(q.to - q.from))}{u}</em>}<p>{q.line}</p><strong><Icon n={MARK[q.tone]} s={17} w={2.8} />{q.todo}</strong></div></div>)}</div>
    <nav className="dock"><i /><Btn className="go" label="공유 이미지 보기" onClick={share}><Icon n="share" s={34} w={2.2} /></Btn><i /></nav></main>;
}
function Done({ s, close, edit }: { s: Session; close: () => void; edit: () => void }) {
  const st = use((q) => q), v = S.volume(s), [n, setN] = useState(0), [look, setLook] = useState(false), [talk, setTalk] = useState(false), [stat, setStat] = useState<string | null>(null), q3 = useMemo(() => score(s, st.sessions), [s, st.sessions]);
  // 축하 움직임이 끝나면 공유 이미지를 미리 만들어 둔다
  useEffect(() => { const t = setTimeout(() => { const q = S.get().settings; picture(s, q.theme === "white", !!q.tint).catch(() => {}); }, 3200); return () => clearTimeout(t); }, [s]);
  const calls = useMemo(() => Object.fromEntries(judge(s, st.sessions, (id) => find(id), String).filter((q) => q.to !== undefined && q.from !== undefined).map((q) => [q.ex, { dir: q.to! > q.from! ? "up" : "down", from: q.from!, to: q.to!, why: "" } as Call])), [s]); // eslint-disable-line
  const mid = useRef<HTMLDivElement>(null); useEffect(() => { const t = setTimeout(() => setN(v), 700), u = setTimeout(() => burst(mid.current, { far: 200, n: 36 }), 1700); return () => { clearTimeout(t); clearTimeout(u); }; }, [v]);
  return <main className="page fin"><header className="top"><Ico n="x" label="닫기" s={26} onClick={close} /><span />{!canFolder && <Ico n="save" label="맥으로 보낼 파일 저장" s={24} onClick={saveFile} />}<Ico n="pen" label="기록 수정" s={24} onClick={edit} /></header>
    <div className="body">
      <div className="score" ref={mid}><Rings v={q3.fill} play /></div>
      <output className="huge"><Roll v={big(n)} /><small>{st.settings.unit}</small></output>
      <div className="legend">{NAMES3.map((t, k) => <span key={t}><i className={`r${k}`} />{t}<b>{q3.rate[k] === null ? "첫 기록" : `${Math.round(q3.rate[k]! * 100)}%`}</b></span>)}</div>
      <p className="versus">{q3.prev ? `${S.dateOf(q3.prev.start)} ${q3.prev.name}보다` : q3.rate[0] === null ? "" : "종목마다 지난번보다"}</p>
      {s.ex.map((x, k) => <Btn className="did" label={`${exName(x.ex)} 비교 보기`} key={x.uid} style={css({ "--i": k })} onClick={() => setStat(x.ex)}><Thumb e={find(x.ex)} size={52} /><b>{exName(x.ex)}</b><Arrow c={calls[x.ex]} /><span>{S.bestText(x)}</span><Icon n="next" s={16} w={2.6} /></Btn>)}
    </div>
    <nav className="dock"><Ico n="copy" label="글로 복사" s={26} onClick={() => copy(S.toText(s))} /><Btn className="go" label="오늘 운동 피드백 보기" onClick={() => setTalk(true)}><Icon n="next" s={40} w={2.6} /></Btn><Ico n="check" label="닫기" s={28} onClick={close} /></nav>
    {talk && <Talk s={s} back={() => setTalk(false)} share={() => setLook(true)} />}{look && <Preview s={s} close={() => setLook(false)} />}<Sheet open={!!stat} close={() => setStat(null)} tall>{stat && <div className="scroll"><Stat ex={stat} sessions={st.sessions} at={s.id} close={() => setStat(null)} /></div>}</Sheet>
  </main>;
}
/** 이름 옆의 작은 선. 누르면 자세한 그래프가 열린다는 표시이기도 하다 */
const Spark = ({ p }: { p: number[] }) => { if (p.length < 2) return <Icon n="chart" s={22} />; const lo = Math.min(...p), hi = Math.max(...p), y = (v: number) => (hi === lo ? 14 : 24 - ((v - lo) / (hi - lo)) * 20), d = p.map((v, i) => `${i ? "L" : "M"}${3 + (i * 52) / (p.length - 1)} ${y(v).toFixed(1)}`).join(""); return <svg className="spark" viewBox="0 0 62 28" width="62" height="28" aria-hidden><path d={d} /><circle cx="55" cy={y(p.at(-1)!)} r="4" /></svg>; };
/** 보내기 전에 완성된 그림을 크게 본다. 바탕과 자극 부위 색을 여기서만 바꿔 볼 수 있다 */
function Preview({ s, close }: { s: Session; close: () => void }) {
  const g = S.get().settings, [light, setLight] = useState(g.theme === "white"), [tint, setTint] = useState(!!g.tint), [pic, setPic] = useState<{ url: string; file: Blob } | null>(null), [busy, setBusy] = useState(true);
  useEffect(() => { let live = true; setBusy(true); picture(s, light, tint).then((p) => { if (live) { setPic(p); setBusy(false); } }).catch(() => { if (live) { setBusy(false); toast("이미지를 만들지 못했어요"); } }); return () => { live = false; }; }, [s, light, tint]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && close(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [close]);
  return <main className="page shot" role="dialog" aria-label="공유 이미지 미리보기"><header className="top"><Ico n="x" label="닫기" s={26} onClick={close} /><span /></header>
    <div className="frame"><div className={`paper ${light ? "light" : ""} ${busy ? "busy" : ""}`}>{pic && <img key={pic.url} src={pic.url} alt={`${S.dateOf(s.start)} ${s.name} 공유 이미지`} />}{busy && <i className="spin" />}</div></div>
    <nav className="dock"><Ico n="half" label={light ? "어두운 바탕으로" : "밝은 바탕으로"} on={light} s={26} onClick={() => setLight(!light)} /><Btn className="go" label="공유" disabled={busy || !pic} onClick={() => give(pic!.file, `1RIR_${S.dateOf(s.start).slice(0, -2).replaceAll(".", "-")}.png`)}><Icon n="share" s={34} w={2.2} /></Btn><Ico n="tint" label={tint ? "자극 부위 흑백으로" : "자극 부위 컬러로"} on={tint} s={26} onClick={() => setTint(!tint)} /></nav>
  </main>;
}

// ── 지난 기록 하루: 읽기, 연필을 누르면 고치기 ────────────────
const local = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`; };
function Record({ id, open, close, pick }: { id: string; open?: boolean; close: () => void; pick: (f: (e: Exercise) => void) => void }) {
  const s = use((q) => q.sessions.find((z) => z.id === id)), g = use((q) => q.settings), [edit, setEdit] = useState(!!open), [pad, setPad] = useState<{ x: number; s: number; f: "kg" | "reps" | "min" } | null>(null), [more, setMore] = useState(-1), [bin, setBin] = useState(false), [stat, setStat] = useState<string | null>(null), ss = use((q) => q.sessions);
  useEffect(() => { if (!s || !s.ex.length) { if (s) S.removeSession(id); close(); } }, [s]); // eslint-disable-line
  if (!s || !s.ex.length) return null;
  const mins = Math.max(1, Math.round(activeMs(s) / 6e4)), P = pad && s.ex[pad.x]?.sets[pad.s], pe = pad && s.ex[pad.x] && find(s.ex[pad.x].ex);
  return <main className={`page rec ${edit ? "editing" : ""}`}><header className="top"><Ico n="back" label="뒤로" s={26} onClick={close} /><span />{edit && <Ico n="trash" label="기록 삭제" s={24} onClick={() => setBin(true)} />}<Ico n={edit ? "check" : "pen"} label={edit ? "수정 끝내기" : "기록 수정"} s={24} on={edit} onClick={() => { setEdit(!edit); setMore(-1); }} /></header>
    <div className="body">
      <div className="head">{edit ? <input type="datetime-local" aria-label="날짜와 시작 시각" value={local(s.start)} onChange={(e) => { const t = new Date(e.target.value).getTime(); if (!isNaN(t)) S.pastWhen(id, t); }} /> : <time>{S.dateOf(s.start)}</time>}
        {edit ? <input value={s.name} maxLength={12} aria-label="이름" onChange={(e) => S.editSession(id, (q) => ({ ...q, name: e.target.value }))} onBlur={(e) => !e.target.value.trim() && S.editSession(id, (q) => ({ ...q, name: "운동" }))} /> : <h1>{s.name}</h1>}
        <p><b>{big(S.volume(s))}<small>{g.unit}</small></b><button type="button" disabled={!edit} aria-label="운동 시간" onClick={() => setPad({ x: -1, s: 0, f: "min" })}><b>{mins}<small>분</small></b></button></p></div>
      {s.ex.map((x, k) => { const e = find(x.ex); return <section key={x.uid} className="rex">
        <header><Btn className="line" label={edit ? `${exName(x.ex)} 다른 운동으로 바꾸기` : `${exName(x.ex)} 그래프 보기`} onClick={() => (edit ? pick((q) => S.pastEx(id, q, k)) : setStat(x.ex))}><Thumb e={e} size={64} /><b>{exName(x.ex)}</b>{!edit && <Spark p={points(ss.filter((z) => z.start <= s.start), x.ex).slice(-10).map((z) => z.one)} />}</Btn>{edit && <><Ico n="plus" label="세트 추가" s={22} onClick={() => setMore(more === k ? -1 : k)} /><Ico n="trash" label={`${exName(x.ex)} 삭제`} s={21} onClick={() => S.editSession(id, (q) => ({ ...q, ex: q.ex.filter((_, n) => n !== k) }))} /></>}</header>
        {edit && more === k && <div className="more">{KINDS.map((q) => <button type="button" key={q} onClick={() => { S.pastAdd(id, k, q); setMore(-1); }}>{KIND[q]}</button>)}</div>}
        {x.sets.map((q, n) => <div key={n} className={`rs ${q.kind}`}>{edit && <Btn className="cut" label="세트 삭제" onClick={() => S.pastSet(id, k, n, null)}><Icon n="minus" s={14} w={3.4} /></Btn>}<span>{KIND[q.kind]}</span><button type="button" disabled={!edit} aria-label="중량" onClick={() => setPad({ x: k, s: n, f: "kg" })}><b>{q.kg ? show(q.kg) : e?.load === "body" ? "맨몸" : 0}</b>{q.kg || e?.load !== "body" ? <small>{g.unit}</small> : null}</button><button type="button" disabled={!edit} aria-label="횟수" onClick={() => setPad({ x: k, s: n, f: "reps" })}><b>{q.reps}</b><small>회</small></button><em>{q.kind === "w" || s.ref ? "" : `${q.rir} RIR`}</em></div>)}
      </section>; })}
      {edit && <Btn className="addx" label="운동 추가" onClick={() => pick((q) => S.pastEx(id, q))}><Icon n="plus" s={30} w={2.2} /></Btn>}
    </div>
    {!edit && <Foot s={s} />}<Sheet open={!!stat} close={() => setStat(null)} tall>{stat && <div className="scroll"><Stat ex={stat} sessions={ss} at={id} close={() => setStat(null)} /></div>}</Sheet>
    <Sheet open={!!pad} close={() => setPad(null)}>{pad?.f === "min" ? <Pad key="min" unit="분" step={5} value={mins} done={(v) => { if (v >= 1) S.pastMin(id, Math.round(v)); setPad(null); }} /> : pad && P && pe && <Pad key={`${pad.x}.${pad.s}${pad.f}`} unit={pad.f === "kg" ? g.unit : "회"} step={pad.f === "kg" ? Math.round(S.stepOf(pe) * (g.unit === "lb" ? S.LB : 1) * 10) / 10 : 1} value={pad.f === "kg" ? +show(P.kg ?? 0) : P.reps}
      rir={pad.f === "reps" && P.kind !== "w" ? P.rir : undefined} setRir={(r) => S.pastSet(id, pad.x, pad.s, { rir: r })} drop={() => { const { x, s: n } = pad; setPad(null); S.pastSet(id, x, n, null); }}
      done={(v) => { if (pad.f === "kg") { if (v > 0 || pe.load === "body") S.pastSet(id, pad.x, pad.s, { kg: S.toKg(v) }); } else if (v >= 1) S.pastSet(id, pad.x, pad.s, { reps: Math.round(v) }); setPad(null); }} />}</Sheet>
    <Sheet open={bin} close={() => setBin(false)}><Btn className="cta" label="이 기록 삭제" onClick={() => { S.removeSession(id); toast("삭제됨"); }}><Icon n="trash" s={24} />{S.dateOf(s.start).slice(5)} 삭제</Btn></Sheet>
  </main>;
}
const Foot = ({ s }: { s: Session }) => { const [look, setLook] = useState(false), [talk, setTalk] = useState(false); return <><nav className="dock slim"><Ico n="copy" label="글로 복사" s={26} onClick={() => copy(S.toText(s))} /><Ico n="share" label="공유 이미지 보기" s={26} onClick={() => (s.ref ? setLook : setTalk)(true)} /></nav>{talk && <Talk s={s} back={() => setTalk(false)} share={() => setLook(true)} />}{look && <Preview s={s} close={() => setLook(false)} />}</>; };

/** 달력: 운동한 날은 찬 동그라미. 누르면 그날 기록 */
function Month({ ss, one }: { ss: Session[]; one: (s: Session) => void }) {
  const unit = use((q) => q.settings.unit), [m, setM] = useState(() => { const d = new Date(ss[0]?.start ?? Date.now()); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }), [day, setDay] = useState<number | null>(null), d0 = new Date(m), y = d0.getFullYear(), mo = d0.getMonth(), lead = (d0.getDay() + 6) % 7, len = new Date(y, mo + 1, 0).getDate(), now = new Date();
  const inM = ss.filter((s) => { const d = new Date(s.start); return d.getFullYear() === y && d.getMonth() === mo; }), by: Record<number, Session[]> = {}; for (const s of inM) (by[new Date(s.start).getDate()] ??= []).push(s);
  const go = (k: number) => { setDay(null); setM(new Date(y, mo + k, 1).getTime()); }, last = y > now.getFullYear() || (y === now.getFullYear() && mo >= now.getMonth()), list = day && by[day] ? by[day] : inM;
  return <><div className="cal"><header><Ico n="back" label="지난달" onClick={() => go(-1)} /><b>{y}.{mo + 1}</b><Ico n="next" label="다음 달" disabled={last} onClick={() => go(1)} /></header>
    <div className="grid7">{[..."월화수목금토일"].map((w) => <i key={w}>{w}</i>)}{Array.from({ length: lead }, (_, i) => <s key={"_" + i} />)}{Array.from({ length: len }, (_, i) => i + 1).map((n) => <button type="button" key={`${m}.${n}`} style={css({ "--i": n + lead })} disabled={!by[n]} aria-label={`${mo + 1}월 ${n}일${by[n] ? " " + by[n].map((s) => s.name).join(", ") : ""}`} className={`${by[n] ? "on" : ""} ${n === now.getDate() && mo === now.getMonth() && y === now.getFullYear() ? "today" : ""} ${day && day !== n ? "off" : ""}`} onClick={() => (by[n].length === 1 ? one(by[n][0]) : setDay(day === n ? null : n))}>{n}</button>)}</div></div>
    {list.map((s) => <Btn key={s.id} className="sess" onClick={() => one(s)}><time>{S.dateOf(s.start).slice(5)}</time><b>{s.name}</b><output>{big(S.volume(s))}<small>{unit}</small></output></Btn>)}</>;
}

// ── 기록: 그래프, 부위, 날짜. 한 번에 하나 ─────────────────
function Log({ back, one, first }: { back: () => void; one: (s: Session) => void; first?: "list" }) {
  const st = use((s) => s), ss = useMemo(() => [...st.sessions].sort((a, b) => b.start - a.start), [st.sessions]), [tab, setTab] = useState<"chart" | "body" | "list">(first ?? "chart"), [ex, setEx] = useState<string | null>(null), [paste, setPaste] = useState(false), e = ex ? find(ex) : undefined;
  const ids = useMemo(() => { const n: Record<string, number> = {}; for (const s of ss) for (const x of s.ex) n[x.ex] = (n[x.ex] ?? 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a]); }, [ss]);
  const [w, setW] = useState(() => (st.sessions.length && !st.sessions.some((s) => s.start >= S.weekStart()) ? 1 : 0)), ws = S.weekStart() - w * 7 * DAY, h = S.hardSets(st.sessions.filter((s) => s.start >= ws && s.start < ws + 7 * DAY)), on = S.coachingOn(st);
  const goal = (k: "t" | "m") => { if (!e) return null; const n = suggest(e, k, st.sessions, on); return n.kg === null ? null : <div key={k}><span>{KIND[k]}</span><b>{n.kg || e.load !== "body" ? <>{show(n.kg)}<small>{st.settings.unit}</small></> : "맨몸"} × {n.reps}<small>회</small></b></div>; };
  return <main className="page log"><header className="top"><Ico n="back" label="뒤로" s={26} onClick={back} /><span />{tab === "list" && <><Ico n="paste" label="글에서 불러오기" s={24} onClick={() => setPaste(true)} /><Ico n="copy" label="전체 기록 복사" s={24} disabled={!ss.length} onClick={() => copy(S.allText())} /></>}</header>
    {tab === "chart" ? <div className="body one"><div className="picks"><Btn label="전체" className={ex ? "" : "on"} onClick={() => setEx(null)}><span className="thumb" style={{ width: 64, height: 64 }}><Icon n="all" s={32} /></span></Btn>{ids.map((id) => <Btn key={id} label={exName(id)} className={id === ex ? "on" : ""} onClick={() => setEx(id)}><Thumb e={find(id)} size={64} /></Btn>)}</div>
      {e && <h1>{e.name}</h1>}<Trend key={ex ?? "all"} sessions={st.sessions} ex={ex ?? undefined} metrics={ex ? ["one", "max", "kg", "reps"] : ["kg", "sets", "min"]} />{e && <div className="goals">{goal("t")}{goal("m")}</div>}</div>
      : tab === "body" ? <div className="body one"><div className="week"><header><Ico n="back" label="지난주" onClick={() => setW(w + 1)} /><b>{S.dateOf(ws).slice(5, -2)} – {S.dateOf(ws + 6.5 * DAY).slice(5, -2)}</b><Ico n="next" label="다음 주" disabled={!w} onClick={() => setW(w - 1)} /></header>{Object.entries(PARTS).map(([p, n], i) => <div className={`part ${h[p] ? "" : "zero"}`} key={p}><span>{n}</span><i><u style={css({ transform: `scaleX(${Math.min(1, (h[p] ?? 0) / 20)})`, "--i": i })} /></i><output>{h[p] ?? 0}</output></div>)}</div></div>
        : <div className="body">{ss.length > 0 && <Month ss={ss} one={one} />}{!ss.length && <Btn className="void" label="기록 붙여넣기" onClick={async () => { if (!(await clip())) setPaste(true); }}><Icon n="paste" s={90} w={1} /></Btn>}</div>}
    <nav className="dock tabs">{([["chart", "chart", "그래프"], ["body", "all", "부위별 세트"], ["list", "cal", "날짜별 기록"]] as const).map(([k, n, l]) => <Ico key={k} n={n} label={l} s={28} on={tab === k} onClick={() => setTab(k)} />)}</nav>
    <Sheet open={paste} close={() => setPaste(false)} tall><Paste close={() => setPaste(false)} /></Sheet>
  </main>;
}
function Paste({ close }: { close: () => void }) {
  const file = useRef<HTMLInputElement>(null), [t, setT] = useState(""), [imp, setImp] = useState<S.Import | null>(null), keys = Object.keys(PARTS), read = (x: string) => { if (/1RIRDB\w{20}/.test(x.replace(/\s/g, ""))) { linkUp(x).then((j) => { if (j) close(); }); return; } if (x.length > 200 && /[A-Za-z0-9_-]{200}/.test(x)) { takeText(x).then((n) => { if (n >= 0) { toast(n ? `${n}일 불러옴` : "이미 있는 기록"); close(); } }).catch(() => toast(`글이 망가졌어요 (${x.length}자)`)); return; } setT(x); setImp(x.trim() ? S.readAny([{ name: "글", text: x }]) : null); };
  return <div className="paste"><textarea value={t} onChange={(e) => read(e.target.value)} placeholder={"2026.12.28 월 상체 A\n\n벤치 프레스\n  탑세트 80kg × 7회\n  본세트 60kg × 12회"} aria-label="복사해 둔 기록" spellCheck={false} />
    {imp && imp.made.length > 0 && <div className="chips">{imp.made.map((m) => <button key={m.id} aria-label={`${m.name} 부위 바꾸기`} onClick={() => setImp({ ...imp, made: imp.made.map((q) => { if (q.id !== m.id) return q; const p = keys[(keys.indexOf(q.main) + 1) % keys.length]; return { ...q, main: p, muscles: { [p]: 1 } }; }) })}>{m.name}<b>{PARTS[m.main]}</b></button>)}</div>}
    {t ? <Btn className="cta" label="불러오기" disabled={!imp?.sessions.length} onClick={() => { S.merge(imp!); toast(`${imp!.sessions.length}일 불러옴`); close(); }}>{imp?.sessions.length ? <><Icon n="check" s={26} w={3} />{imp.sessions.length}일</> : imp?.dup ? "이미 있는 기록" : "읽을 기록 없음"}</Btn>
      : <div className="pair"><input ref={file} type="file" multiple accept=".json,.txt,.md,.zip,application/json,application/zip,text/plain" hidden onChange={async (e) => { if ((await open1(e.target.files)) >= 0) close(); e.target.value = ""; }} /><Btn className="cta ghost" label="파일 고르기" onClick={() => file.current?.click()}><Icon n="file" s={26} /></Btn><Btn className="cta" label="붙여넣기" onClick={async () => { try { read(await clipText()); } catch { toast("길게 눌러 붙여넣기"); } }}><Icon n="paste" s={26} /></Btn></div>}</div>;
}

// ── 크게 보기. 바꾸기를 누르면 대체 운동 ─────────────────
export type Focus = { id: string; from: "routine" | "workout" | "library"; uid?: string; day?: string; x?: number; then?: (e: Exercise) => void };
function Viewer({ f, close }: { f: Focus; close: () => void }) {
  const st = use((s) => s), [id, setId] = useState(f.id), [alt, setAlt] = useState(false), [stat, setStat] = useState(false), base = find(f.id)!, e = find(id) ?? base, alts = useMemo(() => S.alternatives(base), [f.id, st.ban, st.custom]); // eslint-disable-line
  const item = f.day ? st.routine.flatMap((d) => d.items).find((i) => i.uid === f.uid) : undefined, cur = id === f.id, banned = st.ban.includes(e.id);
  const count = (k: Kind, d: number) => S.editRoutine(f.day!, (l) => l.map((i) => (i.uid === f.uid ? { ...i, [k]: Math.max(0, Math.min(8, i[k] + d)) } : i)));
  return <main className="page viewer"><header className="top"><Ico n="x" label="닫기" s={26} onClick={close} /><span /><Ico n="chart" label="기록 그래프" s={25} onClick={() => setStat(true)} /><Ico n="ban" label={banned ? "다시 추천받기" : "못 쓰는 운동"} on={banned} s={24} onClick={() => set((s) => ({ ban: banned ? s.ban.filter((b) => b !== e.id) : [...s.ban, e.id] }))} /><Ico n="film" label="유튜브 영상" s={26} onClick={() => open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.name.replace("서포티드 ", "")} 자세 급진적 과부하`)}`, "_blank", "noopener")} /></header>
    <div className="scene"><Move key={e.id} e={e} play /><h1><Rise t={e.name} /></h1></div>
    {alt ? <div className="picks alts">{[{ e: base }, ...alts].map(({ e: q }) => <Btn key={q.id} label={q.name} className={q.id === id ? "on" : ""} onClick={() => setId(q.id)}><Thumb e={q} size={88} /></Btn>)}</div>
      : item && <div className="counts">{KINDS.map((k) => <div key={k}><span>{KIND[k]}</span><div><Btn label={`${KIND[k]} 줄이기`} onClick={() => count(k, -1)}><Icon n="minus" s={18} w={2.6} /></Btn><output><Roll v={String(item[k])} /></output><Btn label={`${KIND[k]} 늘리기`} onClick={() => count(k, 1)}><Icon n="plus" s={18} w={2.6} /></Btn></div></div>)}</div>}
    <nav className="dock">{f.from === "library" ? <>{e.custom ? <Ico n="trash" label="운동 지우기" s={26} onClick={() => { set((s) => ({ custom: s.custom.filter((c) => c.id !== e.id), routine: s.routine.map((d) => ({ ...d, items: d.items.filter((i) => i.ex !== e.id) })) })); close(); }} /> : null}<Btn className="go" label="추가" onClick={() => f.then?.(e)}><Icon n="plus" s={36} w={2.4} /></Btn></>
      : <><Ico n="trash" label="빼기" s={26} onClick={() => { close(); if (f.from === "workout") S.removeEx(f.x!); else S.editRoutine(f.day!, (l) => l.filter((i) => i.uid !== f.uid)); }} />
        <Btn className="go" label={cur ? "확인" : `${e.name}로 교체`} onClick={() => { if (!cur) { if (f.from === "workout") S.swap(f.x!, e, true); else S.editRoutine(f.day!, (l) => l.map((i) => (i.uid === f.uid ? { ...i, ex: e.id } : i))); } close(); }}><Icon n="check" s={36} w={2.8} /></Btn>
        <Ico n="swap" label="대체 운동" s={26} on={alt} onClick={() => { setAlt(!alt); setId(f.id); }} /></>}</nav>
  <Sheet open={stat} close={() => setStat(false)} tall><div className="scroll"><Stat ex={e.id} sessions={st.active ? [...st.sessions, { ...st.active, end: st.active.start }] : st.sessions} close={() => setStat(false)} /></div></Sheet></main>;
}

// ── 운동 추가 ──────────────────────────
function Library({ open, close, pick }: { open: boolean; close: () => void; pick: (e: Exercise) => void }) {
  const st = use((s) => s), [q, setQ] = useState(""), [p, setP] = useState<string | null>(null), [make, setMake] = useState(false), n = q.replace(/\s/g, "");
  const list = [...st.custom, ...LIBRARY].filter((e) => (!p || e.main === p) && (!n || e.name.replace(/\s/g, "").includes(n)));
  useEffect(() => { if (!open) setMake(false); }, [open]);
  return <Sheet open={open} close={close} tall>{make ? <Make name={q} done={(e) => { set((s) => ({ custom: [...s.custom, e] })); setQ(""); pick(e); }} /> : <>
    <label className="search"><Icon n="search" s={20} /><input value={q} onChange={(e) => setQ(e.target.value)} aria-label="운동 찾기" enterKeyHint="search" /></label>
    <div className="chips slide">{Object.entries(PARTS).map(([k, v]) => <button key={k} aria-pressed={p === k} className={p === k ? "on" : ""} onClick={() => setP(p === k ? null : k)}>{v}</button>)}</div>
    <div className="scroll grid"><Btn className="new" label="새 운동 만들기" onClick={() => setMake(true)}><span><Icon n="plus" s={34} /></span><b>{q}</b></Btn>{list.map((e) => <Btn key={e.id} label={e.name} className={st.ban.includes(e.id) ? "banned" : ""} onClick={() => pick(e)}><Thumb e={e} size={112} /><b>{e.name}</b></Btn>)}</div></>}</Sheet>;
}
function Make({ name, done }: { name: string; done: (e: Exercise) => void }) {
  const [n, setN] = useState(name), [p, setP] = useState("chest"), [k, setK] = useState<Exercise["kind"]>("iso"), [l, setL] = useState<Load>("machine"), [x2, setX2] = useState(false), [step, setStep] = useState(5), [m, setM] = useState<string | undefined>();
  return <div className="make"><input className="name" value={n} onChange={(e) => setN(e.target.value)} placeholder="운동 이름" aria-label="운동 이름" maxLength={24} />
    <div className="chips slide">{Object.entries(PARTS).map(([a, v]) => <button key={a} aria-pressed={a === p} className={a === p ? "on" : ""} onClick={() => { setP(a); setM(undefined); }}>{v}</button>)}</div>
    <div className="picks alts">{LIBRARY.filter((e) => e.main === p).map((e) => <Btn key={e.id} label={`${e.name} 동작 쓰기`} className={m === e.motion ? "on" : ""} onClick={() => setM(m === e.motion ? undefined : e.motion)}><Thumb e={e} size={72} /></Btn>)}</div>
    <div className="chips">{(Object.entries(LOADS) as [Load, string][]).map(([a, v]) => <button key={a} aria-pressed={a === l} className={a === l ? "on" : ""} onClick={() => { setL(a); setX2(a === "dumbbell"); }}>{v}</button>)}</div>
    <div className="chips">{([["compound", "복합"], ["iso", "고립"]] as const).map(([a, v]) => <button key={a} className={k === a ? "on" : ""} aria-pressed={k === a} onClick={() => setK(a)}>{v}</button>)}<button className={x2 ? "on" : ""} aria-pressed={x2} aria-label="양손 또는 양쪽, 무게 두 배로 계산" onClick={() => setX2(!x2)}>×2</button><span className="step"><Btn label="증량 단위 줄이기" onClick={() => setStep(Math.max(1, step - 1))}><Icon n="minus" s={16} /></Btn><output>+{step}</output><Btn label="증량 단위 늘리기" onClick={() => setStep(step + 1)}><Icon n="plus" s={16} /></Btn></span></div>
    <Btn className="cta" label="만들기" disabled={!n.trim()} onClick={() => done(S.custom(n.trim(), p, k, l, x2 ? 2 : 1, step, m))}><Icon n="check" s={30} w={3} /></Btn></div>;
}

// ── 설정 ────────────────────────────
const Opt = ({ n, children }: { n: string; children: ReactNode }) => <div className="opt"><Icon n={n} />{children}</div>;
function Settings({ open, close }: { open: boolean; close: () => void }) {
  const st = use((s) => s), g = st.settings, up = (p: Partial<S.Settings>) => set((s) => ({ settings: { ...s.settings, ...p } })), file = useRef<HTMLInputElement>(null), D = "일월화수목금토";
  return <Sheet open={open} close={close} tall><div className="scroll opts">
    <Opt n="half"><div className="seg wide">{([["black", "다크"], ["white", "라이트"]] as const).map(([k, t]) => <button key={k} aria-pressed={g.theme === k} className={g.theme === k ? "on" : ""} onClick={() => up({ theme: k })}>{t}</button>)}</div><div className="seg">{(["kg", "lb"] as const).map((u) => <button key={u} aria-pressed={g.unit === u} className={g.unit === u ? "on" : ""} onClick={() => up({ unit: u })}>{u}</button>)}</div></Opt>
    <Opt n="tint"><div className="looks">{([[false, "흑백"], [true, "컬러"]] as const).map(([c, t]) => <button key={t} aria-label={`자극 부위 ${t}`} aria-pressed={!!g.tint === c} className={!!g.tint === c ? "on" : ""} onClick={() => up({ tint: c })}><img src={`${BASE}still/${lookOf({ theme: g.theme, tint: c })}/cable_fly.webp`} alt="" /><b>{t}</b></button>)}</div></Opt>
    <Opt n="clock"><div className="counts">{KINDS.map((k) => <div key={k}><span>{KIND[k]}</span><div><Btn label={`${KIND[k]} 휴식 줄이기`} onClick={() => up({ rest: { ...g.rest, [k]: Math.max(15, g.rest[k] - 15) } })}><Icon n="minus" s={16} w={2.6} /></Btn><output>{mmss(g.rest[k])}</output><Btn label={`${KIND[k]} 휴식 늘리기`} onClick={() => up({ rest: { ...g.rest, [k]: g.rest[k] + 15 } })}><Icon n="plus" s={16} w={2.6} /></Btn></div></div>)}</div></Opt>
    <Opt n="bell"><div className="remind"><div className="dows">{st.routine.map((d) => <Btn key={d.id} label={`${d.name} 요일 바꾸기`} onClick={() => S.editDay(d.id, { dow: d.dow >= 6 ? -1 : d.dow + 1 })}><b>{D[d.dow] ?? "–"}</b><span>{d.name}</span></Btn>)}</div><div className="pair"><input type="time" aria-label="알림 시각" value={`${two(g.remind.hour)}:${two(g.remind.min)}`} onChange={(e) => { const [h, m] = e.target.value.split(":").map(Number); if (!isNaN(h)) up({ remind: { hour: h, min: m } }); }} /><Btn className="cta" onClick={() => give(new Blob([calendar()], { type: "text/calendar" }), "1RIR.ics")}>캘린더에 추가</Btn></div></div></Opt>
    <Opt n="name"><div className="who"><input className="nick" value={g.nick} maxLength={16} placeholder="닉네임" aria-label="공유 이미지에 넣을 이름" onChange={(e) => up({ nick: e.target.value })} /><label><input inputMode="decimal" placeholder="몸무게" aria-label="몸무게. 풀업과 딥스 계산에 씁니다" defaultValue={g.body ? show(g.body) : ""} key={g.unit} onBlur={(e) => { const v = S.toKg(parseFloat(e.target.value.replace(",", "."))); if (!e.target.value.trim()) return up({ body: undefined }); if (!(v >= 25 && v <= 300)) { e.target.value = g.body ? show(g.body) : ""; return toast("몸무게를 다시 적어 주세요"); } up({ body: Math.round(v * 10) / 10, body0: g.body0 ?? Math.round(v * 10) / 10 }); toast("풀업, 친업, 딥스, 푸시업에 반영돼요"); }} /><span>{g.unit}</span></label></div></Opt>
    {st.ban.length > 0 && <Opt n="ban"><div className="chips">{st.ban.map((b) => <button key={b} aria-label={`${exName(b)} 다시 쓰기`} onClick={() => set((s) => ({ ban: s.ban.filter((q) => q !== b) }))}>{exName(b)}<Icon n="x" s={14} /></button>)}</div></Opt>}
    <Opt n="save"><div className="chips"><Db /><Out done={close} />{canFolder && <Folder />}<button onClick={saveFile}>파일로 저장</button><button onClick={() => file.current?.click()}>불러오기</button><input ref={file} type="file" multiple accept=".json,.txt,.md,.zip,application/json,application/zip,text/plain" hidden onChange={async (e) => { await open1(e.target.files); e.target.value = ""; }} /></div></Opt>
    <Opt n="book"><a className="guide" href={`${BASE}guide.html`}>설명서<Icon n="next" s={18} /></a></Opt></div></Sheet>;
}

/** 전체를 파일 하나로. 아이폰은 공유 창에서 "파일에 저장" */
const saveFile = () => give(new Blob([JSON.stringify(S.get())], { type: "application/json" }), `1RIR_${/iPhone|iPad/.test(navigator.userAgent) ? "아이폰" : "백업"}.json`);
/** 클립보드에 연결 글이나 기록이 있으면 바로 넣는다 */
const linkUp = async (t: string) => { const j = await join(t); if (j !== null) toast(!j ? "열쇠가 달라요" : reached() ? `${S.get().sessions.length}일 불러옴` : "서버에 닿지 않아요. 연결되면 불러올게요"); return j; };
/** 아이폰에서 링크만 복사하면 글이 아니라 주소로 담기므로 둘 다 읽는다 */
const clipText = async () => { try { for (const i of await navigator.clipboard.read()) for (const k of ["text/plain", "text/uri-list", "text/html"]) if (i.types.includes(k)) { const s = await (await i.getType(k)).text(); if (s.trim()) return s; } } catch (e) { if ((e as Error).name === "NotAllowedError") throw e; } return navigator.clipboard.readText(); };
const clip = async () => { try { const t = await clipText(); if ((await linkUp(t)) !== null) return true; const n = await takeText(t); if (n < 0) return false; toast(n ? `${n}일 불러옴` : "이미 있는 기록"); return true; } catch { return false; } };
const open1 = async (fs: FileList | null) => { if (!fs?.length) return -1; try { const n = await take([...fs]); toast(n ? `${n}일 불러옴` : "이미 있는 기록"); return n; } catch { toast("읽을 수 없는 파일"); return -1; } };
function Folder() { const d = useDisk(); return <button className={d.at === "on" || d.at === "busy" ? "on" : ""} onClick={async () => { const ok = d.at === "ask" ? await resume() : await connect(); if (ok) toast("폴더에 자동 저장"); }}><Icon n="folder" s={18} />{d.name ?? "맥 폴더"}</button>; }
/** 내 DB. 연결돼 있으면 다른 기기에서 쓸 연결 글을 복사한다 */
function Db() { const c = useCloud(), out = c === "off" || c === "key"; return <button className={out ? "" : "on"} aria-label={out ? "DB 연결" : "다른 기기 연결"} onClick={() => ask()}><Icon n="cloud" s={18} />{out ? "로그인" : MATE ? "다른 기기" : "DB"}</button>; }
interface Turnstile { render(el: HTMLElement, o: Record<string, unknown> & { callback: (t: string) => void }): string; reset(id: string): void; remove(id: string): void }
declare global { interface Window { turnstile?: Turnstile } }
const turnstile = () => new Promise<Turnstile>((ok, no) => { if (window.turnstile) return ok(window.turnstile); const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.onload = () => (window.turnstile ? ok(window.turnstile) : no()); s.onerror = () => { s.remove(); no(); }; document.head.append(s); });
/** 로그아웃. 두 번 눌러야 하고, 못 올린 기록이 있으면 나가지 않는다 */
function Out({ done }: { done: () => void }) {
  const c = useCloud(), [sure, setSure] = useState(false), [busy, setBusy] = useState(false); useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);
  if (MATE || !linkText() || c === "off" || c === "key") return null;
  return <button className={sure ? "on" : ""} disabled={busy} onClick={async () => { if (!sure) return setSure(true); setBusy(true); const ok = await logout(clear); setBusy(false); setSure(false); if (!ok) return toast("아직 못 올린 기록이 있어요. 인터넷을 확인하세요"); done(); toast("로그아웃됨"); ask(); }}>{busy ? "나가는 중" : sure ? "한 번 더 누르면 로그아웃" : "로그아웃"}</button>;
}
/** 기기 연결. 연결된 쪽은 QR 을 보여 주고, 안 된 쪽은 카메라로 읽거나 글을 붙인다 */
function Link({ open, close }: { open: boolean; close: () => void }) {
  const c = useCloud(), on = c !== "off" && c !== "key" && !!linkText(), [cam, setCam] = useState(false), [qr, setQr] = useState(""), [busy, setBusy] = useState(false), human = useRef<string | null>(null), [pass, setPass] = useState<"wait" | "ask" | "ok" | "fail">("wait"), [note, setNote] = useState(""), [turn, setTurn] = useState(0), spot = useRef<HTMLDivElement>(null), wid = useRef<string>(undefined), theme = use((s) => s.settings.theme), vid = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (!open) setCam(false); }, [open]);
  useEffect(() => { if (open && on) import("qrcode-generator").then(({ default: make }) => { const q = make(0, "M"); q.addData(linkText()!); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; setQr(`${n}|${d}`); }); }, [open, on]);
  const got = async (x: string) => { if (await linkUp(x)) close(); };
  // 사람 확인(Cloudflare Turnstile). 로그인 창이 열릴 때만 불러온다
  // 스스로 되풀이하지 않게 하고(retry: never), 안 되면 까닭과 다른 길을 보여 준다. 그동안 3D 는 멈춰 인증 계산을 방해하지 않는다
  useEffect(() => { if (!open || on || cam) return; let live = true, id = ""; human.current = null; setPass("wait"); hold(true, "login");
    const fail = (c?: string) => { if (!live) return; human.current = null; setPass("fail"); setNote(`사람 확인이 안 됐어요${c ? ` (${c})` : ""}`); };
    (async () => { let key: string | null; try { key = await site(); } catch { return fail("서버에 닿지 않음"); } if (!live) return; if (!key) { setPass("ok"); return; }
      try { const T = await turnstile(); if (!live || !spot.current) return; setPass("ask"); const box = document.createElement("div"); spot.current.replaceChildren(box);
        id = wid.current = T.render(box, { sitekey: key, theme: theme === "white" ? "light" : "dark", language: "ko", size: "flexible", retry: "never", "refresh-expired": "manual", "refresh-timeout": "manual", callback: (t) => { if (!live) return; human.current = t; setPass("ok"); setNote((q) => (q.startsWith("사람") ? "" : q)); }, "expired-callback": () => fail("시간 지남"), "timeout-callback": () => fail("시간 지남"), "unsupported-callback": () => fail("이 브라우저는 안 됨"), "error-callback": (c: string) => { fail(c); return true; } });
      } catch { fail("불러오지 못함"); } })();
    return () => { live = false; hold(false, "login"); wid.current = undefined; if (id) try { window.turnstile?.remove(id); } catch { /* 이미 없음 */ } }; }, [open, on, cam, theme, turn]);
  useEffect(() => { if (!open) setNote(""); }, [open]);
  const enter = async (f: HTMLFormElement) => { const d = new FormData(f); setBusy(true); setNote(""); const r: Entry = await login(String(d.get("username")), String(d.get("password")), human.current).catch(() => "net" as const); setBusy(false);
    if (r !== "ok") { setNote({ pass: "아이디나 비밀번호가 달라요", human: "사람 확인을 다시 해 주세요", net: "서버에 닿지 않아요. 다시 눌러 주세요" }[r]); if (wid.current) setTurn((n) => n + 1); return; }
    toast(`${S.get().sessions.length}일 불러옴`); (document.activeElement as HTMLElement | null)?.blur(); close(); };
  useEffect(() => { if (!cam) return; let live = true, s: MediaStream | undefined, timer = 0;
    (async () => { try { const [{ default: scan }, m] = await Promise.all([import("jsqr"), navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } } })]); s = m; if (!live) return m.getTracks().forEach((q) => q.stop()); const v = vid.current!, k = document.createElement("canvas"), g = k.getContext("2d", { willReadFrequently: true })!; v.srcObject = m; await v.play();
      const look = () => { if (!live) return; const w = v.videoWidth, h = v.videoHeight, z = Math.min(w, h); if (z) { k.width = k.height = 640; g.drawImage(v, (w - z) / 2, (h - z) / 2, z, z, 0, 0, 640, 640); const r = scan(g.getImageData(0, 0, 640, 640).data, 640, 640, { inversionAttempts: "attemptBoth" }); if (r && isLink(r.data)) { live = false; setCam(false); got(r.data); return; } } timer = window.setTimeout(look, 140); }; look();
    } catch { if (live) { setCam(false); toast("카메라를 허용해 주세요"); } } })();
    return () => { live = false; clearTimeout(timer); s?.getTracks().forEach((q) => q.stop()); }; }, [cam]); // eslint-disable-line
  const [n, d] = qr.split("|");
  return <Sheet open={open} close={close}><div className="link">{on && !cam ? <><div className="qr" role="img" aria-label="폰 카메라로 비추면 연결되는 QR">{d && <svg viewBox={`-3 -3 ${+n + 6} ${+n + 6}`} shapeRendering="crispEdges"><path d={d} /></svg>}</div><p>{MATE ? "다른 기기의 이 화면에서 찍으면 같은 기록을 씁니다" : "다른 기기의 로그인 화면에서 QR 을 누르고 찍으세요"}</p>{MATE && <Btn className="cta" onClick={() => setCam(true)}><Icon n="qr" s={22} />다른 기기 QR 찍기</Btn>}<Btn className="cta ghost" onClick={() => copy(linkText()!)}><Icon n="copy" s={22} />링크 복사</Btn></>
    : cam ? <div className="cam"><video ref={vid} playsInline muted /><i /></div> : <form onSubmit={(e) => { e.preventDefault(); enter(e.currentTarget); }}><h2>로그인</h2><input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="아이디" aria-label="아이디" required /><input name="password" type="password" autoComplete="current-password" autoCapitalize="none" placeholder="비밀번호" aria-label="비밀번호" required /><div ref={spot} className="human" />{note && <p className="note" role="alert">{note}</p>}{pass === "fail" ? <button type="button" className="cta" onClick={() => { setNote(""); setTurn((n) => n + 1); }}><Icon n="reset" s={20} />사람 확인 다시</button> : <button className="cta" disabled={busy || pass !== "ok"}>{busy ? "불러오는 중" : pass === "ok" ? "로그인" : "사람 확인 중"}</button>}<div className="alt"><button type="button" onClick={() => setCam(true)}><Icon n="qr" s={18} />QR</button><button type="button" onClick={close}>로그인 없이 쓰기</button></div></form>}</div></Sheet>;
}
/** 폴더 저장 상태. 눌러야 이어질 때만 깜빡인다 */
function Saved() { const c = useCloud(); if (c === "off" || c === "key") return <><button type="button" className="enter" onClick={() => ask()}>로그인</button><SavedDisk /></>; return <><SavedDb /><SavedDisk /></>; }
/** 로그인 창을 여는 손잡이 */
let ask = () => {};
function SavedDb() { const c = useCloud(); if (c === "off") return null; return <Ico n="cloud" className={`saved ${c === "on" ? "" : c === "busy" ? "busy" : "ask"}`} label={{ on: "DB에 저장됨", busy: "DB에 저장하는 중", wait: "DB에 아직 못 올림, 다시 시도", key: "DB 열쇠가 다름" }[c]} s={22} onClick={async () => { if (c === "key") return ask(); await again(); toast( navigator.onLine ? "저장됨" : "연결되면 올릴게요"); }} />; }
function SavedDisk() { const d = useDisk(); if (d.at === "none") return null; return <Ico n={d.at === "ask" || d.at === "err" ? "folder" : "check"} className={`saved ${d.at}`} label={d.at === "ask" ? `${d.name} 폴더에 다시 연결` : d.at === "err" ? "폴더에 저장하지 못함, 다시 시도" : `${d.name} 폴더에 저장됨`} s={d.at === "ask" || d.at === "err" ? 24 : 18} onClick={() => { if (d.at === "ask" || d.at === "err") resume(); else toast(`${d.name}에 저장됨`); }} />; }

// ── 뼈대 ────────────────────────────
export default function App() {
  const theme = use((s) => s.settings.theme), look = use((s) => lookOf(s.settings)), active = use((s) => !!s.active);
  const [page, setPage] = useState<"home" | "work" | "log" | "edit">("home"), [at, setAt] = useState(() => S.get().active?.day || S.today(S.get()).id), [ready, setReady] = useState<Day | null>(null), [focus, setFocus] = useState<Focus | null>(null), [lib, setLib] = useState<((e: Exercise) => void) | null>(null), [conf, setConf] = useState(false), [fin, setFin] = useState<{ s: Session; fresh: boolean; open?: boolean } | null>(null), [wipe, setWipe] = useState<{ t: string; k: number } | null>(null);
  useEffect(() => { document.documentElement.dataset.theme = theme; document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "white" ? "#ffffff" : "#000000"); }, [theme]);
  useEffect(() => { navigator.storage?.persist?.().catch(() => {}); }, []);
  // 헬스장에서 인터넷이 끊겨도 보이게 내 루틴의 그림을 미리 받아 둔다
  useEffect(() => { if (!import.meta.env.PROD) return; const t = setTimeout(() => { for (const m of new Set(S.get().routine.flatMap((d) => d.items.map((i) => find(i.ex)?.motion)))) if (m) for (const d of ["still", "thumb"]) fetch(`${BASE}${d}/${look}/${m}.webp`).catch(() => {}); }, 4000); return () => clearTimeout(t); }, [look]);
  const [tab, setTab] = useState<"list" | undefined>(), [link, setLink] = useState(() => !MATE && !linkText() && !S.get().active && !location.hash);
  const cloud = useCloud(); ask = () => setLink(true); useEffect(() => { if (cloud === "key") { toast("다시 로그인해 주세요"); setConf(false); setLink(true); } }, [cloud]);
  // 기록이 붙은 주소로 열면 바로 넣고 달력을 보여 준다
  useEffect(() => { const go = async () => { if (location.hash.startsWith("#k=")) { const h = location.hash; history.replaceState(null, "", location.pathname); if (same(h)) return; if (await linkUp(h)) { setTab("list"); setPage("log"); } return; } if (!location.hash.startsWith("#r=")) return; const h = location.hash; history.replaceState(null, "", location.pathname); try { const n = await takeText(h); toast(n > 0 ? `${n}일 불러옴` : "이미 있는 기록"); setTab("list"); setPage("log"); } catch { toast("링크가 잘렸어요"); } }; go(); addEventListener("hashchange", go); return () => removeEventListener("hashchange", go); }, []);
  /** 화면을 덮고 지나가는 전환. 가려진 사이에 화면을 바꾼다 */
  const cut = (t: string, f: () => void) => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return f(); const k = Date.now(); setWipe({ t, k }); setTimeout(f, 560); setTimeout(() => setWipe((w) => (w?.k === k ? null : w)), 1350); };
  const adding = (f: (e: Exercise) => void) => setLib(() => f);
  const pick = (e: Exercise) => { const f = lib!; setLib(null); setFocus({ id: e.id, from: "library", then: (q) => { f(q); setFocus(null); } }); };
  const home = () => { setAt(S.today(S.get()).id); setPage("home"); };
  const start = (d: Day) => { if (active) return setPage("work"); if (d.id !== FREE.id) return setReady(d); S.begin(FREE, 3, []); setPage("work"); adding((e) => S.insert(e)); };
  return <div className="app">
    {page === "work" && active ? <Workout leave={() => { setAt(S.get().active?.day || at); setPage("home"); }} view={setFocus} add={() => adding((e) => S.insert(e))} done={(s) => { if (s) cut(`${big(S.volume(s))}`, () => { setFin({ s, fresh: true }); home(); }); else home(); }} />
      : page === "log" ? <Log first={tab} back={() => { setTab(undefined); home(); }} one={(s) => setFin({ s, fresh: false })} />
        : page === "edit" ? <Edit id={at} back={() => { if (!S.get().routine.find((d) => d.id === at)?.items.length) { S.dropEmpty(at); setAt(S.today(S.get()).id); } setPage("home"); }} view={setFocus} add={() => adding((e) => S.editRoutine(at, (l) => [...l, newItem(e)]))} />
          : <Home at={at} setAt={setAt} edit={(id) => { setAt(id); setPage("edit"); }} start={start} log={() => setPage("log")} gear={() => setConf(true)} />}
    {fin?.fresh ? <Done s={fin.s} close={() => setFin(null)} edit={() => setFin({ ...fin, fresh: false, open: true })} /> : fin && <Record key={fin.s.id} id={fin.s.id} open={fin.open} close={() => setFin(null)} pick={adding} />}
    {focus && <Viewer key={focus.id + (focus.uid ?? "")} f={focus} close={() => setFocus(null)} />}
    <Ready day={ready} close={() => setReady(null)} go={(c, sore) => { const d = ready!; setReady(null); cut(d.name, () => { S.begin(d, c, sore); setPage("work"); }); }} />
    <Library open={!!lib} close={() => setLib(null)} pick={pick} /><Settings open={conf} close={() => setConf(false)} />
    {wipe && <div className="wipe" key={wipe.k} aria-hidden><s /><s /><s /><b>{[...wipe.t].map((c, i) => <span key={i} style={css({ "--i": i })}>{c === " " ? "\u00a0" : c}</span>)}</b></div>}
    <Link open={link} close={() => setLink(false)} />
    <Toast /><Splash />
  </div>;
}
