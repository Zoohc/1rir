// 서버 없이 저장: 이 기기(localStorage + IndexedDB 사본) → 맥이면 고른 폴더에 파일로 자동 저장.
//   1RIR.json      전체 데이터. 다른 기기에서 불러오면 그대로 이어진다
//   기록/*.md      하루에 하나. 앱이 없어도 읽을 수 있고, 붙여넣으면 다시 기록이 된다
//   백업/*.json    날마다 하나, 최근 14개
// 폴더에 들어온 다른 json·txt·md·zip(예: 아이폰에서 저장한 파일)은 읽어서 합친다.
import { NS, WORKER } from "./site";
import { useSyncExternalStore } from "react";
import * as S from "./store";
import { unzip } from "./legacy";
import { unpack } from "./pack";

type Dir = FileSystemDirectoryHandle & { values(): AsyncIterable<FileSystemHandle>; queryPermission(o: object): Promise<string>; requestPermission(o: object): Promise<string> };
const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(NS, 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> => { const d = await db(); return new Promise((ok, no) => { const q = f(d.transaction("kv", mode).objectStore("kv")); q.onsuccess = () => { ok(q.result as T); d.close(); }; q.onerror = () => { no(q.error); d.close(); }; }); };
const read = <T,>(k: string) => kv<T | undefined>("readonly", (s) => s.get(k)), write = (k: string, v: unknown) => kv("readwrite", (s) => s.put(v, k));

export type Disk = { at: "none" | "ask" | "on" | "busy" | "err"; name?: string };
let disk: Disk = { at: "none" }, dir: Dir | null = null; const subs = new Set<() => void>();
const say = (d: Disk) => { disk = d; subs.forEach((f) => f()); };
export const useDisk = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => disk);
export const canFolder = typeof window !== "undefined" && "showDirectoryPicker" in window;
const RW = { mode: "readwrite" };

const put = async (d: FileSystemDirectoryHandle, name: string, text: string) => { const w = await (await d.getFileHandle(name, { create: true })).createWritable(); await w.write(text); await w.close(); };
const stamp = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
type Sigs = Record<string, { file: string; sig: string }>;
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; };

/** 폴더의 파일을 읽어 합친다. 바뀐 것만 */
async function pull() {
  const seen = (await read<Record<string, number>>("seen")) ?? {}; let n = 0;
  for await (const h of dir!.values()) {
    if (h.kind !== "file" || !/\.(json|txt|md|zip)$/i.test(h.name) || h.name.startsWith(".")) continue;
    const f = await (h as FileSystemFileHandle).getFile(); if (seen[h.name] === f.lastModified) continue;
    try { n += await take([f]); seen[h.name] = f.lastModified; } catch { /* 못 읽는 파일은 그대로 둔다 */ }
  }
  await write("seen", seen); return n;
}
async function push() {
  const st = S.get(), all = JSON.stringify(st), sigs = (await read<Sigs>("sigs")) ?? {}, rec = await dir!.getDirectoryHandle("기록", { create: true });
  await put(dir!, "1RIR.json", all); const own = await (await dir!.getFileHandle("1RIR.json")).getFile(), seen = (await read<Record<string, number>>("seen")) ?? {}; seen["1RIR.json"] = own.lastModified; await write("seen", seen);
  const used = new Set(Object.values(sigs).map((x) => x.file));
  for (const s of [...st.sessions].sort((a, b) => a.start - b.start)) {
    const text = S.toText(s) + "\n", sig = hash(text), old = sigs[s.id]; if (old?.sig === sig) continue;
    const base = `${S.dateOf(s.start).replace(/\.(\d)(?=\D)/g, ".0$1").replace(/ (.)$/, " ($1)")} ${s.name}`.replace(/[\\/:*?"<>|]/g, " ").trim(); let file = `${base}.md`;
    if (old?.file !== file) { for (let k = 2; used.has(file); k++) file = `${base} ${k}.md`; if (old) { await rec.removeEntry(old.file).catch(() => {}); used.delete(old.file); } }
    await put(rec, file, text); used.add(file); sigs[s.id] = { file, sig };
  }
  for (const id of Object.keys(sigs)) if (!st.sessions.some((s) => s.id === id)) { await rec.removeEntry(sigs[id].file).catch(() => {}); delete sigs[id]; }
  await write("sigs", sigs);
  const day = `${stamp(Date.now())}.json`, bak = (await dir!.getDirectoryHandle("백업", { create: true })) as Dir; await put(bak, day, all);
  const names: string[] = []; for await (const h of bak.values()) if (/^\d{4}-\d\d-\d\d\.json$/.test(h.name)) names.push(h.name); for (const n of names.sort().slice(0, -14)) await bak.removeEntry(n).catch(() => {});
}
let run: Promise<void> = Promise.resolve();
const sync = (both: boolean) => (run = run.then(async () => {
  if (!dir) return; say({ at: "busy", name: dir.name });
  try { await navigator.locks.request(`${NS}-disk`, async () => { if (both) await pull(); await push(); }); say({ at: "on", name: dir!.name }); }
  catch (e) { say({ at: (e as Error).name === "NotAllowedError" ? "ask" : "err", name: dir!.name }); }
}));
/** 폴더 고르기. 이미 1RIR 파일이 있으면 합친다 */
export async function connect() {
  try { dir = (await (window as unknown as { showDirectoryPicker(o: object): Promise<Dir> }).showDirectoryPicker({ id: WORKER, ...RW })); } catch { return false; }
  await write("dir", dir); await write("sigs", {}); await write("seen", {}); await sync(true); return disk.at === "on";
}
export async function resume() { if (!dir) return connect(); if ((await dir.requestPermission(RW)) === "granted") { await sync(true); return true; } return false; }

/** 로그아웃: 이 기기의 사본과 폴더 연결을 지운다. 폴더 안의 파일은 그대로 남는다 */
export async function clear() { dir = null; await run.catch(() => {}); for (const k of ["dir", "sigs", "seen", "state"]) await write(k, null); say({ at: "none" }); }

/** 복사한 기록 꾸러미. 꾸러미가 아니면 -1 */
export async function takeText(t: string): Promise<number> { const ss = await unpack(t); return ss ? S.absorb({ v: 1, sessions: ss }) : -1; }
/** 파일에서 가져오기. 늘어난 기록 수 */
export async function take(files: File[]): Promise<number> {
  let n = 0;
  for (const f of files) {
    if (/\.json$/i.test(f.name)) { n += S.absorb(JSON.parse(await f.text())); continue; }
    if (/\.txt$/i.test(f.name)) { const k = await takeText(await f.text()); if (k >= 0) { n += k; continue; } }
    const docs = /\.zip$/i.test(f.name) ? await unzip(await f.arrayBuffer()) : [{ name: f.name, text: await f.text() }], i = S.readAny(docs); if (i.sessions.length) S.merge(i); n += i.sessions.length;
  }
  return n;
}
/** 앱을 켤 때 한 번 */
export async function boot() {
  if (S.isCut()) { let all; try { const j = await read<string>("state"); if (j) all = JSON.parse(j).sessions; } catch { /* 사본 없음 */ } S.fill(all); }
  try { if (!S.get().sessions.length && !S.get().active) { const j = await read<string>("state"); if (j) { const s = JSON.parse(j); if (s.sessions?.length || s.active) S.set(() => s); } } } catch { /* 사본 없음 */ }
  let t = 0, last = S.get(); const later = () => { if (S.get() === last) return; last = S.get(); clearTimeout(t); t = window.setTimeout(() => { write("state", JSON.stringify(S.get())).catch(() => {}); if (disk.at === "on" || disk.at === "err" || disk.at === "busy") sync(false); }, 900); };
  S.watch(later);
  if (!canFolder) return;
  try { dir = (await read<Dir>("dir")) ?? null; if (!dir) return; if ((await dir.queryPermission(RW)) === "granted") await sync(true); else say({ at: "ask", name: dir.name }); } catch { dir = null; }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && disk.at === "on") sync(true); });
}
