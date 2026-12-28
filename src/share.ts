// 공유 이미지 1080×1920. 위 가운데 총 kg, 그 아래 자극된 몸, 부위, 운동.
import { BIAS, PARTS } from "./data";
import type { Session } from "./coach";
import { find, hardSets, parts, show, volume, get, dateOf } from "./store";
import { glowOf, stage } from "./ui";

const F = '"Pretendard Variable", -apple-system, sans-serif', N = '"Archivo Variable", "Pretendard Variable", sans-serif';
export async function card(s: Session, light: boolean): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!;
  const ink = light ? "#0a0a0a" : "#fff", dim = light ? "rgba(0,0,0,.5)" : "rgba(255,255,255,.55)", line = light ? "rgba(0,0,0,.14)" : "rgba(255,255,255,.18)";
  const unit = get().settings.unit, total = Math.round(+show(volume(s))).toLocaleString("en-US");
  const names = s.ex.map((x) => find(x.ex)?.name ?? "").join("");
  await Promise.all([document.fonts.load(`800 100px ${N}`, "0123456789,kg"), document.fonts.load(`700 40px ${F}`, names + s.name + Object.values(PARTS).join("") + "세트이완수축고르게분" + dateOf(s.start)), document.fonts.load(`500 40px ${F}`, names)]).catch(() => {});
  const bg = g.createRadialGradient(W / 2, 860, 60, W / 2, 860, 1150);
  if (light) { bg.addColorStop(0, "#fff"); bg.addColorStop(1, "#cfd0d3"); } else { bg.addColorStop(0, "#3a3a3d"); bg.addColorStop(0.55, "#111112"); bg.addColorStop(1, "#000"); }
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // 총 중량
  g.textAlign = "center"; g.fillStyle = dim; g.font = `600 36px ${F}`; g.fillText(`${dateOf(s.start)}   ${s.name}`, W / 2, 168);
  g.fillStyle = ink; let size = 250;
  const stretch = (px: number) => { g.font = `800 expanded ${px}px ${N}`; };
  stretch(size); while (g.measureText(total).width > 850 && size > 80) stretch(size -= 4);
  const tw = g.measureText(total).width; g.fillText(total, W / 2 - 34, 400); g.textAlign = "left"; stretch(54); g.fillText(unit, W / 2 - 34 + tw / 2 + 14, 400);
  // 몸
  const h = hardSets([s]), most = Math.max(1, ...Object.values(h)), lit = glowOf(Object.fromEntries(Object.entries(h).map(([p, n]) => [p, 0.35 + 0.65 * (n / most)])));
  const [a, b] = [await stage.shot({ lit, w: 760, h: 900, yaw: 16, pitch: 3, y: 0.88, vh: 1.9, light }), await stage.shot({ lit, w: 760, h: 900, yaw: 196, pitch: 3, y: 0.88, vh: 1.9, light })];
  g.drawImage(b, 370, 440); g.drawImage(a, -50, 440);
  // 부위: 세트 수와 자극 구간
  const list = Object.entries(h).sort((x, y) => y[1] - x[1]).slice(0, 4), cw = (W - 120) / list.length;
  list.forEach(([p, n], i) => {
    const x = 60 + cw * i, bias: Record<string, number> = {};
    for (const q of s.ex) { const e = find(q.ex); if (e && (parts(e)[p] ?? 0) >= 0.75) bias[e.bias] = (bias[e.bias] ?? 0) + q.sets.filter((z) => z.kind !== "w").length; }
    const top = (Object.entries(bias).sort((m, k) => k[1] - m[1])[0]?.[0] ?? "mid") as keyof typeof BIAS;
    g.textAlign = "left"; g.fillStyle = line; g.fillRect(x, 1388, cw - 24, 4); g.fillStyle = ink; g.fillRect(x, 1388, (cw - 24) * (n / most), 4);
    g.font = `700 34px ${F}`; g.fillText(PARTS[p], x, 1440); g.fillStyle = dim; g.font = `500 28px ${F}`; g.fillText(`${n}세트${Object.keys(bias).length ? ", " + BIAS[top] : ""}`, x, 1480);
  });
  // 운동
  const ex = s.ex.slice(0, 8), rows = Math.ceil(ex.length / (ex.length > 4 ? 2 : 1)), two = ex.length > 4, rh = Math.min(68, 280 / Math.max(rows, 1));
  ex.forEach((q, i) => {
    const col = two ? Math.floor(i / rows) : 0, r = i % rows, w = two ? 460 : 960, x = 60 + col * 500, y = 1566 + r * rh, e = find(q.ex);
    const best = Math.max(0, ...q.sets.filter((z) => z.kind !== "w").map((z) => z.kg ?? 0)), n = q.sets.filter((z) => z.kind !== "w").length, right = `${best ? show(best) + unit : "맨몸"} ${n}세트`;
    g.textAlign = "right"; g.fillStyle = dim; g.font = `600 27px ${F}`; g.fillText(right, x + w, y); const rw = g.measureText(right).width;
    g.textAlign = "left"; g.fillStyle = ink; let fs = 30; g.font = `600 ${fs}px ${F}`; const t = e?.name ?? ""; while (g.measureText(t).width > w - rw - 18 && fs > 18) g.font = `600 ${--fs}px ${F}`; g.fillText(t, x, y);
  });
  g.fillStyle = ink; stretch(34); g.textAlign = "left"; g.fillText("1RIR", 60, 1862);
  g.textAlign = "right"; g.fillStyle = dim; g.font = `600 28px ${F}`; g.fillText([get().settings.nick, s.end ? `${Math.max(1, Math.round((s.end - s.start) / 6e4))}분` : ""].filter(Boolean).join("  "), W - 60, 1862);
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
