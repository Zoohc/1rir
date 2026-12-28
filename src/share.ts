// 공유 이미지 1080×1920. 달성률 고리 셋, 총 kg, 한 종목. 단색 바탕에 그림자 없음.
import { flat } from "./fx";
import { shot, TONE } from "./ring3d";
import { lookOf } from "./ui";
import type { Session } from "./coach";
import { NAMES3, points, score, work } from "./stats";
import { dateOf, find, get, show, volume } from "./store";

const F = '"Pretendard Variable", -apple-system, sans-serif', N = '"Archivo Variable", "Pretendard Variable", sans-serif';
const kept = new Map<string, Promise<string>>(), files = new Map<string, Blob>(); let line: Promise<unknown> = Promise.resolve();
const arts = new Map<string, HTMLCanvasElement>();
/** 공유 이미지. 같은 것은 한 번만 만들고, 한 번에 하나씩 만든다. 주소와 파일을 함께 돌려준다 */
export function picture(s: Session, light: boolean, tint: boolean): Promise<{ url: string; file: Blob }> {
  const q = get().settings, k = [s.id, s.mod ?? s.end, light, tint, q.nick, q.unit].join();
  if (!kept.has(k)) { const p = line.then(() => card(s, light, tint)).then(blob).then((b) => { files.set(k, b); return URL.createObjectURL(b); }); line = p.catch(() => {}); p.catch(() => kept.delete(k)); kept.set(k, p);
    if (kept.size > 8) { const [old, u] = kept.entries().next().value!; kept.delete(old); files.delete(old); u.then(URL.revokeObjectURL).catch(() => {}); } }
  return kept.get(k)!.then((url) => ({ url, file: files.get(k)! }));
}
/** 모서리가 둥근 네모 */
const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/** 1080×1920. 그날 쓴 근육이 켜진 몸이 지난번과 견준 고리 위에 서고, 아래에 종목마다 늘어 온 선을 그린다 */
async function card(s: Session, light: boolean, tint: boolean): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, all = get().sessions;
  const ink = light ? "#000" : "#fff", dim = light ? "#77777d" : "#8f8f95", tile = light ? "#f1f1f4" : "#151517", tone = light ? ["#ff4d2a", "#8fc400", "#7d76f0"] : TONE, nick = get().settings.nick, look = lookOf({ theme: light ? "white" : "black", tint });
  const unit = get().settings.unit, kg = volume(s), reps = s.ex.reduce((a, x) => a + work(x).reduce((b, q) => b + (q.reps ?? 0), 0), 0), total = Math.round(kg ? +show(kg) : reps).toLocaleString("en-US"), names = s.ex.map((x) => find(x.ex)?.name ?? "").join(""), q = score(s, all);
  await Promise.all([document.fonts.load(`850 100px ${N}`, "0123456789,%+-kglb"), document.fonts.load(`700 40px ${F}`, names + s.name + nick + NAMES3.join("") + "첫기록맨몸회지난번보다" + dateOf(s.start)), document.fonts.load(`600 40px ${F}`, names + dateOf(s.start))]).catch(() => {});
  const motions = s.ex.map((x) => find(x.ex)?.motion).filter((m): m is string => !!m);
  const pics = await Promise.all(s.ex.slice(0, 12).map((x) => new Promise<HTMLImageElement | null>((ok) => { const m = find(x.ex)?.motion; if (!m) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${import.meta.env.BASE_URL}thumb/${look}/${m}.webp`; })));
  g.fillStyle = light ? "#fff" : "#000"; g.fillRect(0, 0, W, H);
  const text = (t: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); return g.measureText(t).width; };
  // 큰 숫자
  text(dateOf(s.start), 72, 112, `600 36px ${F}`, dim); text(s.name, W - 72, 112, `700 36px ${F}`, ink, "right");
  let size = 330; const num = (px: number) => `850 ${px}px ${N}`; g.letterSpacing = "-0.045em"; g.font = num(size); while (g.measureText(total).width > 860 && size > 120) g.font = num(size -= 4);
  const by = 160 + size * 0.74, tw = g.measureText(total).width; text(total, 62, by, num(size), ink); g.letterSpacing = "0px"; text(kg ? unit : "회", 62 + tw + 14, by, `800 60px ${F}`, dim);
  // 고리와 몸
  const RS = 1180, cy = 1010, ak = [s.id, s.mod ?? s.end, light, ...q.fill.map((v) => v.toFixed(3))].join(), art = arts.get(ak) ?? (await shot(q.fill, light, 1000, 6000, 160, { tilt: 1.02 })) ?? flat(q.fill, light, 1000); if (!arts.has(ak)) { arts.set(ak, art); if (arts.size > 4) arts.delete(arts.keys().next().value!); }
  const soft = document.createElement("canvas"); soft.width = soft.height = RS; const h = soft.getContext("2d")!; h.drawImage(art, 0, 0, RS, RS); const fade = h.createRadialGradient(RS / 2, RS / 2, RS * 0.435, RS / 2, RS / 2, RS * 0.5); fade.addColorStop(0, "#000"); fade.addColorStop(1, "transparent"); h.globalCompositeOperation = "destination-in"; h.fillStyle = fade; h.fillRect(0, 0, RS, RS);
  g.drawImage(soft, (W - RS) / 2, cy - RS / 2, RS, RS);
  try { const { figure } = await import("./live/figure.js"), [a, b] = figure(motions, look, 760, 900); g.drawImage(b, 470, 330, 608, 720); g.drawImage(a, 40, 330, 760, 900); } catch { /* 3D 를 못 쓰는 기기는 고리만 */ }
  // 지난번과 견준 셋
  const y1 = 1240; NAMES3.forEach((t, k) => { const x = 72 + k * 318, v = q.rate[k]; box(g, x, y1, 300, 128, 34, tile); box(g, x + 26, y1 + 28, 24, 24, 8, tone[k]); text(t, x + 62, y1 + 50, `650 30px ${F}`, dim); text(v === null ? "첫 기록" : `${Math.round(v * 100)}%`, x + 26, y1 + 106, v === null ? `750 40px ${F}` : num(52), ink); });
  // 종목마다 늘어 온 선
  const list = s.ex.slice(0, 12), col = list.length > 3 ? 2 : 1, rows = Math.ceil(list.length / col), y2 = 1398, gap = 16, rh = Math.min(rows <= 2 ? 205 : 150, (1830 - y2 - gap * (rows - 1)) / rows), cell = (936 - gap * (col - 1)) / col;
  list.forEach((x, i) => {
    const wide = col === 2 && list.length % 2 === 1 && i === list.length - 1, cw = wide ? 936 : cell, X = 72 + (i % col) * (cell + gap), Y = y2 + Math.floor(i / col) * (rh + gap), p = points(all.some((z) => z.id === s.id) ? all.filter((z) => z.start <= s.start) : [...all, s], x.ex).slice(-10), ph = rh * 0.86, tx = X + ph + 16, right = X + cw - 24; box(g, X, Y, cw, rh, Math.min(30, rh * 0.26), tile);
    const pic = pics[i]; if (pic) { g.save(); g.globalCompositeOperation = light ? "multiply" : "lighten"; g.drawImage(pic, X + 8, Y + (rh - ph) / 2, ph, ph); g.restore(); }
    const top = p.at(-1), val = top ? (top.kg ? `${show(top.kg)}` : `${top.reps}`) : "", fs = Math.min(38, rh * (rh > 84 ? 0.36 : 0.44)), vw = (g.font = num(fs * 1.12), g.measureText(val).width), uw = (g.font = `700 ${fs * 0.55}px ${F}`, g.measureText(top?.kg ? unit : "회").width);
    const ty = rh > 84 ? Y + rh * 0.36 : Y + rh * 0.62; let f = Math.min(30, rh * (rh > 84 ? 0.29 : 0.4)); const t = find(x.ex)?.name ?? "", room = right - tx - vw - uw - 18; g.font = `700 ${f}px ${F}`; while (g.measureText(t).width > room && f > 17) g.font = `700 ${--f}px ${F}`; text(t, tx, ty, g.font, ink);
    text(top?.kg ? unit : "회", right, ty, `700 ${fs * 0.55}px ${F}`, dim, "right"); text(val, right - uw - 5, ty, num(fs * 1.12), ink, "right");
    if (rh > 84 && p.length > 1) { const v = p.map((z) => z.one), lo = Math.min(...v), hi = Math.max(...v), a = tx + 4, b = right - 8, u = Y + rh * 0.56, d = Y + rh * 0.84, px = (n: number) => a + ((b - a) * n) / (p.length - 1), py = (z: number) => (hi === lo ? (u + d) / 2 : d - ((z - lo) / (hi - lo)) * (d - u)), c0 = tone[i % 3];
      g.lineWidth = 5; g.lineJoin = g.lineCap = "round"; g.strokeStyle = c0; g.beginPath(); v.forEach((z, n) => (n ? g.lineTo(px(n), py(z)) : g.moveTo(px(n), py(z)))); g.stroke(); g.fillStyle = c0; g.beginPath(); g.arc(px(p.length - 1), py(v.at(-1)!), 9, 0, 7); g.fill(); }
  });
  text(nick || "1RIR", W / 2, 1884, nick ? `700 30px ${F}` : `850 30px ${N}`, dim, "center");
  return c;
}
const blob = (c: HTMLCanvasElement) => new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));

/** 요일마다 반복되는 알림. 앱이 꺼져 있어도 울리도록 캘린더에 맡긴다 */
export function calendar(): string {
  const { routine, settings: { remind } } = get(), D = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], p = (n: number) => String(n).padStart(2, "0"), url = location.origin + import.meta.env.BASE_URL;
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//1RIR//KO", "CALSCALE:GREGORIAN"];
  for (const d of routine.filter((x) => x.items.length && x.dow >= 0)) {
    const t = new Date(); t.setDate(t.getDate() + ((d.dow - t.getDay() + 7) % 7)); const day = `${t.getFullYear()}${p(t.getMonth() + 1)}${p(t.getDate())}`;
    L.push("BEGIN:VEVENT", `UID:1rir-${d.id}@zoohc.github.io`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${day}T${p(remind.hour)}${p(remind.min)}00`, "DURATION:PT1H15M", `RRULE:FREQ=WEEKLY;BYDAY=${D[d.dow]}`, `SUMMARY:${d.name}`, `DESCRIPTION:${d.items.map((i) => find(i.ex)?.name).join("\\n")}\\n${url}`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT30M", `DESCRIPTION:${d.name}`, "END:VALARM", "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", `DESCRIPTION:${d.name}`, "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.flatMap((l) => { const o: string[] = []; let s = l; while (new TextEncoder().encode(s).length > 73) { let n = 24; while (new TextEncoder().encode(s.slice(0, n + 1)).length <= 72) n++; o.push(s.slice(0, n)); s = " " + s.slice(n); } return [...o, s]; }).join("\r\n") + "\r\n";
}
export async function give(b: Blob, name: string, text?: string) {
  const f = new File([b], name, { type: b.type });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], ...(text ? { text } : {}) }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
