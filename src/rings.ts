// 달성률 고리 셋. 앱과 공유 이미지가 같은 그림을 쓴다. 관처럼 둥근 띠, 끝은 앞 띠 위에 떠서 그림자를 떨군다.
export const HUES: [string, string, string][] = [["#ff4d5e", "#ff9a62", "#ff7a5c"], ["#00b88a", "#7ff0b2", "#35d79c"], ["#4a63ff", "#8fc4ff", "#6b8dff"]];
type G = CanvasRenderingContext2D;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})`; };
const TAU = Math.PI * 2, UP = -Math.PI / 2;

/** 띠를 관처럼: 가운데는 밝고 가장자리는 어둡게 */
function tube(g: G, cx: number, cy: number, r: number, w: number, k: number) {
  const s = g.createRadialGradient(cx, cy, r - w / 2, cx, cy, r + w / 2);
  s.addColorStop(0, `rgba(0,0,0,${0.42 * k})`); s.addColorStop(0.2, `rgba(0,0,0,${0.12 * k})`); s.addColorStop(0.5, "rgba(255,255,255,0)"); s.addColorStop(0.7, `rgba(255,255,255,${0.42 * k})`); s.addColorStop(0.84, `rgba(255,255,255,${0.1 * k})`); s.addColorStop(1, `rgba(0,0,0,${0.3 * k})`); return s;
}
export function drawRings(g: G, cx: number, cy: number, R: number, v: number[], light: boolean, gap = 0.155) {
  const w = R * 0.132;
  v.forEach((p, k) => {
    const r = R - w / 2 - k * R * gap, [a, b] = HUES[k], n = Math.max(0, Math.min(1, p)), end = UP + n * TAU;
    g.save(); g.lineCap = "round"; g.lineWidth = w;
    // 홈
    g.strokeStyle = light ? mix(b, "#ffffff", 0.78) : mix(a, "#000000", 0.84); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    const dent = g.createRadialGradient(cx, cy, r - w / 2, cx, cy, r + w / 2); dent.addColorStop(0, "rgba(255,255,255,.05)"); dent.addColorStop(0.45, "rgba(0,0,0,0)"); dent.addColorStop(1, light ? "rgba(0,0,0,.10)" : "rgba(0,0,0,.6)"); g.strokeStyle = dent; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    if (n > 0) {
      const full = n >= 0.999, cap = w / 2 / r;
      let paint: string | CanvasGradient = b; if ("createConicGradient" in g) { const q = g.createConicGradient(UP - cap * 1.05, cx, cy), at = Math.min(1, (n * TAU + cap * 2) / TAU); q.addColorStop(0, a); q.addColorStop(Math.max(0.01, at * 0.999), b); if (at < 1) q.addColorStop(1, b); paint = q; }
      const body = (c: string | CanvasGradient) => { g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, r, UP, full ? UP + TAU * 0.9999 : end); g.stroke(); };
      body(paint); body(tube(g, cx, cy, r, w, light ? 0.62 : 0.85));
      // 앞으로 떠 있는 끝: 그림자는 진행 방향으로만
      const hx = cx + Math.cos(end) * r, hy = cy + Math.sin(end) * r, tx = -Math.sin(end), ty = Math.cos(end);
      if (n > 0.04) {
        g.save(); g.beginPath(); g.arc(cx, cy, r + w / 2, 0, TAU); g.arc(cx, cy, r - w / 2, 0, TAU, true); g.clip();
        g.save(); g.beginPath(); g.moveTo(hx - Math.cos(end) * w * 2, hy - Math.sin(end) * w * 2); g.lineTo(hx + Math.cos(end) * w * 2, hy + Math.sin(end) * w * 2); g.lineTo(hx + Math.cos(end) * w * 2 + tx * w * 3, hy + Math.sin(end) * w * 2 + ty * w * 3); g.lineTo(hx - Math.cos(end) * w * 2 + tx * w * 3, hy - Math.sin(end) * w * 2 + ty * w * 3); g.clip();
        const sh = g.createRadialGradient(hx + tx * w * 0.16, hy + ty * w * 0.16, w * 0.38, hx + tx * w * 0.16, hy + ty * w * 0.16, w * 0.86); sh.addColorStop(0, `rgba(0,0,0,${light ? 0.34 : 0.75})`); sh.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = sh; g.fillRect(hx - w * 2, hy - w * 2, w * 4, w * 4); g.restore();
        g.fillStyle = b; g.beginPath(); g.arc(hx, hy, w / 2 - 0.3, 0, TAU); g.fill(); g.fillStyle = tube(g, cx, cy, r, w, light ? 0.62 : 0.85); g.beginPath(); g.arc(hx, hy, w / 2, 0, TAU); g.fill(); g.restore();
        const gl = g.createRadialGradient(hx - w * 0.1, hy - w * 0.14, 0, hx - w * 0.1, hy - w * 0.14, w * 0.42); gl.addColorStop(0, "rgba(255,255,255,.55)"); gl.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gl; g.beginPath(); g.arc(hx, hy, w / 2, 0, TAU); g.fill();
      }
    }
    g.restore();
  });
}
