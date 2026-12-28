# 1RIR

웜업·탑·본세트로 기록하고 매주 무게를 올리는 운동 일지. 흑백, 3D 인체, 유리.

- 앱: https://zoohc.github.io/1rir/
- 설명서: https://zoohc.github.io/1rir/guide.html

```sh
npm install
npm run dev      # 개발
npm run test     # 코치·글 불러오기 검사
npm run bake     # motion/motions.mts 를 관절 각도로 굽기
npm run build    # dist/ → gh-pages 브랜치로 배포
```

- `src/coach.ts` 다음 무게를 정하는 규칙
- `src/data.ts` 운동 목록과 루틴
- `src/engine/stage.ts` 3D 인체와 굴절 유리 셰이더
- `motion/` 운동 동작

기록은 기기에만 저장됩니다.

## 쓰인 것

3D 인체: human-muscle-rig © 2026 Robin Neubauer, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Adapted from BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/). `src/engine/rig.ts`, `algebra.ts` 는 같은 저장소의 MIT 코드입니다. 글꼴 Pretendard, Archivo (OFL).

유튜브 채널 '급진적 과부하'와 관계없는 개인용 앱입니다.
