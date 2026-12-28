// 공유 이미지 1080×1920. 달성률 고리 셋, 총 kg, 한 종목. 단색 바탕에 그림자 없음.
import type { Session } from "./coach";
import { bestText, dateOf, find, get, rings, show, volume } from "./store";

const F = '"Pretendard Variable", -apple-system, sans-serif', N = '"Archivo Variable", "Pretendard Variable", sans-serif';
/** 고리 셋의 색: 바깥부터 */
const TONE = { black: ["#ffffff", "#9b9ba1", "#5b5b61"], white: ["#000000", "#7d7d83", "#b9b9bf"] };
export async function card(s: Session, light: boolean): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!;
  const ink = light ? "#000" : "#fff", dim = light ? "#77777d" : "#8f8f95", tone = light ? TONE.white : TONE.black, track = light ? "#eeeef0" : "#1c1c1f", nick = get().settings.nick;
  const unit = get().settings.unit, total = Math.round(+show(volume(s))).toLocaleString("en-US"), names = s.ex.map((x) => find(x.ex)?.name ?? "").join("");
  await Promise.all([document.fonts.load(`800 100px ${N}`, "0123456789,kglb"), document.fonts.load(`700 40px ${F}`, names + s.name + nick + "종목세트횟수맨몸%0123456789" + dateOf(s.start)), document.fonts.load(`500 40px ${F}`, names + "맨몸세트" + dateOf(s.start))]).catch(() => {});
  const pics = await Promise.all(s.ex.slice(0, 12).map((x) => new Promise<HTMLImageElement | null>((ok) => { const m = find(x.ex)?.motion; if (!m) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${import.meta.env.BASE_URL}thumb/${light ? "white" : "black"}/${m}.webp`; })));
  g.fillStyle = light ? "#fff" : "#000"; g.fillRect(0, 0, W, H);
  const text = (t: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); return g.measureText(t).width; };
  // 종목이 많으면 고리를 줄여 목록에 자리를 준다
  const list = s.ex.slice(0, 12), n = list.length, rh = n <= 5 ? 112 : n <= 6 ? 96 : n <= 8 ? 82 : n <= 10 ? 68 : 58, R = n <= 6 ? 370 : n <= 8 ? 340 : 320, lw = R * 0.108, cy = 210 + R + lw / 2, v = rings(s);
  text(dateOf(s.start), 90, 130, `600 38px ${F}`, dim); text(s.name, W - 90, 130, `700 38px ${F}`, ink, "right");
  g.lineCap = "round"; g.lineWidth = lw;
  v.forEach((p, k) => { const r = R - k * lw * 1.24; g.strokeStyle = track; g.beginPath(); g.arc(W / 2, cy, r, 0, Math.PI * 2); g.stroke(); if (p > 0) { g.strokeStyle = tone[k]; g.beginPath(); g.arc(W / 2, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p) * Math.PI * 2); g.stroke(); } });
  const room = (R - 2.9 * lw) * 1.56; let size = 150; const num = (px: number) => `800 ${px}px ${N}`;
  g.font = num(size); while (g.measureText(total).width > room && size > 60) g.font = num(size -= 2);
  text(total, W / 2, cy + size * 0.33, num(size), ink, "center"); text(unit, W / 2, cy + size * 0.33 + 62, `700 42px ${F}`, dim, "center");
  // 고리 이름과 퍼센트
  const ly = cy + R + lw / 2 + 84; ["종목", "세트", "횟수"].forEach((t, k) => { const x = W / 2 + (k - 1) * 260, p = `${Math.round(v[k] * 100)}%`; g.font = `700 36px ${F}`; const a = g.measureText(p).width; g.font = `600 36px ${F}`; const b = g.measureText(t).width, w = 34 + b + 12 + a, x0 = x - w / 2; g.fillStyle = tone[k]; g.beginPath(); g.arc(x0 + 11, ly - 13, 11, 0, 7); g.fill(); text(t, x0 + 34, ly, `600 36px ${F}`, dim); text(p, x0 + 46 + b, ly, `700 36px ${F}`, ink); });
  // 한 종목
  const top = ly + 60, fs = Math.min(50, rh * 0.46), y0 = top + (1800 - top - n * rh) / 2;
  list.forEach((q, i) => {
    const y = y0 + rh * (i + 0.5) + fs * 0.36, w = text(bestText(q), W - 90, y, `600 ${fs * 0.9}px ${F}`, dim, "right"); let f = fs; const t = find(q.ex)?.name ?? "", ph = Math.min(104, rh * 0.96), tx = 90 + ph + 22;
    const pic = pics[i]; if (pic) g.drawImage(pic, 84, y0 + rh * (i + 0.5) - ph / 2, ph, ph);
    g.font = `700 ${f}px ${F}`; while (g.measureText(t).width > W - 120 - tx - w && f > 20) g.font = `700 ${--f}px ${F}`; text(t, tx, y, g.font, ink);
  });
  text(nick || "1RIR", W / 2, 1862, nick ? `700 32px ${F}` : `800 32px ${N}`, dim, "center");
  return c;
}
export const blob = (c: HTMLCanvasElement) => new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));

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
