# 1RIR

웜업·탑·본세트로 기록하고 매주 무게를 올리는 운동 일지. 흑백, 한 화면에 하나.

- 앱: https://zoohc.github.io/1rir/
- 설명서: https://zoohc.github.io/1rir/guide.html

```sh
npm install
npm run dev      # 개발
npm run test     # 코치·글 불러오기 검사
npm run build    # dist/ → gh-pages 브랜치로 배포
```

- `src/coach.ts` 다음 무게를 정하는 규칙
- `src/data.ts` 운동 목록과 루틴
- `src/share.ts` 공유 이미지
- `src/live/` 실시간 3D 사람(워커에서 그림). `motion/bake.py` 는 구도와 정지 그림을 굽는다

기록은 기기에만 저장됩니다.

## 쓰인 것

몸은 MakeHuman(CC0)의 데이터로 `motion/body.py` 가 빚고, 근육 윤곽은 `src/live/body.js` 에 있습니다. 운동 동작은 [free-exercise-3d](https://github.com/webmatehq/free-exercise-3d) (CC0). 흑백으로 다시 그렸고, 거기 없는 9개는 `src/live/ex_1rir.js` 에서 만들었습니다. 글꼴 Pretendard, Archivo (OFL).

유튜브 채널 '급진적 과부하'와 관계없는 개인용 앱입니다.

## 저장

`src/cloud.ts` 가 주인의 Cloudflare D1(`worker/`)과 맞추고, `src/disk.ts` 가 localStorage 와 IndexedDB 에 저장하고, 맥 크롬에서 폴더를 고르면 `1RIR.json`, `기록/*.md`, `백업/*.json` 으로 자동 저장합니다. `src/legacy.ts` 는 짐워크 공유 글과 손메모를 읽고, `npx tsx tools/analyze.mts 기록.zip` 은 그 기록을 분석합니다. 개인 기록은 저장소에 넣지 않습니다.
