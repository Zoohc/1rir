import { Stage } from "../src/engine/stage";
import motions from "../src/engine/motions.json";
const s = new Stage(document.querySelector("canvas")!, "/");
s.playing = false;
Object.assign(window, { stage: s, ids: Object.keys(motions), sheet: async (ids: string[], o: any = {}) => {
  await s.ready; const n = o.n ?? 280, cols = o.cols ?? 8, c = document.createElement("canvas");
  const cells = ids.flatMap((i) => (o.ss ?? [0, 1]).map((x: number) => [i, x] as const));
  c.width = n * cols; c.height = n * Math.ceil(cells.length / cols); const g = c.getContext("2d")!; g.fillStyle = o.bg ?? "#0a0a0a"; g.fillRect(0, 0, c.width, c.height);
  for (let k = 0; k < cells.length; k++) { const [id, x] = cells[k]; const im = await s.shot({ id, s: x, lit: o.lit ?? {}, w: n, h: n, yaw: o.yaw, light: o.light }); g.drawImage(im, (k % cols) * n, Math.floor(k / cols) * n); g.fillStyle = "#fff"; g.font = "15px sans-serif"; if (o.label !== false) g.fillText(id + " " + x, (k % cols) * n + 8, Math.floor(k / cols) * n + 18); }
  return c.toDataURL("image/jpeg", 0.85); } });
import { LIBRARY } from "../src/data";
import { glowEx } from "../src/ui";
Object.assign(window, { thumb: async (id: string, light: boolean) => {
  const e = LIBRARY.find((x) => x.motion === id); const c = (motions as any)[id].cam;
  const im = await s.shot({ id, s: 0.3, lit: glowEx(e), w: 480, h: 480, vh: c[3] * 0.98, light }); const o = document.createElement("canvas"); o.width = o.height = 240; const g = o.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, 240, 240); return o.toDataURL("image/webp", 0.86); } });
