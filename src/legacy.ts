// 다른 앱과 메모에서 가져오기. 짐워크 공유 글, "벤치 60kg 5회 3세트" 같은 손메모, 그 둘이 든 zip.
// 가져온 것도 기록으로 다 보인다. RIR 이 없으므로 ref 로 표시해 코치의 시작 무게를 잡는 데만 쓰고 진행 판단에는 쓰지 않는다.
import { type Session, type SetLog } from "./coach";

/** 이름 → 종목. 위에서부터 먼저 맞는 것. 공백과 괄호는 지우고 본다 */
const NAMES: [RegExp, string][] = [
  [/jm프레스/, "jm_press"], [/클로즈그립벤치/, "close_grip_bench"], [/(스미스.*인클라인|인클라인벤치스미스|인클라인.*스미스)/, "smith_incline"], [/(덤벨인클라인벤치|인클라인덤벨프레스)/, "incline_db_press"], [/인클라인덤벨플라이/, "incline_db_fly"], [/인클라인덤벨로우|서포티드덤벨로우/, "incline_db_row"], [/인클라인벤치/, "incline_bench"],
  [/(스미스.*(벤치|밴치)|벤치.*스미스)/, "smith_bench"], [/덤벨(벤치|프레스)/, "db_bench"], [/체스트프레스머신|해머체스트/, "machine_press"], [/덤벨플라이/, "db_fly"], [/리버스펙덱|리어델트플라이/, "rear_fly"], [/펙덱/, "pec_deck"], [/^벤치(프레스)?(빈봉)?$/, "bench_press"], [/푸[쉬시]업|팔굽혀/, "push_up"], [/딥스/, "chest_dip"],
  [/원암랫풀/, "one_arm_pulldown"], [/랫풀다운/, "wide_pulldown"], [/(풀업|턱걸이).*뉴트럴|뉴트럴.*풀업/, "neutral_pull_up"], [/풀업|턱걸이/, "pull_up"], [/친업/, "chin_up"], [/케이블암풀다운|스트레이트암/, "straight_pulldown"], [/케이[블플]로우/, "cable_row"], [/시티드로우머신/, "machine_row"], [/티바로우/, "tbar_row"], [/바벨로우/, "barbell_row"],
  [/덤벨숄더프레스|^숄더프레스/, "db_ohp"], [/^오버헤드프레스|밀리터리/, "military_press"], [/(사레레|레터럴).*케이블|케이블.*(사레레|레터럴)/, "cable_lateral"], [/사레레|레터럴/, "db_lateral"], [/프론트레이즈/, "front_raise"], [/페이스풀/, "face_pull"],
  [/크로스바디/, "cross_hammer"], [/해머컬/, "hammer_curl"], [/프리처/, "preacher_curl"], [/컨센트레이션/, "concentration_curl"], [/바벨(바이셉)?컬/, "barbell_curl"], [/덤벨컬/, "db_curl"], [/리스트컬/, "db_wrist_curl"], [/이두컬/, "db_curl"], [/컬머신/, "machine_preacher"],
  [/원암케이블푸[쉬시]다운/, "one_arm_pushdown"], [/로프/, "rope_pushdown"], [/푸[쉬시]다운|케이블트라이셉스/, "pushdown"], [/라잉트라이셉스|스컬/, "skull_crusher"], [/오버헤드(익스텐션|트라이셉스)/, "db_overhead_two"],
  [/스미스.*데드/, "smith_deadlift"], [/루마니안/, "rdl"], [/데드리프트/, "deadlift"], [/맨몸스쿼트/, "air_squat"], [/핵스쿼트|머신스쿼트/, "hack_squat"], [/스미스.*스쿼트|스쿼트스미스/, "smith_squat"], [/스쿼트/, "back_squat"], [/레그프레스/, "leg_press"], [/레그익스텐션/, "leg_extension"], [/리버스레그컬/, "reverse_leg_curl"], [/(라잉햄|라잉레그)/, "lying_curl"], [/시티드(햄|레그컬)/, "seated_curl"], [/레그컬/, "seated_curl"],
  [/사이드크런치/, "side_crunch"], [/크런치/, "crunch"], [/싯업/, "sit_up"],
];
/** 앱 종목 id. "+"는 앞 종목에 이어짐("개당 14kg"), null 은 모르는 이름 */
export const nameToId = (raw: string): string | null => {
  const n = raw.normalize("NFC").replace(/웜업|맨몸(?!\s*스쿼트)|봉\s*제외|개당|왼\s*\/?\s*오|\s각$|\?/g, "").replace(/[\s()/·]/g, "").toLowerCase();
  return !n ? "+" : (NAMES.find(([r]) => r.test(n))?.[1] ?? null);
};

export interface Doc { name: string; text: string }
export interface Found { sessions: Session[]; unknown: Record<string, number>; skipped: string[] }
const JUNK = /기대치|수입|지출|꿈/;

/** 웜업·탑·본 나누기: 가장 무거운 첫 세트가 탑, 그보다 앞의 가벼운 것은 웜업 */
const label = (q: { kg: number; reps: number }[]): SetLog[] => {
  const top = Math.max(...q.map((x) => x.kg)), at = q.findIndex((x) => x.kg === top);
  return q.map((x, i) => ({ kind: i < at ? "w" : i === at ? "t" : "m", kg: x.kg, reps: x.reps, rir: 1, done: true, lo: 0, hi: 0 }));
};
/** make: 모르는 종목이 나오면 새로 만들어 id 를 돌려준다 (짐워크 형식에서만) */
export function readDocs(docs: Doc[], make?: (name: string) => string): Found {
  const out: Session[] = [], unknown: Record<string, number> = {}, skipped: string[] = [], seen = new Set<string>();
  for (const d of docs) {
    const gym = /#짐워크|kg x \d+회/.test(d.text.normalize("NFC")), file = d.name.normalize("NFC").split("/").pop()!, text = d.text.normalize("NFC").replace(/\r/g, "");
    const inText = text.match(/\]\s*(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/), inName = file.match(/^(\d{3,4})[.\-]\s*(\d{1,2})[.\-]\s*(\d{1,2})/), m = inText ?? inName;
    if (JUNK.test(file) || !m) { skipped.push(file); continue; }
    const y = +m[1] < 1000 ? 2026 : +m[1], start = new Date(y, +m[2] - 1, +m[3], 12).getTime(), dur = text.match(/^(?:(\d+)시간\s*)?(?:(\d+)분)$/m), mins = dur ? +(dur[1] ?? 0) * 60 + +(dur[2] ?? 0) : 60;
    const ex = new Map<string, { kg: number; reps: number }[]>(); let id = "", kg: number | null = null;
    for (const raw of text.split("\n")) {
      const odd = raw.match(/\((\d+)\s*세트는\s*(\d+)\s*회\)/), l = raw.trim().replace(/^\/\/\s*/, "").replace(/\((?=[^)]*(?:세트|시간))[^)]*\)/g, "").trim(); if (!l) continue;
      if (/^[[#*]|^총|^칼로리|러닝|천국|\d시|분/.test(l)) { id = ""; continue; }
      const g = l.match(/^(?:(\d+(?:\.\d+)?)\s*kg\s*x\s*)?(\d+)\s*회$/); // 짐워크 한 세트
      const body = l.search(/\d|빈봉/), head = (body < 0 ? l : l.slice(0, body)).replace(/[(~\-]\s*$/, "").trim(), rest = body < 0 ? "" : l.slice(body);
      if (!g && head) { const k = nameToId(head); kg = null; if (k === null) { if (gym && !rest && make) { id = make(head); continue; } unknown[head] = (unknown[head] ?? 0) + 1; if (rest || gym) id = ""; continue; } if (k !== "+") id = k; }
      if (!id || !rest) continue;
      let w: number | null = kg; const plates = rest.match(/(\d+(?:\.\d+)?)\s*kg\s*원판\s*(\d+)\s*개/), kgs = [...rest.matchAll(/(\d+(?:\.\d+)?)\s*(?:~\s*(\d+(?:\.\d+)?)\s*)?kg/g)][0];
      if (plates) w = +plates[1] * +plates[2]; else if (kgs) w = +(kgs[2] ?? kgs[1]); else if (/^빈봉/.test(rest)) w = 20;
      if (g) w = g[1] ? +g[1] : 0; kg = w;
      const reps = [...rest.matchAll(/(\d+)\s*회/g)].at(-1) ?? (kgs ? undefined : rest.match(/^(\d+)\s*(?:개|$)/) ?? undefined), n = rest.match(/(\d+)\s*세트/);
      if (!reps) continue;
      const r = +reps[1], c = Math.min(12, n ? +n[1] : 1); if (r < 1 || r > 300) continue;
      const list = ex.get(id) ?? []; for (let i = 0; i < c; i++) list.push({ kg: w ?? 0, reps: odd && i >= c - +odd[1] ? +odd[2] : r }); ex.set(id, list);
    }
    if (!ex.size) { skipped.push(file); continue; }
    const key = start + [...ex].map(([k, v]) => k + v.map((q) => q.kg + "x" + q.reps)).join(); if (seen.has(key)) continue; seen.add(key);
    const title = text.match(/^\[(.+?)(?:\s*-\s*Day\s*\d+)?\]/m)?.[1].replace(/\s*\(.*\)/, "").slice(0, 12) ?? "메모";
    out.push({ id: "ref" + start.toString(36) + out.length, day: "", name: title, start, end: start + Math.max(1, mins) * 6e4, cond: 3, sore: [], ref: true, ex: [...ex].map(([k, v], i) => ({ uid: `${k}_${start.toString(36)}${i}`, ex: k, sets: label(v) })) });
  }
  return { sessions: out.sort((a, b) => a.start - b.start), unknown, skipped };
}

/** 브라우저와 Node 어디서나 zip 풀기 */
export async function unzip(buf: ArrayBuffer): Promise<Doc[]> {
  const v = new DataView(buf), u = new Uint8Array(buf), out: Doc[] = []; let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw Error("zip");
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + n));
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (!/\.(md|txt)$/i.test(name) || /__MACOSX|\/\._/.test(name)) continue;
    const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = u.slice(s, s + size);
    const data = how === 8 ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer() : raw;
    out.push({ name, text: new TextDecoder().decode(data) });
  }
  return out;
}
