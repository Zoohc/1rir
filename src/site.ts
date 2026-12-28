// 같은 코드로 두 곳에 올린다: 내 것(1rir)과 친구 것(1rir/mate). 브라우저 저장 공간, DB, 저장 프로그램이 모두 따로다.
export const NS: string = import.meta.env?.VITE_NS ?? "1rir", WORKER: string = import.meta.env?.VITE_WORKER ?? "one-rir", MATE = NS !== "1rir";
