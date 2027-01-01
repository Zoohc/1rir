// 맨몸 운동: 설정에 적은 몸무게 가운데 실제로 드는 만큼을 무게에 더한다.
import type { SessionEx, SetLog } from "./coach";
/** 몸무게에서 드는 비율. 푸시업은 논문들의 평균(약 64%), 나머지 맨몸은 어림하지 않고 횟수로만 본다 */
export const SHARE: Record<string, number> = { pull_up: 1, chin_up: 1, neutral_pull_up: 1, chest_dip: 1, push_up: 0.64 };
/** now: 지금 몸무게, first: 처음 적은 몸무게(적기 전의 기록에 쓴다) */
export const weight = { now: 0, first: 0, lb: false };
export const bodyNow = (ex: string) => (SHARE[ex] ?? 0) * weight.now;
/** 이 기록에서 몸이 보탠 kg */
export const bodyOf = (x: Pick<SessionEx, "ex" | "bw">) => x.bw ?? (SHARE[x.ex] ?? 0) * weight.first;
/** 더한 무게만. 몸무게까지 합쳐 적은 기록(62kg 친업)은 몸무게를 뺀다 */
export const added = (x: Pick<SessionEx, "ex" | "bw">, kg: number) => { const b = bodyOf(x); return b && kg >= b * 0.85 ? Math.max(0, Math.round((kg - b) * 2) / 2) : kg; };
export const plain = <T extends SetLog>(x: Pick<SessionEx, "ex" | "bw">, q: T): T => (q.kg && bodyOf(x) ? { ...q, kg: added(x, q.kg) } : q);
/** 몸이 보탠 것까지 합친 무게 */
export const loadOf = (x: Pick<SessionEx, "ex" | "bw">, kg: number | null) => added(x, kg ?? 0) + bodyOf(x);
