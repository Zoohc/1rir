export type Load = "barbell" | "dumbbell" | "machine" | "cable" | "body";
export interface Exercise {
  id: string; name: string; motion?: string; main: string;
  /** 근육 묶음 → 기여도. 0.5 이상이면 주간 세트에 1, 아니면 0.5 로 센다 */
  muscles: Record<string, number>;
  kind: "compound" | "iso"; load: Load;
  /** 적은 kg 에 곱할 수: 덤벨 두 개·한 팔씩 = 2 */
  mult: number; step: number; bias: "stretch" | "mid" | "short"; cues: string[]; custom?: boolean;
}
const K = (id: string, name: string, main: string, muscles: Exercise["muscles"], kind: Exercise["kind"], load: Load, mult: number, step: number, bias: Exercise["bias"], cues: string[]): Exercise => ({ id, name, motion: id, main, muscles, kind, load, mult, step: step === 2.5 ? 5 : step, bias, cues }); // 원판은 5kg 단위로
const C = "compound", I = "iso";

export const LIBRARY: Exercise[] = [
  K("machine_press", "해머 체스트 프레스", "chest", { chest: 1, triceps: 0.45, deltoid_anterior: 0.5 }, C, "machine", 1, 5, "short", ["날개뼈 모아 패드에 고정", "손잡이는 가슴 중앙 높이", "끝에서 가슴을 짜기"]),
  K("bench_press", "벤치 프레스", "chest", { chest: 1, triceps: 0.5, deltoid_anterior: 0.5 }, C, "barbell", 1, 2.5, "stretch", ["날개뼈 모으고 가슴 들기", "바를 가슴 아래쪽까지", "발로 바닥 밀기"]),
  K("incline_db_press", "인클라인 덤벨 프레스", "chest", { pectoralis_major_clavicular: 1, chest: 0.7, deltoid_anterior: 0.6, triceps: 0.4 }, C, "dumbbell", 2, 2, "stretch", ["등받이 30도", "덤벨을 가슴 옆까지 깊게", "위에서 부딪히지 않기"]),
  K("incline_db_fly", "인클라인 덤벨 플라이", "chest", { pectoralis_major_clavicular: 1, chest: 0.85, deltoid_anterior: 0.3 }, I, "dumbbell", 2, 1, "stretch", ["등받이 30도", "벌릴 때 팔꿈치 살짝 굽히기", "모을 때 팔 펴기"]),
  K("pec_deck", "펙덱 플라이", "chest", { chest: 1, deltoid_anterior: 0.3 }, I, "machine", 1, 5, "short", ["손잡이는 가슴 높이", "가슴으로 팔을 모으기", "끝까지 벌렸다가"]),
  K("push_up", "푸시업", "chest", { chest: 1, triceps: 0.5, deltoid_anterior: 0.4, serratus: 0.3 }, C, "body", 1, 2.5, "stretch", ["몸은 일직선", "가슴이 바닥에 닿기 직전까지"]),

  K("one_arm_pulldown", "원암 랫 풀다운", "lats", { lats: 1, biceps: 0.4, teres_major: 0.5 }, C, "cable", 2, 2.5, "stretch", ["올릴 때 몸통을 반대로 기울이기", "팔꿈치를 옆구리로", "당길 때 같은 쪽으로 살짝"]),
  K("neutral_pulldown", "뉴트럴 그립 랫 풀다운", "lats", { lats: 1, biceps: 0.45, teres_major: 0.5, upper_back: 0.3 }, C, "cable", 1, 5, "stretch", ["위에서 끝까지 늘리기", "팔꿈치를 아래로", "윗가슴까지 당기기"]),
  K("wide_pulldown", "와이드 랫 풀다운", "lats", { lats: 1, upper_back: 0.45, biceps: 0.4 }, C, "cable", 1, 5, "mid", ["어깨보다 넓게 잡기", "쇄골까지 당기기", "천천히 올리기"]),
  K("pull_up", "풀업", "lats", { lats: 1, upper_back: 0.45, biceps: 0.5 }, C, "body", 1, 2.5, "stretch", ["매달려 끝까지 늘리기", "가슴을 바로", "반동 없이"]),
  K("straight_pulldown", "스트레이트 암 풀다운", "lats", { lats: 1, teres_major: 0.6, triceps_long: 0.3 }, I, "cable", 1, 2.5, "mid", ["상체를 살짝 숙이기", "팔은 거의 편 채로", "허벅지까지 끌어내리기"]),
  K("tbar_row", "체스트 서포티드 티바 로우", "upper_back", { upper_back: 1, trapezius_middle: 1, trapezius_lower: 0.6, lats: 0.6, deltoid_posterior: 0.5, biceps: 0.4 }, C, "machine", 1, 5, "stretch", ["가슴을 패드에 붙이기", "아래에서 날개뼈까지 늘리기", "날개뼈를 척추로 모으기"]),
  K("kelso_shrug", "켈소 슈러그", "upper_back", { trapezius_middle: 1, trapezius_lower: 0.7, upper_back: 0.9 }, I, "machine", 1, 5, "stretch", ["팔은 편 채로", "날개뼈만 모으기", "아래에서 끝까지 벌리기"]),
  K("cable_row", "시티드 케이블 로우", "upper_back", { upper_back: 1, trapezius_middle: 0.9, lats: 0.7, biceps: 0.45 }, C, "cable", 1, 5, "short", ["앞에서 등을 늘리기", "배꼽으로 당기기", "상체는 크게 젖히지 않기"]),
  K("db_row", "원암 덤벨 로우", "lats", { lats: 1, upper_back: 0.6, biceps: 0.4 }, C, "dumbbell", 2, 2, "mid", ["손과 무릎으로 지지", "팔꿈치를 골반 쪽으로", "아래에서 늘리기"]),

  K("smith_ohp", "스미스 숄더 프레스", "shoulders", { deltoid_anterior: 1, deltoid_lateral: 0.6, triceps: 0.5 }, C, "barbell", 1, 2.5, "stretch", ["등받이는 거의 수직", "턱 아래까지 내리기", "허리 뜨지 않게"]),
  K("db_ohp", "덤벨 숄더 프레스", "shoulders", { deltoid_anterior: 1, deltoid_lateral: 0.6, triceps: 0.45 }, C, "dumbbell", 2, 2, "stretch", ["귀 옆까지 내리기", "팔꿈치는 살짝 앞으로"]),
  K("cable_lateral", "케이블 레터럴 레이즈", "shoulders", { deltoid_lateral: 1, deltoid_anterior: 0.2 }, I, "cable", 2, 1, "stretch", ["케이블은 몸 앞을 가로질러", "팔꿈치로 들어 올리기", "어깨 높이까지"]),
  K("db_lateral", "덤벨 레터럴 레이즈", "shoulders", { deltoid_lateral: 1, deltoid_anterior: 0.2 }, I, "dumbbell", 2, 1, "short", ["상체 살짝 숙이기", "바깥으로 멀리 밀 듯", "으쓱하지 않기"]),
  K("reverse_pec_deck", "원암 리버스 펙덱", "shoulders", { deltoid_posterior: 1, trapezius_middle: 0.3 }, I, "machine", 2, 2.5, "stretch", ["팔이 몸을 가로지르게 시작", "어깨로만 벌리기", "한 팔씩, 쉬지 않고 교대"]),
  K("face_pull", "페이스 풀", "shoulders", { deltoid_posterior: 1, trapezius_middle: 0.6, infraspinatus: 0.6 }, I, "cable", 1, 2.5, "short", ["이마 높이로 당기기", "끝에서 손을 뒤로"]),

  K("incline_curl", "서포티드 인클라인 컬", "biceps", { biceps: 1, forearm_flexors: 0.3 }, I, "dumbbell", 2, 1, "stretch", ["팔꿈치 뒤를 패드에 받치기", "팔은 몸통보다 뒤", "아래에서 끝까지 펴기"]),
  K("preacher_curl", "프리처 컬", "biceps", { biceps: 1, forearm_flexors: 0.3 }, I, "barbell", 1, 2.5, "stretch", ["겨드랑이를 패드에", "아래에서 튕기지 않기"]),
  K("barbell_curl", "바벨 컬", "biceps", { biceps: 1, forearm_flexors: 0.35 }, I, "barbell", 1, 2.5, "mid", ["팔꿈치 고정", "허리 반동 없이"]),
  K("hammer_curl", "해머 컬", "biceps", { brachialis: 1, biceps: 0.7, brachioradialis: 0.8 }, I, "dumbbell", 2, 1, "mid", ["엄지가 위로", "팔꿈치 고정"]),
  K("overhead_cable_ext", "오버헤드 케이블 익스텐션", "triceps", { triceps_long: 1, triceps: 0.85 }, I, "cable", 1, 2.5, "stretch", ["팔꿈치는 귀 옆에 고정", "머리 뒤로 깊게", "끝까지 펴기"]),
  K("overhead_db_ext", "원암 덤벨 익스텐션", "triceps", { triceps_long: 1, triceps: 0.85 }, I, "dumbbell", 2, 1, "stretch", ["팔꿈치를 벽이나 랙에 기대기", "머리 뒤로 깊게"]),
  K("pushdown", "케이블 푸시다운", "triceps", { triceps_lateral: 1, triceps_medial: 1, triceps_long: 0.6 }, I, "cable", 1, 2.5, "short", ["팔꿈치 옆구리에 고정", "끝까지 펴기"]),
  K("wrist_curl", "시티드 리스트 컬", "forearms", { forearm_flexors: 1 }, I, "barbell", 1, 2.5, "stretch", ["허벅지에 팔뚝 올리기", "손가락까지 굴려 내리기"]),

  K("smith_squat", "스미스 스쿼트", "quads", { quads: 1, glutes: 0.6, adductors: 0.4 }, C, "barbell", 1, 5, "stretch", ["뒤꿈치 아래 작은 원판", "상체는 세우기", "무릎을 끝까지 접기"]),
  K("back_squat", "바벨 스쿼트", "quads", { quads: 1, glutes: 0.7, adductors: 0.5, lower_back: 0.3 }, C, "barbell", 1, 5, "stretch", ["배에 힘 주고 내려가기", "무릎은 발끝 방향", "골반이 무릎 아래까지"]),
  K("hack_squat", "머신 핵 스쿼트", "quads", { quads: 1, glutes: 0.5 }, C, "machine", 1, 5, "stretch", ["등과 골반을 패드에", "무릎을 끝까지 접기", "위에서 무릎 잠그지 않기"]),
  K("leg_press", "레그 프레스", "quads", { quads: 1, glutes: 0.5, adductors: 0.3 }, C, "machine", 1, 10, "stretch", ["발은 발판 아래쪽", "골반이 말리기 전까지 깊게"]),
  K("goblet_squat", "힐 엘리베이티드 고블릿 스쿼트", "quads", { quads: 1, glutes: 0.5, adductors: 0.3 }, C, "dumbbell", 1, 2, "stretch", ["뒤꿈치 올리기", "상체 수직, 무릎 앞으로"]),
  K("split_squat", "불가리안 스플릿 스쿼트", "glutes", { glutes: 1, quads: 0.8, adductors: 0.4 }, C, "dumbbell", 4, 2, "stretch", ["앞발은 멀리, 상체 숙이기", "뒷발은 거들 뿐", "골반을 깊게"]),
  K("leg_extension", "레그 익스텐션", "quads", { rectus_femoris: 1, quads: 0.95 }, I, "machine", 1, 5, "short", ["등받이를 눕혀 골반 펴기", "무릎을 축에 맞추기"]),
  K("reverse_nordic", "리버스 노르딕 컬", "quads", { rectus_femoris: 1, quads: 0.9 }, I, "body", 1, 2.5, "stretch", ["무릎부터 머리까지 일직선", "엉덩이 접지 않기", "올라올 수 있는 만큼만 뒤로"]),
  K("sissy_squat", "시시 스쿼트", "quads", { rectus_femoris: 1, quads: 0.95 }, I, "body", 1, 2.5, "stretch", ["기둥을 가볍게 잡기", "무릎을 앞으로, 몸은 뒤로", "골반은 편 채로"]),
  K("spanish_squat", "스패니시 스쿼트", "quads", { quads: 1 }, I, "body", 1, 2.5, "mid", ["오금에 밴드 걸기", "정강이는 수직", "상체를 세우고 앉기"]),
  K("cable_leg_ext", "케이블 레그 익스텐션", "quads", { rectus_femoris: 0.9, quads: 1 }, I, "cable", 2, 1, "mid", ["발목 스트랩, 낮은 도르래", "무릎만 펴기", "한 다리씩"]),

  K("rdl", "루마니안 데드리프트", "hamstrings", { hamstrings: 1, glutes: 0.7, lower_back: 0.45 }, C, "barbell", 1, 5, "stretch", ["무릎은 살짝만", "엉덩이를 뒤로 밀기", "바는 다리에 붙여서"]),
  K("lying_curl", "라잉 레그 컬", "hamstrings", { hamstrings: 1, calves: 0.25 }, I, "machine", 1, 2.5, "short", ["골반을 패드에 누르기", "뒤꿈치를 엉덩이로"]),
  K("seated_curl", "시티드 레그 컬", "hamstrings", { hamstrings: 1, calves: 0.25 }, I, "machine", 1, 2.5, "stretch", ["상체를 살짝 숙이기", "허벅지 패드 단단히", "앞에서 끝까지 펴기"]),
  K("hip_thrust", "힙 쓰러스트", "glutes", { glutes: 1, hamstrings: 0.35 }, C, "barbell", 1, 5, "short", ["날개뼈 아래를 벤치에", "턱은 당기고", "위에서 엉덩이 짜기"]),
  K("standing_calf", "스탠딩 카프 레이즈", "calves", { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.6 }, I, "machine", 1, 5, "stretch", ["아래에서 1초 멈추기", "무릎은 펴기"]),
  K("seated_calf", "시티드 카프 레이즈", "calves", { soleus: 1, calves: 0.4 }, I, "machine", 1, 5, "stretch", ["아래에서 1초 멈추기", "튕기지 않기"]),
  K("cable_crunch", "케이블 크런치", "abs", { abs: 1, obliques: 0.4 }, I, "cable", 1, 2.5, "mid", ["골반은 고정", "갈비뼈를 골반으로 말기"]),
  K("hanging_raise", "행잉 레그 레이즈", "abs", { abs: 1, obliques: 0.4, hip_flexors: 0.5 }, I, "body", 1, 2.5, "mid", ["골반을 말아 올리기", "흔들리지 않게"]),
  K("db_bench", "덤벨 벤치 프레스", "chest", { chest: 1, triceps: 0.45, deltoid_anterior: 0.5 }, C, "dumbbell", 2, 2, "stretch", ["가슴 옆까지 깊게", "날개뼈 모으기"]),
  K("incline_bench", "인클라인 벤치 프레스", "chest", { pectoralis_major_clavicular: 1, chest: 0.7, deltoid_anterior: 0.6, triceps: 0.45 }, C, "barbell", 1, 2.5, "stretch", ["등받이 30도", "쇄골 아래로 내리기"]),
  K("smith_incline", "스미스 인클라인 프레스", "chest", { pectoralis_major_clavicular: 1, chest: 0.7, deltoid_anterior: 0.6, triceps: 0.45 }, C, "barbell", 1, 2.5, "stretch", ["등받이 30도", "쇄골 아래로 내리기"]),
  K("incline_machine", "인클라인 머신 프레스", "chest", { pectoralis_major_clavicular: 1, chest: 0.7, deltoid_anterior: 0.55, triceps: 0.4 }, C, "machine", 1, 5, "short", ["날개뼈를 패드에 고정", "끝에서 가슴 짜기"]),
  K("chest_dip", "딥스", "chest", { chest: 1, triceps: 0.7, deltoid_anterior: 0.4 }, C, "body", 1, 2.5, "stretch", ["상체 숙이기", "어깨가 편한 깊이까지"]),
  K("cable_fly", "케이블 크로스오버", "chest", { chest: 1, deltoid_anterior: 0.3 }, I, "cable", 2, 2.5, "mid", ["팔꿈치 살짝 굽히기", "가슴 앞에서 모으기"]),
  K("low_cable_fly", "로우 케이블 플라이", "chest", { pectoralis_major_clavicular: 1, chest: 0.75, deltoid_anterior: 0.4 }, I, "cable", 2, 2.5, "mid", ["아래에서 위로", "턱 앞에서 모으기"]),
  K("chin_up", "친업", "lats", { lats: 1, biceps: 0.7, upper_back: 0.4 }, C, "body", 1, 2.5, "stretch", ["손바닥이 나를 보게", "매달려 끝까지 늘리기"]),
  K("barbell_row", "바벨 로우", "upper_back", { upper_back: 1, trapezius_middle: 0.9, lats: 0.8, biceps: 0.4, lower_back: 0.4 }, C, "barbell", 1, 5, "short", ["상체 숙인 채 고정", "배꼽으로 당기기"]),
  K("high_row", "하이 로우 머신", "lats", { lats: 1, upper_back: 0.7, biceps: 0.4 }, C, "machine", 1, 5, "stretch", ["위에서 끝까지 늘리기", "팔꿈치를 옆구리로"]),
  K("machine_row", "시티드 로우 머신", "upper_back", { upper_back: 1, trapezius_middle: 0.9, lats: 0.7, biceps: 0.4 }, C, "machine", 1, 5, "short", ["가슴을 패드에", "날개뼈 모으기"]),
  K("db_pullover", "덤벨 풀오버", "lats", { lats: 1, chest: 0.5, triceps_long: 0.4 }, I, "dumbbell", 1, 2, "stretch", ["머리 뒤로 깊게", "팔은 거의 편 채로"]),
  K("barbell_shrug", "바벨 슈러그", "upper_back", { upper_back: 1, trapezius_middle: 0.6 }, I, "barbell", 1, 5, "short", ["귀 쪽으로 곧게", "아래에서 늘리기"]),
  K("db_shrug", "덤벨 슈러그", "upper_back", { upper_back: 1, trapezius_middle: 0.6 }, I, "dumbbell", 2, 2, "short", ["귀 쪽으로 곧게", "아래에서 늘리기"]),
  K("machine_ohp", "머신 숄더 프레스", "shoulders", { deltoid_anterior: 1, deltoid_lateral: 0.6, triceps: 0.5 }, C, "machine", 1, 5, "stretch", ["허리 뜨지 않게", "귀 옆까지 내리기"]),
  K("military_press", "밀리터리 프레스", "shoulders", { deltoid_anterior: 1, deltoid_lateral: 0.6, triceps: 0.5 }, C, "barbell", 1, 2.5, "stretch", ["엉덩이와 배에 힘", "바는 얼굴 앞으로 곧게"]),
  K("cable_rear_fly", "케이블 리어 델트 플라이", "shoulders", { deltoid_posterior: 1, trapezius_middle: 0.4 }, I, "cable", 2, 1, "stretch", ["팔을 교차해서 시작", "어깨로만 벌리기"]),
  K("upright_row", "업라이트 로우", "shoulders", { deltoid_lateral: 1, upper_back: 0.6, biceps: 0.3 }, C, "barbell", 1, 2.5, "mid", ["넓게 잡기", "가슴 높이까지만"]),
  K("cable_curl", "케이블 컬", "biceps", { biceps: 1, forearm_flexors: 0.3 }, I, "cable", 1, 2.5, "mid", ["팔꿈치 고정", "아래에서 끝까지 펴기"]),
  K("concentration_curl", "컨센트레이션 컬", "biceps", { biceps: 1, forearm_flexors: 0.3 }, I, "dumbbell", 2, 1, "short", ["팔꿈치를 허벅지 안쪽에", "위에서 짜기"]),
  K("machine_preacher", "머신 프리처 컬", "biceps", { biceps: 1, forearm_flexors: 0.3 }, I, "machine", 1, 2.5, "stretch", ["겨드랑이를 패드에", "아래에서 튕기지 않기"]),
  K("skull_crusher", "스컬 크러셔", "triceps", { triceps_long: 1, triceps: 0.9 }, I, "barbell", 1, 2.5, "stretch", ["이마 뒤로 내리기", "팔꿈치 벌어지지 않게"]),
  K("close_grip_bench", "클로즈 그립 벤치 프레스", "triceps", { triceps: 1, chest: 0.7, deltoid_anterior: 0.4 }, C, "barbell", 1, 2.5, "stretch", ["어깨너비로 잡기", "팔꿈치는 몸 가까이"]),
  K("rope_pushdown", "로프 푸시다운", "triceps", { triceps_lateral: 1, triceps_medial: 1, triceps_long: 0.6 }, I, "cable", 1, 2.5, "short", ["팔꿈치 옆구리에 고정", "끝에서 벌리기"]),
  K("reverse_curl", "리버스 컬", "forearms", { brachioradialis: 1, brachialis: 0.6 }, I, "barbell", 1, 2.5, "mid", ["손등이 위로", "손목 꺾이지 않게"]),
  K("front_squat", "프론트 스쿼트", "quads", { quads: 1, glutes: 0.5, lower_back: 0.3 }, C, "barbell", 1, 5, "stretch", ["팔꿈치 높게", "상체 세우기"]),
  K("lunge", "덤벨 리버스 런지", "glutes", { glutes: 1, quads: 0.8 }, C, "dumbbell", 4, 2, "stretch", ["뒤로 길게 딛기", "앞발로 밀기"]),
  K("step_up", "스텝 업", "glutes", { glutes: 1, quads: 0.8 }, C, "dumbbell", 4, 2, "mid", ["위에 올린 발로만 밀기", "천천히 내려오기"]),
  K("deadlift", "데드리프트", "hamstrings", { hamstrings: 1, glutes: 0.9, lower_back: 0.8, upper_back: 0.4 }, C, "barbell", 1, 5, "mid", ["바는 발 중앙 위", "등을 편 채로 바닥 밀기"]),
  K("sumo_deadlift", "스모 데드리프트", "glutes", { glutes: 1, hamstrings: 0.6, quads: 0.6 }, C, "barbell", 1, 5, "mid", ["발은 넓게", "무릎은 발끝 방향"]),
  K("db_rdl", "덤벨 루마니안 데드리프트", "hamstrings", { hamstrings: 1, glutes: 0.7, lower_back: 0.4 }, C, "dumbbell", 2, 2, "stretch", ["엉덩이를 뒤로 밀기", "덤벨은 다리에 붙여서"]),
  K("back_extension", "백 익스텐션", "hamstrings", { hamstrings: 1, glutes: 0.8, lower_back: 0.8 }, I, "body", 1, 2.5, "mid", ["골반부터 접기", "몸이 일직선까지만"]),
  K("hip_abduction", "힙 어브덕션 머신", "glutes", { glutes: 1 }, I, "machine", 1, 5, "short", ["무릎으로 밀기", "끝에서 1초"]),
  K("leg_press_calf", "레그 프레스 카프 레이즈", "calves", { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.6 }, I, "machine", 1, 10, "stretch", ["발끝만 걸치기", "아래에서 1초 멈추기"]),
  K("ab_wheel", "앱 롤아웃", "abs", { abs: 1, obliques: 0.4 }, I, "body", 1, 2.5, "stretch", ["허리 꺾이지 않게", "버틸 수 있는 만큼만"]),
  K("reverse_crunch", "리버스 크런치", "abs", { abs: 1, obliques: 0.3 }, I, "body", 1, 2.5, "mid", ["골반을 말아 올리기", "반동 없이"]),
  K("smith_bench", "스미스 벤치 프레스", "chest", { chest: 1, triceps: 0.5, deltoid_anterior: 0.5 }, C, "barbell", 1, 2.5, "stretch", ["날개뼈 모으고 가슴 들기", "바를 가슴 아래쪽까지"]),
  K("db_fly", "덤벨 플라이", "chest", { chest: 1, deltoid_anterior: 0.3 }, I, "dumbbell", 2, 1, "stretch", ["벌릴 때 팔꿈치 살짝 굽히기", "아래에서 깊게"]),
  K("neutral_pull_up", "뉴트럴 그립 풀업", "lats", { lats: 1, upper_back: 0.45, biceps: 0.6 }, C, "body", 1, 2.5, "stretch", ["매달려 끝까지 늘리기", "가슴을 바로"]),
  K("incline_db_row", "체스트 서포티드 덤벨 로우", "upper_back", { upper_back: 1, trapezius_middle: 0.9, lats: 0.7, biceps: 0.4 }, C, "dumbbell", 2, 2, "mid", ["가슴을 벤치에 붙이기", "아래에서 날개뼈까지 늘리기"]),
  K("rear_fly", "리버스 펙덱", "shoulders", { deltoid_posterior: 1, trapezius_middle: 0.4 }, I, "machine", 1, 5, "short", ["가슴을 패드에", "어깨로만 벌리기"]),
  K("front_raise", "덤벨 프론트 레이즈", "shoulders", { deltoid_anterior: 1 }, I, "dumbbell", 2, 1, "mid", ["반동 없이", "눈높이까지"]),
  K("db_curl", "덤벨 컬", "biceps", { biceps: 1, forearm_flexors: 0.3 }, I, "dumbbell", 2, 1, "mid", ["팔꿈치 고정", "아래에서 끝까지 펴기"]),
  K("cross_hammer", "크로스 바디 해머 컬", "biceps", { brachialis: 1, biceps: 0.7, brachioradialis: 0.8 }, I, "dumbbell", 2, 1, "mid", ["반대쪽 어깨로", "팔꿈치 고정"]),
  K("db_overhead_two", "덤벨 오버헤드 익스텐션", "triceps", { triceps_long: 1, triceps: 0.85 }, I, "dumbbell", 1, 2, "stretch", ["두 손으로 잡기", "머리 뒤로 깊게"]),
  K("crunch", "크런치", "abs", { abs: 1 }, I, "body", 1, 2.5, "short", ["갈비뼈를 골반으로 말기", "목 당기지 않기"]),
  K("sit_up", "싯업", "abs", { abs: 1, hip_flexors: 0.5 }, I, "body", 1, 2.5, "mid", ["허리부터 말아 올리기", "천천히 내려가기"]),
  { ...K("db_wrist_curl", "덤벨 리스트 컬", "forearms", { forearm_flexors: 1 }, I, "dumbbell", 2, 1, "stretch", ["허벅지에 팔뚝 올리기"]), motion: "wrist_curl" },
  { ...K("one_arm_pushdown", "원암 케이블 푸시다운", "triceps", { triceps_lateral: 1, triceps_medial: 1, triceps_long: 0.6 }, I, "cable", 2, 1, "short", ["팔꿈치 옆구리에 고정"]), motion: "pushdown" },
  { ...K("smith_deadlift", "스미스 데드리프트", "hamstrings", { hamstrings: 1, glutes: 0.9, lower_back: 0.6 }, C, "barbell", 1, 5, "mid", ["등을 편 채로 바닥 밀기"]), motion: "deadlift" },
  { ...K("reverse_leg_curl", "리버스 레그 컬", "hamstrings", { hamstrings: 1 }, I, "machine", 1, 2.5, "mid", ["골반 고정"]), motion: "lying_curl" },
  { ...K("jm_press", "스미스 JM 프레스", "triceps", { triceps: 1, chest: 0.4 }, C, "barbell", 1, 2.5, "stretch", ["턱 쪽으로 내리기"]), motion: "smith_bench" },
  { ...K("side_crunch", "사이드 크런치", "abs", { obliques: 1, abs: 0.6 }, I, "body", 1, 2.5, "short", ["옆구리로 말기"]), motion: "crunch" },
  K("air_squat", "맨몸 스쿼트", "quads", { quads: 1, glutes: 0.6 }, C, "body", 1, 2.5, "stretch", ["무릎은 발끝 방향", "끝까지 앉기"]),
];

/** 화면과 집계에 쓰는 부위 */
export const PARTS: Record<string, string> = { chest: "가슴", lats: "광배", upper_back: "등 상부", shoulders: "어깨", biceps: "이두", triceps: "삼두", forearms: "전완", quads: "대퇴사두", hamstrings: "햄스트링", glutes: "둔근", calves: "종아리", abs: "복근" };
/** 세부 근육 → 부위 */
export const PART_OF: Record<string, string> = {
  chest: "chest", pectoralis_major_clavicular: "chest", lats: "lats", teres_major: "lats", upper_back: "upper_back", trapezius_middle: "upper_back", trapezius_lower: "upper_back",
  shoulders: "shoulders", deltoid_anterior: "shoulders", deltoid_lateral: "shoulders", deltoid_posterior: "shoulders", infraspinatus: "shoulders",
  biceps: "biceps", brachialis: "biceps", triceps: "triceps", triceps_long: "triceps", triceps_lateral: "triceps", triceps_medial: "triceps", forearm_flexors: "forearms", brachioradialis: "forearms",
  quads: "quads", rectus_femoris: "quads", hamstrings: "hamstrings", glutes: "glutes", calves: "calves", gastrocnemius_medial: "calves", gastrocnemius_lateral: "calves", soleus: "calves", abs: "abs", obliques: "abs",
};
export const BIAS = { stretch: "이완", mid: "고르게", short: "수축" } as const;
export const LOADS: Record<Load, string> = { barbell: "바벨", dumbbell: "덤벨", machine: "머신", cable: "케이블", body: "맨몸" };

export interface Item { uid: string; ex: string; w: number; t: number; m: number }
/** dow -1 은 요일 없음 */
export interface Day { id: string; name: string; dow: number; items: Item[] }
const it = (ex: string, w: number, t: number, m: number): Item => ({ uid: ex + "_" + Math.random().toString(36).slice(2, 8), ex, w, t, m });

/** 종목은 급진적 과부하 채널의 주 4회 상체·하체 루틴. 상체 날이 빠듯해서 팔은 채널이 권하는 대로 하체 날 맨 앞으로 옮겼다.
 *  세트 수는 그 영상에 나오지 않는다. 같은 채널의 30분 루틴(벤치 2, 로우 3, 사레 2, 스쿼트 계열 3, RDL 2)을 따르고, 주 8세트에 가깝게 등과 어깨를 하나씩 더했다 */
export const ROUTINE = (): Day[] => [
  { id: "ua", name: "상체 A", dow: 1, items: [it("machine_press", 1, 1, 1), it("incline_db_fly", 0, 1, 1), it("one_arm_pulldown", 1, 1, 1), it("tbar_row", 1, 1, 2), it("smith_ohp", 1, 1, 1), it("cable_lateral", 0, 1, 1)] },
  { id: "la", name: "하체 A", dow: 2, items: [it("incline_curl", 0, 1, 1), it("overhead_cable_ext", 0, 1, 1), it("smith_squat", 2, 1, 2), it("rdl", 2, 1, 1), it("lying_curl", 0, 1, 1)] },
  { id: "ub", name: "상체 B", dow: 4, items: [it("machine_press", 1, 1, 1), it("incline_db_fly", 0, 1, 1), it("neutral_pulldown", 1, 1, 2), it("reverse_pec_deck", 0, 1, 1), it("db_lateral", 0, 1, 2)] },
  { id: "lb", name: "하체 B", dow: 5, items: [it("preacher_curl", 0, 1, 1), it("overhead_db_ext", 0, 1, 1), it("hack_squat", 1, 1, 2), it("split_squat", 1, 1, 1), it("seated_curl", 0, 1, 1)] },
];
/** 2판까지의 기본 루틴: 종목 웜업·탑·본 */
export const OLD: Record<string, string> = {
  ua: "machine_press 112,incline_db_fly 012,one_arm_pulldown 112,tbar_row 112,smith_ohp 111,cable_lateral 012,incline_curl 012,overhead_cable_ext 012",
  la: "smith_squat 212,rdl 211,reverse_nordic 112,lying_curl 012,standing_calf 012",
  ub: "machine_press 112,incline_db_fly 012,neutral_pulldown 112,reverse_pec_deck 012,db_lateral 012,preacher_curl 012,overhead_db_ext 012",
  lb: "hack_squat 212,split_squat 112,sissy_squat 112,seated_curl 012,seated_calf 012" };
/** 웜업 두 세트는 바벨과 스미스로 하는 큰 하체 운동만 */
const big = (e: Exercise) => ["quads", "hamstrings", "glutes"].includes(e.main) && (e.load === "barbell" || e.id.startsWith("smith_"));
export const newItem = (e: Exercise): Item => (e.kind === "compound" ? it(e.id, big(e) ? 2 : 1, 1, 1) : it(e.id, 0, 1, 1));
/** 계획 없이 그날 고르는 날 */
export const FREE: Day = { id: "free", name: "자유운동", dow: -1, items: [] };
