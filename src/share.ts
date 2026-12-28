// 공유 이미지 1080×1920. 달성률 고리 셋, 총 kg, 한 종목. 단색 바탕에 그림자 없음.
import { flat } from "./fx";
import { shot, TONE } from "./ring3d";
import { lookOf } from "./ui";
import type { Session } from "./coach";
import { bestText, dateOf, find, get, rings, show, volume } from "./store";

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
async function card(s: Session, light: boolean, tint: boolean): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!;
  const ink = light ? "#000" : "#fff", dim = light ? "#77777d" : "#8f8f95", tone = TONE, nick = get().settings.nick;
  const unit = get().settings.unit, total = Math.round(+show(volume(s))).toLocaleString("en-US"), names = s.ex.map((x) => find(x.ex)?.name ?? "").join("");
  await Promise.all([document.fonts.load(`800 100px ${N}`, "0123456789,kglb"), document.fonts.load(`700 40px ${F}`, names + s.name + nick + "종목세트횟수맨몸%0123456789" + dateOf(s.start)), document.fonts.load(`500 40px ${F}`, names + "맨몸세트" + dateOf(s.start))]).catch(() => {});
  const pics = await Promise.all(s.ex.slice(0, 13).map((x) => new Promise<HTMLImageElement | null>((ok) => { const m = find(x.ex)?.motion; if (!m) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${import.meta.env.BASE_URL}thumb/${lookOf({ theme: light ? "white" : "black", tint })}/${m}.webp`; })));
  g.fillStyle = light ? "#fff" : "#000"; g.fillRect(0, 0, W, H);
  const text = (t: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); return g.measureText(t).width; };
  // 고리, 총 kg, 퍼센트, 한 종목. 종목이 많으면 위를 줄여 자리를 준다
  const list = s.ex.slice(0, 13), n = list.length, rh = n <= 5 ? 104 : n <= 7 ? 88 : n <= 9 ? 74 : n <= 11 ? 62 : 54, S0 = n <= 5 ? 900 : n <= 7 ? 820 : n <= 9 ? 760 : 700, v = rings(s);
  const ak = [s.id, s.mod ?? s.end, light].join(), art = arts.get(ak) ?? (await shot(v, light, S0)) ?? flat(v, light, S0); if (!arts.has(ak)) { arts.set(ak, art); if (arts.size > 4) arts.delete(arts.keys().next().value!); }
  // 고리 그림의 네모난 테두리가 바탕에서 티 나지 않게 가장자리를 녹인다
  const soft = document.createElement("canvas"); soft.width = soft.height = S0; const h = soft.getContext("2d")!; h.drawImage(art, 0, 0, S0, S0); const fade = h.createRadialGradient(S0 / 2, S0 / 2, S0 * 0.435, S0 / 2, S0 / 2, S0 * 0.5); fade.addColorStop(0, "#000"); fade.addColorStop(1, "transparent"); h.globalCompositeOperation = "destination-in"; h.fillStyle = fade; h.fillRect(0, 0, S0, S0);
  const ty = 158 - S0 * 0.05; g.drawImage(soft, (W - S0) / 2, ty, S0, S0);
  text(dateOf(s.start), 90, 130, `600 38px ${F}`, dim); text(s.name, W - 90, 130, `700 38px ${F}`, ink, "right");
  const by = ty + S0 * 0.93; let size = 190; const num = (px: number) => `850 ${px}px ${N}`; g.font = num(size); while (g.measureText(total).width > 760 && size > 80) g.font = num(size -= 4);
  const tw = g.measureText(total).width, uw = (g.font = `700 54px ${F}`, g.measureText(unit).width), x0 = (W - tw - uw - 16) / 2, ny = by + size * 0.78; text(total, x0, ny, num(size), ink); text(unit, x0 + tw + 16, ny, `700 54px ${F}`, dim);
  const ly = ny + 88; ["종목", "세트", "횟수"].forEach((t, k) => { const x = W / 2 + (k - 1) * 262, p = `${Math.round(v[k] * 100)}%`; g.font = `700 36px ${F}`; const a = g.measureText(p).width; g.font = `600 36px ${F}`; const b = g.measureText(t).width, w = 36 + b + 12 + a, q = x - w / 2; g.fillStyle = tone[k]; g.beginPath(); g.roundRect(q, ly - 25, 22, 22, 7); g.fill(); text(t, q + 36, ly, `600 36px ${F}`, dim); text(p, q + 48 + b, ly, `700 36px ${F}`, ink); });
  const top = ly + 46, fs = Math.min(46, rh * 0.46), y0 = top + Math.max(0, (1800 - top - n * rh) / 2);
  list.forEach((q, i) => {
    const y = y0 + rh * (i + 0.5) + fs * 0.36, w = text(bestText(q), W - 90, y, `600 ${fs * 0.9}px ${F}`, dim, "right"), t = find(q.ex)?.name ?? "", ph = Math.min(98, rh * 0.96), tx = 90 + ph + 22, pic = pics[i]; let f = fs;
    if (pic) g.drawImage(pic, 84, y0 + rh * (i + 0.5) - ph / 2, ph, ph);
    g.font = `700 ${f}px ${F}`; while (g.measureText(t).width > W - 120 - tx - w && f > 20) g.font = `700 ${--f}px ${F}`; text(t, tx, y, g.font, ink);
  });
  text(nick || "1RIR", W / 2, 1862, nick ? `700 32px ${F}` : `800 32px ${N}`, dim, "center");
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
