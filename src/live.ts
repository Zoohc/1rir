// 움직이는 사람 하나. 캔버스는 앱에 하나뿐이고, 지금 보이는 자리로 옮겨 다닌다.
// 계산과 그리기는 워커에서 한다. 준비되기 전과 넘기는 동안에는 같은 자세의 정지 그림이 보인다.
interface Spot { el: HTMLElement; id: string; theme: string; half: boolean }
const spots: Spot[] = []; let cv: HTMLCanvasElement | null = null, send: ((m: Record<string, unknown>) => void) | null = null, seq = 0, held = false, dead = false, booting = false;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const heard = (m: { seq?: number; none?: boolean; fail?: string }) => { if (m.fail) { dead = true; cv?.remove(); return; } if (m.seq !== seq || m.none || !cv) return; const c = cv; requestAnimationFrame(() => requestAnimationFrame(() => { if (m.seq === seq) c.style.opacity = "1"; })); };
async function boot() {
  if (booting) return; booting = true; cv = document.createElement("canvas"); cv.className = "live"; cv.setAttribute("aria-hidden", "true");
  try {
    if (!cv.transferControlToOffscreen || new OffscreenCanvas(1, 1).getContext("webgl2") === null) throw 0;
    const w = new Worker(new URL("./live/worker.js", import.meta.url), { type: "module" }), o = cv.transferControlToOffscreen(); w.onmessage = (e) => heard(e.data); w.onerror = () => heard({ fail: "worker" }); w.postMessage({ canvas: o }, [o]); send = (m) => w.postMessage(m);
  } catch { try { cv = Object.assign(document.createElement("canvas"), { className: "live" }); const { run } = await import("./live/run.js"); send = run(cv, heard); } catch { dead = true; return; } }
  show();
}
const live = () => !held && spots.length > 0 && document.visibilityState === "visible";
function show() {
  const s = spots.at(-1); if (!send || !cv || dead) return; if (!s) { send({ on: false }); return; }
  if (cv.parentElement !== s.el) { cv.style.opacity = "0"; s.el.append(cv); }
  const px = Math.min(1200, Math.max(240, Math.round(s.el.clientWidth * Math.min(3, devicePixelRatio || 1)))); cv.style.opacity = "0"; send({ id: s.id, theme: s.theme, size: px, half: s.half, seq: ++seq }); send({ on: live() });
}
/** 이 자리에서 움직이게 한다. 돌려주는 함수를 부르면 앞 자리로 돌아간다 */
export function claim(el: HTMLElement, id: string, theme: string, half = false) {
  if (still()) return () => {}; const s = { el, id, theme, half }; spots.push(s); if (send) show(); else setTimeout(boot, 250);
  return () => { const top = spots.at(-1) === s; spots.splice(spots.indexOf(s), 1); if (top) { if (cv?.parentElement === el) cv.remove(); show(); } };
}
/** 넘기는 동안은 멈춘 그림으로 둔다 */
const why = new Set<string>();
export function hold(h: boolean, who = "scroll") { if (h) why.add(who); else why.delete(who); if (why.size > 0 === held) return; held = !held; send?.({ on: live() }); }
document.addEventListener("visibilitychange", () => send?.({ on: live() }));
