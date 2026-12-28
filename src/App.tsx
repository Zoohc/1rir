import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LIBRARY, LOADS, PARTS, newItem, type Day, type Exercise, type Load } from "./data";
import { learning, next, past, review, DAY, type Call, type Feel, type Kind, type Note, type Session } from "./coach";
import * as S from "./store";
import { find, show, use, set } from "./store";
import { BASE, Btn, Icon, Pad, Round, Sheet, Thumb, Toast, beep, copy, css, exName, glowEx, glowOf, mount, panesOf, partName, stage, toast, unlock } from "./ui";
import { Trend } from "./chart";
import { blob, calendar, card, give } from "./share";

type Tab = "home" | "log" | "routine";
type Look = { id: string | null; lit: Record<string, number>; top: number; bottom: number; spin?: number; view?: { yaw?: number; pitch?: number; y?: number; h?: number } };
const KNAME: Record<Kind, string> = { w: "웜업", t: "탑", m: "본" };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const useNow = (ms = 1000) => { const [n, f] = useState(Date.now()); useEffect(() => { const i = setInterval(() => f(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; };

/** 뒤에 떠 있는 몸을 이 화면에 맞춘다. top·bottom 은 화면 위아래에서 비울 px */
function useLook(l: Look, deps: unknown[]) {
  useEffect(() => {
    const go = () => { const w = stage.canvas.clientWidth, h = stage.canvas.clientHeight; stage.show(l.id, l.lit, { x: 0, y: l.top, w, h: Math.max(120, h - l.top - l.bottom) }, { spin: l.spin, view: l.view }); };
    go(); addEventListener("resize", go); return () => removeEventListener("resize", go);
  }, deps); // eslint-disable-line
}
const Orbit = ({ style }: { style: React.CSSProperties }) => {
  const p = useRef<{ x: number; y: number } | null>(null);
  return <div className="orbit" style={style} aria-hidden onPointerDown={(e) => { p.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (!p.current) return; stage.drag(e.clientX - p.current.x, e.clientY - p.current.y); p.current = { x: e.clientX, y: e.clientY }; }} onPointerUp={() => (p.current = null)} onPointerCancel={() => (p.current = null)} />;
};
const Badge = ({ c, bw }: { c?: Call; bw?: boolean }) => {
  if (!c || c.dir === "learn") return null; const d = c.to - c.from;
  return <span className={`badge ${c.dir}`} data-dir={c.dir}><Icon n={c.dir === "up" ? "up" : c.dir === "hold" ? "even" : "down"} s={14} w={2.6} />{d ? `${d > 0 ? "+" : "−"}${show(Math.abs(d))}` : bw || c.dir === "hold" ? "+1회" : ""}</span>;
};
const litOf = (ids: string[]) => glowOf(ids.reduce<Record<string, number>>((o, id) => { const e = find(id); if (e) for (const [p, k] of Object.entries(e.muscles)) if (k >= 0.6) o[p] = Math.max(o[p] ?? 0, k); return o; }, {}));

// ── 오늘 ────────────────────────────
function Home({ open, start }: { open: (id: string, uid: string, day: string) => void; start: (d: Day) => void }) {
  const st = use((s) => s), auto = S.today(st), [pick, setPick] = useState<string | null>(null), day = st.routine.find((d) => d.id === pick) ?? auto;
  const ids = day.items.map((i) => i.ex), l = learning(st.sessions), on = l >= 1, [coach, setCoach] = useState(false);
  useLook({ id: null, lit: litOf(ids), top: 178, bottom: 352, spin: 16, view: { yaw: 0, pitch: 4, y: 0.88, h: 1.86 } }, [day.id, ids.join()]);
  const ups = useMemo(() => (on ? day.items.map((i) => { const e = find(i.ex); if (!e) return null; const h = past(st.sessions, e.id); const a = next(e, "t", h, true).call, b = next(e, "m", h, true).call; return { e, c: b?.dir === "up" && a?.dir !== "up" ? b : a ?? b }; }).filter((x) => x?.c) as { e: Exercise; c: Call }[] : []), [st.sessions, day, on]);
  return (
    <main className="screen">
      <header className="title"><h1>{day.name}</h1></header>
      <div className="days" data-glass="3">{st.routine.map((d) => <button key={d.id} className={d.id === day.id ? "on" : ""} aria-pressed={d.id === day.id} onClick={() => setPick(d.id)}>{S.doneThisWeek(st, d.id) ? <Icon n="check" s={15} w={2.8} /> : null}{d.name}</button>)}</div>
      <Orbit style={{ top: 178, bottom: 352 }} />
      <Btn className="coachpill" data-glass="2.5" label={on ? "코치 제안 보기" : "코치 준비 상태"} onClick={() => setCoach(true)}>
        <Icon n="spark" s={18} />{on ? (st.deload ? "디로드" : ups.filter((u) => u.c.dir === "up").length ? <><Icon n="up" s={15} w={2.8} />{ups.filter((u) => u.c.dir === "up").length}</> : <Icon n="even" s={16} />) : <span className="dots">{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < Math.floor(l * 7 + 1e-6) + (st.sessions.length ? 1 : 0) ? "on" : ""} />)}</span>}
      </Btn>
      <div className="tray" data-glass="4"><div className="strip">{day.items.map((i) => { const e = find(i.ex); return <Btn key={i.uid} label={e?.name} onClick={() => open(i.ex, i.uid, day.id)}><Thumb e={e} size={76} /><span>{e?.name}</span></Btn>; })}</div></div>
      <Btn className="cta go" onClick={() => start(day)} disabled={!day.items.length}>{st.active ? "이어서" : "시작"}</Btn>
      <Sheet open={coach} close={() => setCoach(false)}>
        {on ? <div className="scroll calls">{ups.length ? ups.map(({ e, c }) => <div key={e.id} className="call"><Thumb e={e} size={52} /><div><b>{e.name}</b><span>{c.why}</span></div><output>{c.to || e.load !== "body" ? show(c.to) : "맨몸"}<small>{c.to || e.load !== "body" ? st.settings.unit : ""}</small></output><Badge c={c} /></div>) : <p className="empty">이 날을 한 번 하면 제안이 떠요</p>}
          <div className="row gap"><Btn className={`cta ${st.deload ? "" : "ghost"}`} onClick={() => { set((s) => ({ deload: !s.deload })); setCoach(false); }}>{st.deload ? "디로드 끝내기" : "이번 주 디로드"}{S.suggestDeload(st) ? <em>추천</em> : null}</Btn></div></div>
          : <div className="learn"><div className="ring" style={css({ "--p": l })}><output className="big">{Math.min(7, Math.floor(l * 7 + 1e-6) + (st.sessions.length ? 1 : 0))}<small>/7일</small></output></div><p>7일 동안 배우고, 그다음부터 무게를 올려 드려요</p></div>}
      </Sheet>
    </main>
  );
}

// ── 컨디션 ───────────────────────────
function Ready({ day, close, go }: { day: Day | null; close: () => void; go: (c: number, s: string[]) => void }) {
  const [c, setC] = useState(3), [sore, setSore] = useState<string[]>([]), d = useRef(day); if (day) d.current = day;
  const ps = [...new Set((d.current?.items ?? []).map((i) => find(i.ex)?.main).filter(Boolean))] as string[];
  return (
    <Sheet open={!!day} close={close}>
      <div className="cond" role="radiogroup" aria-label="컨디션">{[1, 2, 3, 4].map((n) => <button key={n} role="radio" aria-checked={n === c} className={n <= c ? "on" : ""} onClick={() => setC(n)} style={{ height: 56 + n * 26 }}><span>{["지침", "무거움", "보통", "최고"][n - 1]}</span></button>)}</div>
      <h2>근육통</h2>
      <div className="chips">{ps.map((p) => <button key={p} aria-pressed={sore.includes(p)} className={sore.includes(p) ? "on" : ""} onClick={() => setSore((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]))}>{partName(p)}</button>)}</div>
      <Btn className="cta" onClick={() => { unlock(); go(c, sore); }}>운동 시작</Btn>
    </Sheet>
  );
}

// ── 운동 중 ──────────────────────────
function Workout({ leave, done, detail, add }: { leave: () => void; done: (s: Session | null) => void; detail: (x: number) => void; add: () => void }) {
  const a = use((s) => s.active)!, st = use((s) => s.settings), now = useNow();
  const firstOpen = () => Math.max(0, a.ex.findIndex((x) => x.sets.some((q) => !q.done) || !x.feel));
  const [i, setI] = useState(firstOpen), [pad, setPad] = useState<{ s: number; f: "kg" | "reps"; go?: boolean } | null>(null), [rest, setRest] = useState<{ end: number; len: number } | null>(null), [slow, setSlow] = useState(false), [tips, setTips] = useState(false), [end, setEnd] = useState(false), [flash, setFlash] = useState<Call | null>(null);
  const x = a.ex[Math.min(i, a.ex.length - 1)], xi = Math.min(i, a.ex.length - 1), e = x && find(x.ex), box = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null);
  const over = !!x && x.sets.length > 0 && x.sets.every((q) => q.done);
  useLook({ id: e?.motion ?? null, lit: glowEx(e), top: 158, bottom: 470, spin: e?.motion ? 0 : 16 }, [x?.uid, x?.ex]);
  useEffect(() => { stage.speed = slow ? 0.35 : 1; return () => { stage.speed = 1; }; }, [slow]);
  useEffect(() => { let w: { release(): Promise<void> } | undefined; const ask = () => (navigator as unknown as { wakeLock?: { request(t: string): Promise<typeof w> } }).wakeLock?.request("screen").then((l) => (w = l)).catch(() => {}); ask(); const v = () => document.visibilityState === "visible" && ask(); document.addEventListener("visibilitychange", v); return () => { document.removeEventListener("visibilitychange", v); w?.release().catch(() => {}); }; }, []);
  useEffect(() => { if (rest && now >= rest.end) { if (st.sound && now - rest.end < 5000) beep(); setRest(null); } }, [now, rest, st.sound]);
  useEffect(() => { strip.current?.children[xi]?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); box.current?.scrollTo({ top: 0 }); setTips(false); }, [xi]);
  if (!x || !e) return <main className="screen"><header className="bar"><Round n="back" label="뒤로" onClick={leave} /><span /><Round n="plus" label="운동 추가" onClick={add} /></header><Btn className="cta go" onClick={add}><Icon n="plus" /></Btn></main>;
  const left = rest ? Math.max(0, (rest.end - now) / 1000) : 0, undone = a.ex.reduce((n, q) => n + q.sets.filter((z) => !z.done).length, 0);
  const tick = (n: number) => {
    unlock(); const q = x.sets[n];
    if (q.done) return S.editSet(xi, n, { done: false });
    const kg = q.kg ?? q.hint?.kg ?? (e.load === "body" ? 0 : null);
    if (kg === null) return setPad({ s: n, f: "kg", go: true });
    log(n, kg);
  };
  const log = (n: number, kg: number) => {
    const q = x.sets[n], reps = q.reps ?? q.hint?.reps ?? q.lo;
    S.setKg(xi, n, kg); S.editSet(xi, n, { done: true, kg, reps });
    if (q.kind === "t" && kg > 0) S.guessMain(xi, kg, reps, q.rir);
    navigator.vibrate?.(12); setRest({ end: Date.now() + st.rest[q.kind] * 1000, len: st.rest[q.kind] });
  };
  const setFeel = (f: Feel) => {
    S.feel(xi, f); const cur = S.get().active!.ex[xi];
    const fake: Session = { ...a, end: Date.now(), ex: [{ ...cur, feel: f }] }, c = next(e, cur.sets.some((q) => q.kind === "t") ? "t" : "m", past([...S.get().sessions, fake], e.id), S.coachingOn()).call ?? null;
    setFlash(c && c.dir !== "learn" ? c : { dir: "hold", from: 0, to: 0, why: "" });
    setTimeout(() => { setFlash(null); const n = S.get().active?.ex.findIndex((q, k) => k !== xi && (q.sets.some((z) => !z.done) || !q.feel)) ?? -1; const after = S.get().active?.ex.findIndex((q, k) => k > xi && (q.sets.some((z) => !z.done) || !q.feel)) ?? -1; if (after >= 0) setI(after); else if (n >= 0) setI(n); else setEnd(true); }, 950);
  };
  const last = past(S.get().sessions, e.id).at(-1);
  return (
    <main className="screen">
      <header className="bar"><Round n="back" label="뒤로" onClick={leave} /><time className="clock" data-glass="2.5">{mmss((now - a.start) / 1000)}</time><Round n="check" label="운동 끝내기" onClick={() => setEnd(true)} /></header>
      <div className="exname"><h1>{e.name}</h1><Badge c={x.call} bw={e.load === "body"} /></div>
      <Orbit style={{ top: 158, bottom: 470 }} />
      <nav className="side"><Round n="swap" label="대체 운동" onClick={() => detail(xi)} /><Round n="tip" label="자세 팁" on={tips} onClick={() => setTips(!tips)} /><Round n="slow" label="느리게 보기" on={slow} onClick={() => setSlow(!slow)} /></nav>
      {tips && e.cues.length > 0 && <ol className="tips">{e.cues.map((t) => <li key={t} data-glass="3">{t}</li>)}</ol>}
      {rest && <div className="rest" data-glass="3" style={css({ "--p": left / rest.len })}><Btn label="15초 줄이기" onClick={() => setRest({ ...rest, end: rest.end - 15e3 })}>−15</Btn><output onClick={() => setRest(null)}>{mmss(Math.ceil(left))}</output><Btn label="15초 늘리기" onClick={() => setRest({ len: Math.max(rest.len, left + 15), end: rest.end + 15e3 })}>+15</Btn><Btn label="휴식 건너뛰기" onClick={() => setRest(null)}><Icon n="x" s={18} w={2.4} /></Btn></div>}
      <section className="panel sets" data-glass="5" style={{ height: 346 }}>
        <div className="scroll" ref={box}>{(["w", "t", "m"] as Kind[]).map((k) => {
          const rows = x.sets.map((q, n) => ({ q, n })).filter(({ q }) => q.kind === k);
          return <div className={`group k${k} ${rows.length ? "" : "none"}`} key={k}>
            <div className="kind"><b>{KNAME[k]}</b><div><Btn label={`${KNAME[k]} 세트 줄이기`} disabled={!rows.length} onClick={() => S.dropSet(xi, k)}><Icon n="minus" s={15} w={2.4} /></Btn><Btn label={`${KNAME[k]} 세트 추가`} onClick={() => S.addSet(xi, k)}><Icon n="plus" s={15} w={2.4} /></Btn></div></div>
            <div className="rows">{rows.map(({ q, n }) => { const kg = q.kg ?? q.hint?.kg ?? null, reps = q.reps ?? q.hint?.reps ?? q.lo; const step = S.stepOf(e);
              return <div key={n} className={`set ${q.done ? "done" : ""}`}>
                <div className="stepper kg"><Btn label="무게 줄이기" onClick={() => S.setKg(xi, n, Math.max(0, (kg ?? 0) - step))}><Icon n="minus" s={16} w={2.2} /></Btn><button className={q.kg === null ? "ghost" : ""} aria-label="무게 입력" onClick={() => setPad({ s: n, f: "kg" })}>{kg === null ? (e.load === "body" ? "맨몸" : { w: "가볍게", t: "무겁게", m: "중간" }[k]) : e.load === "body" && kg === 0 ? "맨몸" : <>{show(kg)}<small>{st.unit}</small></>}</button><Btn label="무게 늘리기" onClick={() => S.setKg(xi, n, (kg ?? 0) + step)}><Icon n="plus" s={16} w={2.2} /></Btn></div>
                <div className="stepper reps"><Btn label="횟수 줄이기" onClick={() => S.editSet(xi, n, { reps: Math.max(1, reps - 1) })}><Icon n="minus" s={16} w={2.2} /></Btn><button className={q.reps === null ? "ghost" : ""} aria-label="횟수 입력" onClick={() => setPad({ s: n, f: "reps" })}>{q.reps === null && kg === null && k !== "w" ? `${q.lo}-${q.hi}` : reps}</button><Btn label="횟수 늘리기" onClick={() => S.editSet(xi, n, { reps: reps + 1 })}><Icon n="plus" s={16} w={2.2} /></Btn></div>
                <button className="rir" aria-label={`남긴 횟수 ${q.rir}, 눌러서 바꾸기`} onClick={() => S.editSet(xi, n, { rir: k === "w" ? (q.rir >= 8 ? 4 : q.rir + 1) : (q.rir + 1) % 5 })}>{q.rir}<small>RIR</small></button>
                <button className="tick" aria-label={q.done ? "완료 취소" : "세트 완료"} aria-pressed={q.done} onClick={() => tick(n)}><Icon n="check" s={24} w={2.6} /></button>
              </div>; })}</div>
          </div>; })}
          {last && <p className="lasttime">지난번 {last.x.sets.filter((q) => q.kind !== "w").map((q) => `${q.kg ? show(q.kg) : "맨몸"}×${q.reps}`).join("  ")}</p>}
        </div>
        {over && !x.feel && !flash && <div className="feel">{([["light", "feather"], ["good", "check"], ["heavy", "weight"], ["pain", "bolt"]] as [Feel, string][]).map(([f, n]) => <Btn key={f} label={S.FEEL[f]} onClick={() => setFeel(f)}><Icon n={n} s={30} /><span>{S.FEEL[f]}</span></Btn>)}</div>}
        {flash && <div className="feel flash"><Icon n={flash.dir === "up" ? "up" : flash.dir === "down" || flash.dir === "deload" ? "down" : "check"} s={64} w={2.2} />{flash.to > 0 && <output className="big">{show(flash.to)}<small>{st.unit}</small></output>}</div>}
      </section>
      <div className="exstrip" ref={strip}>{a.ex.map((q, k) => { const n = q.sets.filter((z) => z.done).length, t = q.sets.length; return <Btn key={q.uid} label={exName(q.ex)} className={k === xi ? "on" : ""} onClick={() => setI(k)} style={css({ "--p": t ? n / t : 0 })}><Thumb e={find(q.ex)} size={58} />{t > 0 && n === t ? <i><Icon n="check" s={14} w={3} /></i> : null}</Btn>; })}<Btn label="운동 추가" className="more" onClick={add}><Icon n="plus" /></Btn></div>
      <Sheet open={!!pad} close={() => setPad(null)}>{pad && x.sets[pad.s] && <Pad key={pad.s + pad.f} unit={pad.f === "kg" ? st.unit : "회"} step={pad.f === "kg" ? Math.round(S.stepOf(e) * (st.unit === "lb" ? S.LB : 1) * 10) / 10 : 1} value={pad.f === "kg" ? (() => { const v = x.sets[pad.s].kg ?? x.sets[pad.s].hint?.kg ?? null; return v === null ? null : +show(v); })() : x.sets[pad.s].reps ?? x.sets[pad.s].hint?.reps ?? null} done={(v) => { if (pad.f === "kg") { if (pad.go && (v > 0 || e.load === "body")) log(pad.s, S.toKg(v)); else S.setKg(xi, pad.s, S.toKg(v)); } else S.editSet(xi, pad.s, { reps: Math.max(1, Math.round(v)) }); setPad(null); }} />}</Sheet>
      <Sheet open={end} close={() => setEnd(false)}><div className="endbox"><output className="big">{(Math.round(+show(S.volume(a)))).toLocaleString("en-US")}<small>{st.unit}</small></output>{undone > 0 && <p>남은 세트 {undone}</p>}<Btn className="cta" onClick={() => done(S.finish())}>운동 완료</Btn><Btn className="cta ghost" onClick={() => { if (!a.ex.some((q) => q.sets.some((z) => z.done))) { set(() => ({ active: null })); leave(); } setEnd(false); }}>{a.ex.some((q) => q.sets.some((z) => z.done)) ? "계속하기" : "기록 없이 나가기"}</Btn></div></Sheet>
    </main>
  );
}

// ── 완료 ────────────────────────────
const TAG: Record<Note["tag"], [string, string]> = { pr: ["star", "신기록"], up: ["up", "증량"], hold: ["even", "유지"], down: ["down", "감량"], even: ["bolt", "더 세게"], pain: ["swap", "바꾸기"] };
function Done({ s, close, share, swap }: { s: Session; close: () => void; share: () => void; swap: (id: string) => void }) {
  const st = use((q) => q), h = S.hardSets([s]), most = Math.max(1, ...Object.values(h)), v = Math.round(+show(S.volume(s))), [n, setN] = useState(0);
  const notes = useMemo(() => review(s, st.sessions, (id) => find(id), S.coachingOn(st)), [s.id]);
  useLook({ id: null, lit: glowOf(Object.fromEntries(Object.entries(h).map(([p, k]) => [p, 0.35 + 0.65 * (k / most)]))), top: 210, bottom: 330, spin: 24, view: { yaw: 0, pitch: 4, y: 0.88, h: 1.86 } }, [s.id]);
  useEffect(() => { const t0 = performance.now(); let r = 0; const f = (t: number) => { const k = Math.min(1, (t - t0) / 1100); setN(Math.round(v * (1 - (1 - k) ** 4))); if (k < 1) r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [v]);
  return (
    <main className="screen">
      <header className="bar"><Round n="x" label="닫기" onClick={close} /><span /><Round n="copy" label="글로 복사" onClick={() => copy(S.toText(s))} /></header>
      <output className="total" style={{ fontSize: v >= 1e5 ? 66 : v >= 1e4 ? 78 : 92 }}>{n.toLocaleString("en-US")}<small>{st.settings.unit}</small></output>
      <Orbit style={{ top: 210, bottom: 330 }} />
      <div className="notes">{notes.map((q) => { const e = find(q.ex), [ic, tx] = TAG[q.tag]; return <article key={q.ex} data-glass="4" className={q.tag}><header><Icon n={ic} s={18} w={2.4} /><b>{tx}</b></header><Thumb e={e} size={72} /><h2>{e?.name}</h2>{q.tag === "pain" ? <Btn className="mini" onClick={() => swap(q.ex)}>대체 운동</Btn> : q.to !== undefined && (q.to > 0 || e?.load !== "body") ? <p><s>{q.from !== q.to ? show(q.from ?? 0) : ""}</s> <output>{show(q.to)}<small>{st.settings.unit}</small></output></p> : <p>{q.line}</p>}</article>; })}</div>
      <Btn className="cta go low" onClick={share}><Icon n="share" />공유</Btn>
    </main>
  );
}
function Share({ s, close }: { s: Session; close: () => void }) {
  const [light, setLight] = useState(S.get().settings.theme === "white"), [url, setUrl] = useState(""), c = useRef<Blob | null>(null);
  useEffect(() => { let live = true, u = ""; setUrl(""); card(s, light).then(blob).then((b) => { if (!live) return; c.current = b; u = URL.createObjectURL(b); setUrl(u); }); return () => { live = false; if (u) URL.revokeObjectURL(u); }; }, [s, light]);
  const name = `1RIR_${S.dateOf(s.start).slice(0, -2).replaceAll(".", "-")}.png`;
  return <div className="sharing" role="dialog" aria-label="공유 이미지">
    <header className="bar"><Btn className="round soft" label="닫기" onClick={close}><Icon n="x" /></Btn><div className="swatch"><Btn label="검은 배경" className={light ? "" : "on"} onClick={() => setLight(false)} /><Btn label="흰 배경" className={light ? "on" : ""} onClick={() => setLight(true)} /></div><Btn className="round soft" label="글로 복사" onClick={() => copy(S.toText(s))}><Icon n="copy" /></Btn></header>
    <div className="shot">{url ? <img src={url} alt="공유 이미지 미리보기" /> : <i className="spin" />}</div>
    <Btn className="cta" disabled={!url} onClick={() => c.current && give(c.current, name)}><Icon n="share" />이미지 공유</Btn>
  </div>;
}

// ── 기록 ────────────────────────────
function Log({ show: openS }: { show: (s: Session) => void }) {
  const st = use((s) => s), [mode, setMode] = useState<"all" | "ex">("all"), ss = useMemo(() => [...st.sessions].sort((a, b) => b.start - a.start), [st.sessions]);
  const ids = useMemo(() => { const n: Record<string, number> = {}; for (const s of ss) for (const x of s.ex) n[x.ex] = (n[x.ex] ?? 0) + 1; const l = Object.keys(n).sort((a, b) => n[b] - n[a]); return l.length ? l : [...new Set(st.routine.flatMap((d) => d.items.map((i) => i.ex)))]; }, [ss, st.routine]);
  const [ex, setEx] = useState<string | null>(null), cur = ex ?? ids[0], e = find(cur), [w, setW] = useState(() => (st.sessions.length && !st.sessions.some((s) => s.start >= S.weekStart()) ? 1 : 0)), [paste, setPaste] = useState(false);
  const ws = S.weekStart() - w * 7 * DAY, week = st.sessions.filter((s) => s.start >= ws && s.start < ws + 7 * DAY), h = S.hardSets(week), hist = past(st.sessions, cur), on = S.coachingOn(st);
  useLook(mode === "all" ? { id: null, lit: glowOf(Object.fromEntries(Object.entries(h).map(([p, n]) => [p, Math.min(1, 0.2 + n / 12)]))), top: 118, bottom: 566, spin: 18, view: { yaw: 0, pitch: 4, y: 0.88, h: 1.9 } } : { id: e?.motion ?? null, lit: glowEx(e), top: 118, bottom: 566 }, [mode, cur, w, st.sessions.length]);
  const nt = e && next(e, "t", hist, on), nm = e && next(e, "m", hist, on);
  return (
    <main className="screen">
      <header className="bar tabs"><div className="seg big2" data-glass="3">{([["all", "전체"], ["ex", "운동별"]] as const).map(([k, n]) => <button key={k} className={k === mode ? "on" : ""} aria-pressed={k === mode} onClick={() => setMode(k)}>{n}</button>)}</div></header>
      <Orbit style={{ top: 118, bottom: 566 }} />
      <section className="panel log" data-glass="6"><div className="scroll">
        {mode === "ex" && <div className="strip pick">{ids.map((id) => <Btn key={id} label={exName(id)} className={id === cur ? "on" : ""} onClick={() => setEx(id)}><Thumb e={find(id)} size={60} /></Btn>)}</div>}
        {mode === "ex" && e && <div className="row between exhead"><h2>{e.name}</h2>{hist.length > 0 && <span className="nextup"><Icon n="spark" s={15} />{nt?.kg !== null && nt ? `${nt.kg || e.load !== "body" ? show(nt.kg) + st.settings.unit : "맨몸"}×${nt.reps}` : ""}{nm?.kg !== null && nm ? `, ${nm.kg || e.load !== "body" ? show(nm.kg) + st.settings.unit : "맨몸"}×${nm.reps}` : ""}</span>}</div>}
        <Trend key={mode} sessions={st.sessions} ex={mode === "ex" ? cur : undefined} metrics={mode === "all" ? ["kg", "sets", "min"] : ["one", "max", "kg", "reps"]} />
        {mode === "all" && <div className="week"><div className="row between"><Btn label="지난주" onClick={() => setW(w + 1)}><Icon n="back" s={18} /></Btn><b>{w === 0 ? "이번 주" : S.dateOf(ws).slice(5)}</b><Btn label="다음 주" disabled={!w} onClick={() => setW(w - 1)}><Icon n="next" s={18} /></Btn></div>
          {Object.entries(PARTS).map(([p, n]) => <div className="part" key={p}><span>{n}</span><i style={css({ "--v": Math.min(1, (h[p] ?? 0) / 20) })} /><output>{h[p] ?? 0}</output></div>)}</div>}
        <div className="row between listhead"><b>{ss.length}회</b><div className="row"><Btn className="chip" disabled={!ss.length} onClick={() => copy(S.allText())}><Icon n="copy" s={16} />전체 복사</Btn><Btn className="chip" onClick={() => setPaste(true)}><Icon n="down" s={16} />불러오기</Btn></div></div>
        {(mode === "ex" ? ss.filter((s) => s.ex.some((x) => x.ex === cur)) : ss).slice(0, 200).map((s) => <Btn key={s.id} className="sess" onClick={() => openS(s)}><time>{S.dateOf(s.start).slice(5)}</time><b>{mode === "ex" ? s.ex.filter((x) => x.ex === cur).flatMap((x) => x.sets.filter((q) => q.kind !== "w").map((q) => `${q.kg ? show(q.kg) : "맨몸"}×${q.reps}`)).join(" ") : s.name}</b><output>{Math.round(+show(mode === "ex" ? s.ex.filter((x) => x.ex === cur).reduce((a, x) => a + S.volumeOf(x), 0) : S.volume(s))).toLocaleString("en-US")}<small>{st.settings.unit}</small></output></Btn>)}
      </div></section>
      <Sheet open={paste} close={() => setPaste(false)} tall><Paste close={() => setPaste(false)} /></Sheet>
    </main>
  );
}
function Paste({ close }: { close: () => void }) {
  const [t, setT] = useState(""), [imp, setImp] = useState<S.Import | null>(null), keys = Object.keys(PARTS);
  const read = (x: string) => { setT(x); setImp(x.trim() ? S.parseText(x) : null); };
  return <div className="paste">
    <textarea value={t} onChange={(e) => read(e.target.value)} placeholder={"2026.12.28 월 상체 A\n\n벤치 프레스\n  탑 80kg × 7회\n  본 60kg × 12회"} aria-label="복사해 둔 기록" spellCheck={false} />
    {!t && <Btn className="cta ghost" onClick={async () => { try { read(await navigator.clipboard.readText()); } catch { toast("칸을 길게 눌러 붙여넣기 하세요"); } }}>붙여넣기</Btn>}
    {imp && imp.made.length > 0 && <div className="made">{imp.made.map((m) => <Btn key={m.id} className="chip" label={`${m.name} 부위 바꾸기`} onClick={() => setImp({ ...imp, made: imp.made.map((q) => (q.id === m.id ? (() => { const p = keys[(keys.indexOf(q.main) + 1) % keys.length]; return { ...q, main: p, muscles: { [p]: 1 } }; })() : q)) })}>{m.name}<b>{PARTS[m.main]}</b></Btn>)}</div>}
    {t && <Btn className="cta" disabled={!imp?.sessions.length} onClick={() => { S.merge(imp!); toast(`${imp!.sessions.length}개 불러왔어요`); close(); }}>{imp?.sessions.length ? `${imp.sessions.length}개 불러오기` : imp?.dup ? "이미 모두 있어요" : "읽을 기록이 없어요"}</Btn>}
  </div>;
}
function One({ s, close, share }: { s: Session | null; close: () => void; share: (s: Session) => void }) {
  const k = useRef(s); if (s) k.current = s; const q = k.current, [sure, setSure] = useState(false), u = use((x) => x.settings.unit);
  useEffect(() => setSure(false), [s]);
  return <Sheet open={!!s} close={close} tall>{q && <><div className="row between onehead"><div><h2>{q.name}</h2><p>{S.dateOf(q.start)}</p></div><output className="big">{Math.round(+show(S.volume(q))).toLocaleString("en-US")}<small>{u}</small></output></div>
    <div className="scroll one">{q.ex.map((x) => <div key={x.uid} className="oneex"><Thumb e={find(x.ex)} size={52} /><div><b>{exName(x.ex)}</b><p>{x.sets.map((z, n) => <span key={n} className={z.kind}>{z.kg ? show(z.kg) : "맨몸"}×{z.reps}</span>)}</p></div></div>)}</div>
    <div className="row gap"><Round n="trash" label={sure ? "정말 지우기" : "지우기"} glass={false} on={sure} size={58} onClick={() => { if (!sure) return setSure(true); set((st) => ({ sessions: st.sessions.filter((z) => z.id !== q.id) })); toast("지웠어요"); close(); }} /><Round n="copy" label="글로 복사" glass={false} size={58} onClick={() => copy(S.toText(q))} /><Btn className="cta" onClick={() => share(q)}><Icon n="share" />공유</Btn></div></>}</Sheet>;
}

// ── 루틴 ────────────────────────────
function Routine({ open, add }: { open: (id: string, uid: string, day: string) => void; add: (day: string) => void }) {
  const st = use((s) => s), [d, setD] = useState(() => S.today(st).id), day = st.routine.find((x) => x.id === d) ?? st.routine[0], [drag, setDrag] = useState<{ k: number; y: number; dy: number } | null>(null), H = 84;
  useLook({ id: null, lit: litOf(day.items.map((i) => i.ex)), top: 170, bottom: 120, spin: 10, view: { h: 2, y: 0.88 } }, [d]);
  useEffect(() => { stage.dim = 0.22; stage.wake(); return () => { stage.dim = 1; }; }, []);
  const to = drag ? Math.max(0, Math.min(day.items.length - 1, drag.k + Math.round(drag.dy / H))) : 0;
  return (
    <main className="screen">
      <header className="title"><input aria-label="날 이름" value={day.name} maxLength={12} onChange={(e) => set((s) => ({ routine: s.routine.map((x) => (x.id === day.id ? { ...x, name: e.target.value } : x)) }))} /></header>
      <div className="days" data-glass="3">{st.routine.map((x) => <button key={x.id} className={x.id === day.id ? "on" : ""} onClick={() => setD(x.id)}>{x.name}</button>)}</div>
      <section className="panel routine" data-glass="6"><div className="scroll">{day.items.map((i, k) => { const e = find(i.ex), me = drag?.k === k; const shift = drag && !me ? (k > drag.k && k <= to ? -H : k < drag.k && k >= to ? H : 0) : 0;
        return <div key={i.uid} className={`item ${me ? "lift" : ""}`} style={{ transform: `translateY(${me ? drag!.dy : shift}px)` }}>
          <Btn className="main" label={e?.name} onClick={() => open(i.ex, i.uid, day.id)}><Thumb e={e} size={64} /><span><b>{e?.name}</b><em>{(["w", "t", "m"] as Kind[]).map((q) => <i key={q} className={q}>{Array.from({ length: i[q] }, (_, n) => <u key={n} />)}</i>)}</em></span></Btn>
          <span className="handle" role="button" tabIndex={0} aria-label={`${e?.name} 순서 옮기기, 위아래 화살표`} onKeyDown={(ev) => { const n = ev.key === "ArrowUp" ? k - 1 : ev.key === "ArrowDown" ? k + 1 : -1; if (n >= 0 && n < day.items.length) { ev.preventDefault(); S.editRoutine(day.id, (l) => { const c = [...l]; const [m] = c.splice(k, 1); c.splice(n, 0, m); return c; }); } }}
            onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); setDrag({ k, y: ev.clientY, dy: 0 }); }} onPointerMove={(ev) => drag && setDrag({ ...drag, dy: ev.clientY - drag.y })} onPointerUp={() => { if (drag && to !== drag.k) S.editRoutine(day.id, (l) => { const c = [...l]; const [m] = c.splice(drag.k, 1); c.splice(to, 0, m); return c; }); setDrag(null); }} onPointerCancel={() => setDrag(null)}><Icon n="grip" /></span>
        </div>; })}
        <Btn className="addrow" label="운동 추가" onClick={() => add(day.id)}><Icon n="plus" s={28} /></Btn></div></section>
    </main>
  );
}

// ── 운동 상세 = 대체 운동 고르기 ─────────────────
export type Focus = { id: string; from: "home" | "routine" | "workout" | "library"; uid?: string; day?: string; x?: number; then?: (e: Exercise) => void };
function Detail({ f, close }: { f: Focus; close: () => void }) {
  const st = use((s) => s), [id, setId] = useState(f.id), base = find(f.id)!, e = find(id) ?? base, alts = useMemo(() => S.alternatives(base), [f.id, st.ban, st.custom]), [slow, setSlow] = useState(false);
  const item = f.uid ? st.routine.flatMap((d) => d.items).find((i) => i.uid === f.uid) : undefined, list = [{ e: base, fit: 1 }, ...alts], cur = id === f.id, canSwap = f.from !== "library", banned = st.ban.includes(e.id);
  useLook({ id: e.motion ?? null, lit: glowEx(e), top: 150, bottom: 400, spin: e.motion ? 0 : 16 }, [id]);
  useEffect(() => { stage.speed = slow ? 0.35 : 1; return () => { stage.speed = 1; }; }, [slow]);
  const count = (k: Kind, d: number) => S.editRoutine(f.day!, (l) => l.map((i) => (i.uid === f.uid ? { ...i, [k]: Math.max(0, Math.min(8, i[k] + d)) } : i)));
  const swap = () => { if (f.from === "workout") S.swap(f.x!, e, true); else S.editRoutine(f.day!, (l) => l.map((i) => (i.uid === f.uid ? { ...i, ex: e.id } : i))); toast("바꿨어요"); close(); };
  return (
    <main className="screen">
      <header className="bar"><Round n="back" label="뒤로" onClick={close} /><span /><Round n="ban" label={banned ? "다시 쓰기" : "못 쓰는 운동으로"} on={banned} onClick={() => { set((s) => ({ ban: banned ? s.ban.filter((b) => b !== e.id) : [...s.ban, e.id] })); toast(banned ? "다시 추천해요" : "추천에서 뺐어요"); }} /></header>
      <div className="exname"><h1>{e.name}</h1></div>
      <Orbit style={{ top: 150, bottom: 400 }} />
      <nav className="side"><Round n="slow" label="느리게 보기" on={slow} onClick={() => setSlow(!slow)} /><Round n="film" label="유튜브에서 보기" onClick={() => open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.name.replace("서포티드 ", "")} 자세 급진적 과부하`)}`, "_blank", "noopener")} />{e.custom && f.from === "library" && <Round n="trash" label="이 운동 지우기" onClick={() => { set((s) => ({ custom: s.custom.filter((c) => c.id !== e.id), routine: s.routine.map((d) => ({ ...d, items: d.items.filter((i) => i.ex !== e.id) })) })); close(); }} />}</nav>
      <section className="panel detail" data-glass="6">
        {e.cues.length > 0 ? <div className="cues">{e.cues.map((c) => <span key={c}>{c}</span>)}</div> : <div className="cues">{Object.keys(S.parts(e)).map((c) => <span key={c}>{partName(c)}</span>)}</div>}
        {canSwap && <div className="strip alts">{list.map(({ e: q, fit }) => <Btn key={q.id} label={q.name} className={q.id === id ? "on" : ""} onClick={() => setId(q.id)}><Thumb e={q} size={82} /><span>{q.name}</span>{q.id !== f.id && <em>{Math.min(99, Math.round(fit * 100))}</em>}</Btn>)}</div>}
        {cur && item && f.from !== "workout" ? <div className="counts">{(["w", "t", "m"] as Kind[]).map((k) => <div key={k}><b>{KNAME[k]}</b><div className="stepper"><Btn label={`${KNAME[k]} 줄이기`} onClick={() => count(k, -1)}><Icon n="minus" s={18} /></Btn><output>{item[k]}</output><Btn label={`${KNAME[k]} 늘리기`} onClick={() => count(k, 1)}><Icon n="plus" s={18} /></Btn></div></div>)}</div> : null}
        <div className="row gap end">{canSwap && cur && <Round n="trash" label="루틴에서 빼기" glass={false} size={58} onClick={() => { if (f.from === "workout") S.removeEx(f.x!); else S.editRoutine(f.day!, (l) => l.filter((i) => i.uid !== f.uid)); toast("뺐어요"); close(); }} />}
          {f.from === "library" ? <Btn className="cta" onClick={() => f.then?.(e)}><Icon n="plus" />추가</Btn> : cur ? <Btn className="cta" onClick={close}><Icon n="check" w={2.4} /></Btn> : <Btn className="cta" onClick={swap}><Icon n="swap" />교체</Btn>}</div>
      </section>
    </main>
  );
}

// ── 운동 추가 ──────────────────────────
function Library({ open, close, pick }: { open: boolean; close: () => void; pick: (e: Exercise) => void }) {
  const st = use((s) => s), [q, setQ] = useState(""), [p, setP] = useState<string | null>(null), [make, setMake] = useState(false), n = q.replace(/\s/g, "");
  const list = [...st.custom, ...LIBRARY].filter((e) => (!p || e.main === p) && (!n || e.name.replace(/\s/g, "").includes(n)));
  useEffect(() => { if (!open) setMake(false); }, [open]);
  return <Sheet open={open} close={close} tall>{make ? <Make name={q} done={(e) => { set((s) => ({ custom: [...s.custom, e] })); setQ(""); pick(e); }} /> : <>
    <label className="search"><Icon n="search" s={20} /><input value={q} onChange={(e) => setQ(e.target.value)} aria-label="운동 찾기" enterKeyHint="search" /></label>
    <div className="chips slide">{Object.entries(PARTS).map(([k, v]) => <button key={k} aria-pressed={p === k} className={p === k ? "on" : ""} onClick={() => setP(p === k ? null : k)}>{v}</button>)}</div>
    <div className="scroll grid"><Btn className="new" onClick={() => setMake(true)}><span><Icon n="plus" s={34} /></span><b>{q || "새 운동"}</b></Btn>{list.map((e) => <Btn key={e.id} label={e.name} className={st.ban.includes(e.id) ? "banned" : ""} onClick={() => pick(e)}><Thumb e={e} size={112} /><b>{e.name}</b></Btn>)}</div></>}</Sheet>;
}
function Make({ name, done }: { name: string; done: (e: Exercise) => void }) {
  const [n, setN] = useState(name), [p, setP] = useState("chest"), [k, setK] = useState<Exercise["kind"]>("iso"), [l, setL] = useState<Load>("machine"), [two, setTwo] = useState(false), [step, setStep] = useState(2.5), [m, setM] = useState<string | undefined>();
  const like = LIBRARY.filter((e) => e.main === p);
  return <div className="make"><input className="name" value={n} onChange={(e) => setN(e.target.value)} placeholder="운동 이름" aria-label="운동 이름" maxLength={24} />
    <div className="chips slide">{Object.entries(PARTS).map(([a, v]) => <button key={a} aria-pressed={a === p} className={a === p ? "on" : ""} onClick={() => { setP(a); setM(undefined); }}>{v}</button>)}</div>
    <div className="strip alts">{like.map((e) => <Btn key={e.id} label={`${e.name} 동작 쓰기`} className={m === e.motion ? "on" : ""} onClick={() => setM(m === e.motion ? undefined : e.motion)}><Thumb e={e} size={82} /><span>{e.name}</span></Btn>)}</div>
    <div className="chips">{(Object.entries(LOADS) as [Load, string][]).map(([a, v]) => <button key={a} aria-pressed={a === l} className={a === l ? "on" : ""} onClick={() => { setL(a); setTwo(a === "dumbbell"); }}>{v}</button>)}</div>
    <div className="chips"><button className={k === "compound" ? "on" : ""} aria-pressed={k === "compound"} onClick={() => setK("compound")}>복합</button><button className={k === "iso" ? "on" : ""} aria-pressed={k === "iso"} onClick={() => setK("iso")}>고립</button><button className={two ? "on" : ""} aria-pressed={two} onClick={() => setTwo(!two)}>무게 ×2</button><span className="stepper inline"><Btn label="증량 단위 줄이기" onClick={() => setStep(Math.max(0.5, step - 0.5))}><Icon n="minus" s={16} /></Btn><output>+{step}</output><Btn label="증량 단위 늘리기" onClick={() => setStep(step + 0.5)}><Icon n="plus" s={16} /></Btn></span></div>
    <Btn className="cta" disabled={!n.trim()} onClick={() => done(S.custom(n.trim(), p, k, l, two ? 2 : 1, step, m))}><Icon n="check" w={2.4} /></Btn></div>;
}

const Row = ({ n, children }: { n: string; children: ReactNode }) => <div className="opt"><Icon n={n} />{children}</div>;
// ── 설정 ────────────────────────────
function Settings({ open, close }: { open: boolean; close: () => void }) {
  const st = use((s) => s), g = st.settings, up = (p: Partial<S.Settings>) => set((s) => ({ settings: { ...s.settings, ...p } })), file = useRef<HTMLInputElement>(null), D = "일월화수목금토";
  return <Sheet open={open} close={close} tall><div className="scroll opts">
    <Row n="body"><div className="swatch"><Btn label="검은 화면" className={g.theme === "black" ? "on" : ""} onClick={() => up({ theme: "black" })} /><Btn label="흰 화면" className={g.theme === "white" ? "on" : ""} onClick={() => up({ theme: "white" })} /></div><div className="seg">{(["kg", "lb"] as const).map((u) => <button key={u} aria-pressed={g.unit === u} className={g.unit === u ? "on" : ""} onClick={() => up({ unit: u })}>{u}</button>)}</div></Row>
    <Row n="slow"><div className="rests">{(["w", "t", "m"] as Kind[]).map((k) => <div key={k}><b>{KNAME[k]}</b><div className="stepper"><Btn label={`${KNAME[k]} 휴식 줄이기`} onClick={() => up({ rest: { ...g.rest, [k]: Math.max(15, g.rest[k] - 15) } })}><Icon n="minus" s={16} /></Btn><output>{mmss(g.rest[k])}</output><Btn label={`${KNAME[k]} 휴식 늘리기`} onClick={() => up({ rest: { ...g.rest, [k]: g.rest[k] + 15 } })}><Icon n="plus" s={16} /></Btn></div></div>)}</div></Row>
    <Row n="bell"><div className="remind"><div className="dows">{st.routine.map((d) => <Btn key={d.id} label={`${d.name} 요일 바꾸기`} onClick={() => set((s) => ({ routine: s.routine.map((x) => (x.id === d.id ? { ...x, dow: (x.dow + 1) % 7 } : x)) }))}><b>{D[d.dow]}</b><span>{d.name}</span></Btn>)}</div>
      <div className="row gap"><input type="time" aria-label="알림 시각" value={`${String(g.remind.hour).padStart(2, "0")}:${String(g.remind.min).padStart(2, "0")}`} onChange={(e) => { const [h, m] = e.target.value.split(":").map(Number); if (!isNaN(h)) up({ remind: { hour: h, min: m } }); }} /><Btn className="cta small" onClick={() => give(new Blob([calendar()], { type: "text/calendar" }), "1RIR.ics")}>캘린더에 알림 넣기</Btn></div></div></Row>
    <Row n="share"><input className="nick" value={g.nick} maxLength={16} placeholder="공유 이미지에 넣을 이름" aria-label="공유 이미지에 넣을 이름" onChange={(e) => up({ nick: e.target.value })} /></Row>
    {st.ban.length > 0 && <Row n="ban"><div className="chips">{st.ban.map((b) => <button key={b} onClick={() => set((s) => ({ ban: s.ban.filter((q) => q !== b) }))} aria-label={`${exName(b)} 다시 쓰기`}>{exName(b)}<Icon n="x" s={14} /></button>)}</div></Row>}
    <Row n="save"><div className="row gap wrap"><Btn className="chip" onClick={() => copy(S.allText())} disabled={!st.sessions.length}>기록 복사</Btn><Btn className="chip" onClick={() => give(new Blob([JSON.stringify(S.get())], { type: "application/json" }), "1RIR_backup.json")}>전체 백업</Btn><Btn className="chip" onClick={() => file.current?.click()}>백업 열기</Btn><input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const j = JSON.parse(await f.text()); if (j.v !== 1 || !Array.isArray(j.routine) || !Array.isArray(j.sessions)) throw 0; set((s) => ({ ...s, ...j, settings: { ...s.settings, ...j.settings } })); toast("백업을 열었어요"); } catch { toast("1RIR 백업 파일이 아니에요"); } e.target.value = ""; }} /></div></Row>
    <a className="cta ghost guide" href={`${BASE}guide.html`}><Icon n="book" />설명서</a></div></Sheet>;
}

// ── 뼈대 ────────────────────────────
export default function App() {
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), [ok, setOk] = useState(false), [load, setLoad] = useState(0);
  const theme = use((s) => s.settings.theme), active = use((s) => !!s.active);
  const [tab, setTab] = useState<Tab>("home"), [work, setWork] = useState(false), [ready, setReady] = useState<Day | null>(null), [focus, setFocus] = useState<Focus | null>(null), [lib, setLib] = useState<((e: Exercise) => void) | null>(null), [conf, setConf] = useState(false), [fin, setFin] = useState<Session | null>(null), [share, setShare] = useState<Session | null>(null), [one, setOne] = useState<Session | null>(null);
  useEffect(() => { const s = mount(cv.current!, setLoad); s.panes = () => panesOf(root.current!); s.resize(); s.theme(S.get().settings.theme === "white"); const ro = new ResizeObserver(() => s.resize()); ro.observe(cv.current!); s.ready.then(() => setOk(true)).catch(() => setOk(true)); setLoad(0.01); navigator.storage?.persist?.().catch(() => {}); return () => ro.disconnect(); }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "white" ? "#ffffff" : "#000000"); stage?.theme(theme === "white"); }, [theme]);
  // 화면이 바뀌면 유리 자리가 다시 잡히도록 한 번 더 그린다
  useEffect(() => { const t = [0, 120, 320].map((d) => setTimeout(() => stage?.touch(), d)); return () => t.forEach(clearTimeout); });
  const addTo = (f: (e: Exercise) => void) => setLib(() => f);
  const pick = (e: Exercise) => { const f = lib!; setLib(null); setFocus({ id: e.id, from: "library", then: (q) => { f(q); setFocus(null); toast("추가했어요"); } }); };
  let view: ReactNode = null, nav = false;
  if (load) {
    if (focus) view = <Detail key={focus.id + focus.uid} f={focus} close={() => setFocus(null)} />;
    else if (fin) view = <Done s={fin} close={() => setFin(null)} share={() => setShare(fin)} swap={(id) => { const d = S.get().routine.find((q) => q.items.some((i) => i.ex === id)), i = d?.items.find((q) => q.ex === id); if (d && i) setFocus({ id, from: "routine", uid: i.uid, day: d.id }); }} />;
    else if (work && active) view = <Workout leave={() => setWork(false)} done={(s) => { setWork(false); if (s) setFin(s); }} detail={(x) => setFocus({ id: S.get().active!.ex[x].ex, from: "workout", x, uid: S.get().active!.ex[x].uid })} add={() => addTo((e) => S.insert(e))} />;
    else { nav = true; const open = (id: string, uid: string, day: string) => setFocus({ id, from: tab === "home" ? "home" : "routine", uid, day }); view = tab === "home" ? <Home open={open} start={(d) => (active ? setWork(true) : setReady(d))} /> : tab === "log" ? <Log show={setOne} /> : <Routine open={open} add={(d) => addTo((e) => S.editRoutine(d, (l) => [...l, newItem(e)]))} />; }
  }
  return (
    <div className="app" ref={root}>
      <canvas ref={cv} aria-hidden />
      {view}
      {nav && <><nav className="dock" data-glass="3" aria-label="메뉴">{([["home", "body", "오늘"], ["log", "chart", "기록"], ["routine", "list", "루틴"]] as [Tab, string, string][]).map(([k, n, l]) => <Btn key={k} label={l} aria-current={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}><Icon n={n} s={25} /></Btn>)}</nav>{tab === "home" && <span className="gear"><Round n="gear" label="설정" onClick={() => setConf(true)} /></span>}</>}
      <Ready day={ready} close={() => setReady(null)} go={(c, sore) => { S.begin(ready!, c, sore); setReady(null); setWork(true); }} />
      <Library open={!!lib} close={() => setLib(null)} pick={pick} /><Settings open={conf} close={() => setConf(false)} />
      <One s={one} close={() => setOne(null)} share={(s) => { setOne(null); setShare(s); }} />
      {share && <Share s={share} close={() => setShare(null)} />}
      {!ok && <div className="boot"><b>1RIR</b><i style={{ transform: `scaleX(${load})` }} /></div>}
      <Toast />
    </div>
  );
}
