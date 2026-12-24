# 데이터 명세

확정: 2026-12-21 (R1). 1차 명세는 태그 `v1-web`에 있다. 운동 진행 규칙은 `docs/재개발/진행-규칙.md`를 본다.

## 공통 규칙

- 테이블/컬럼과 JSON 키는 snake_case로 쓴다. Java 필드는 camelCase로 쓰고 자동 변환한다.
- 날짜는 `DATE`, JSON에서는 `"yyyy-MM-dd"`다. 시각은 `TIME`, JSON에서는 24시간제 `"HH:mm"`이다.
- 측정값과 무게는 `DECIMAL`(Java `BigDecimal`), 횟수는 `INT`(Java `Integer`)다.
- **측정하지 않은 값은 null이다.** 0은 실제로 잰 값이 0일 때만 쓴다.

## 테이블 목록

| 테이블 | 설명 | 데이터 |
| --- | --- | --- |
| body_record | 체형기록 (하루 1건) | 사용자 입력 |
| goal | 목표치 | 시드 |
| exercise_info | 운동 정보 | 시드 |
| weight_ladder | 무게 단계표 | 시드 |
| weight_state | 그룹별 현재 무게 | 상태 |
| exercise_state | 종목별 진행 상태 | 상태 |
| workout_day | 그날 운동 (마침 여부) | 사용자 입력 |
| exercise_record | 그날 종목 기록 | 사용자 입력 |
| exercise_set | 세트 기록 | 사용자 입력 |
| progress_log | 승급/감량 이력 | 버튼 실행 시 |

## body_record — 체형기록

| 필드 | DB 타입 | null | 단위 | 설명 |
| --- | --- | --- | --- | --- |
| reg_dt | DATE | PK | | 기록일자 |
| wakeup | TIME | 허용 | HH:mm | 기상시각 |
| weight | DECIMAL(5,2) | 허용 | kg | 체중 |
| fat | DECIMAL(5,2) | 허용 | kg | 체지방량 |
| muscle | DECIMAL(5,2) | 허용 | kg | 골격근량 |
| belly | DECIMAL(5,1) | 허용 | cm | 배둘레 |
| chest | DECIMAL(5,1) | 허용 | cm | 가슴둘레 |
| shoulder | DECIMAL(5,1) | 허용 | cm | 어깨둘레 |
| vfl | DECIMAL(4,1) | 허용 | | 내장지방지수 |
| protein | INT | 허용 | g | 섭취 단백질 양 |
| aerobic | BOOLEAN | 허용 | | 유산소운동(자전거) 완료 여부 |
| snack | BOOLEAN | 허용 | | 야식/음주 여부 |
| sleep | TIME | 허용 | HH:mm | 취침시각. 자정을 넘겨 잤으면 `01:00`처럼 그대로 적는다(그날 밤 기준) |

- 근력운동 완료 여부는 저장하지 않는다. `workout_day.finished_at`으로 알 수 있다.
- boolean도 null을 허용한다. 앱에서는 `미입력 / 예 / 아니오`로 입력한다.
- 저장은 하루치를 통째로 덮어쓴다. 앱은 그날 기록을 불러온 뒤 수정해서 저장한다.
- 입력 범위(서버와 앱이 같은 기준으로 검사): 체중은 30 이상 200 미만. 체지방량·골격근량은 0 이상 200 미만이고, 같은 날 체중이 있으면 체중보다 작아야 한다. 나머지 항목 범위는 `docs/재개발/R4-체중기록-화면.md` 4절.

## goal — 목표치

| 필드 | DB 타입 | null | 설명 |
| --- | --- | --- | --- |
| type | VARCHAR(10) | PK | `init`(시작) / `min`(최소) / `goal`(목표) / `challenge`(도전) |
| weight, fat, muscle | DECIMAL(5,2) | 허용 | body_record와 같음 |
| belly, chest, shoulder | DECIMAL(5,1) | 허용 | body_record와 같음 |
| vfl | DECIMAL(4,1) | 허용 | body_record와 같음 |

시드 (1차 값 그대로):

| type | weight | fat | muscle | belly | chest | shoulder | vfl |
| --- | --- | --- | --- | --- | --- | --- | --- |
| init | 87.4 | 21.3 | 37.7 | 98 | 97 | 118 | 8.6 |
| min | 85.5 | 19.7 | 37.7 | 95 | 97 | 118 | 8.6 |
| goal | 84.5 | 18.2 | 38.0 | 93 | 97 | 119 | 8.0 |
| challenge | 83.5 | 17.1 | 38.5 | 91 | 97 | 120 | 7.0 |

앱에 수정 화면은 두지 않는다. 바꿀 때는 SQL로 고친다.

## exercise_info — 운동 정보

| 필드 | DB 타입 | null | 설명 |
| --- | --- | --- | --- |
| id | INT | PK | 고유번호 |
| name | VARCHAR(50) | 불가 | 운동 이름 |
| target | VARCHAR(100) | 불가 | 자극 부위 |
| setup | TEXT | 허용 | 준비 자세 |
| howto | TEXT | 불가 | 동작 요령. 한 줄에 하나씩 쓴다(`\n`으로 구분) |
| weight_type | CHAR(1) | 불가 | 무게 그룹 `W` / `L` |
| unilateral | BOOLEAN | 불가 | 한쪽씩 하는 운동이면 true. 횟수는 한쪽 기준이고 양쪽을 각각 수행한다 |
| min_count | INT | 불가 | 세트당 최소 횟수 |
| max_count | INT | 불가 | 세트당 최대 횟수 (추가 횟수 전 기본값) |
| set_count | INT | 불가 | 세트 수 |
| sort_order | INT | 불가 | 운동 순서 |
| active | BOOLEAN | 불가 | false면 목록과 판정에서 뺀다. 그만둔 운동은 지우지 않고 끈다 |

시드:

| id | name | target | weight_type | unilateral | min | max | set | order |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 인클라인 프레스 | 상부 대흉근, 전면 삼각근 | W | false | 8 | 12 | 3 | 1 |
| 2 | 원암 덤벨 로우 | 광배근, 등 | W | true | 10 | 12 | 3 | 2 |
| 3 | 덤벨 슈러그 | 상부 승모근 | W | false | 15 | 15 | 2 | 3 |
| 4 | 레터럴 레이즈 | 측면 삼각근 | L | false | 12 | 15 | 3 | 4 |

| id | setup | howto (줄마다) |
| --- | --- | --- |
| 1 | 베개를 받쳐 15~20° 경사를 만들고 눕는다. 덤벨은 쇄골 3~5cm 아래에서 시작한다. | 팔이 곧게 펴질 때까지 위로 민다 / 위로 밀어 올린다는 느낌으로 힘을 준다 / 내릴 때는 시작점까지 천천히 내린다 |
| 2 | 침대나 의자에 한 손과 한 무릎을 올리고 등을 평평하게 편다. | 덤벨을 골반 쪽으로 당긴다 / 팔꿈치는 몸통 가까이 붙인다 / 한쪽 세트를 마치면 반대쪽도 같은 횟수로 한다 |
| 3 | 덤벨을 양손에 들고 팔을 편 채로 선다. | 어깨를 귀 뒤쪽으로 끌어올린다 / 팔꿈치를 굽히지 않는다 / 목이 앞으로 나오지 않게 한다 |
| 4 | 덤벨을 양손에 들고 몸을 살짝 앞으로 기울인다. | 팔을 몸 옆에서 살짝 앞쪽으로 들어 올린다 / 어깨 높이까지 올린다 / 팔꿈치는 살짝 굽힌 채로 유지한다 |

## weight_ladder — 무게 단계표

| 필드 | DB 타입 | null | 설명 |
| --- | --- | --- | --- |
| weight_type | CHAR(1) | PK | W / L |
| weight | DECIMAL(5,2) | PK | 쓸 수 있는 무게 (덤벨 하나 기준, kg) |

시드: W와 L 모두 `2, 2.5, 4, 5, 6, 7, 8.5, 9.5, 11, 13.5`

## weight_state — 그룹별 현재 무게

| 필드 | DB 타입 | null | 설명 |
| --- | --- | --- | --- |
| weight_type | CHAR(1) | PK | W / L |
| weight | DECIMAL(5,2) | 불가 | 현재 무게. weight_ladder에 있는 값 |

초기값: W 8.5, L 2.5

## exercise_state — 종목별 진행 상태

| 필드 | DB 타입 | null | 설명 |
| --- | --- | --- | --- |
| exercise_id | INT | PK | exercise_info.id |
| stage | TINYINT | 불가 | 1 또는 2 |
| extra_count | INT | 불가 | 추가 횟수. 목표 횟수 = max_count + extra_count. 1 이상이면 횟수 증량 경험이 있다는 뜻 |

초기값: 모든 종목 `stage = 1, extra_count = 0`

## workout_day — 그날 운동

| 필드 | DB 타입 | null | 설명 |
| --- | --- | --- | --- |
| reg_dt | DATE | PK | 운동한 날 |
| finished_at | DATETIME | 허용 | "운동 마치기"를 누른 시각. null이면 진행 중 |

그날 첫 종목 기록을 만들 때 같이 만든다.

## exercise_record — 그날 종목 기록

| 필드 | DB 타입 | null | 설명 |
| --- | --- | --- | --- |
| reg_dt | DATE | PK | |
| exercise_id | INT | PK | |
| weight | DECIMAL(5,2) | 불가 | 그날 무게 (기록을 시작할 때 weight_state에서 복사) |
| stage | TINYINT | 불가 | 그날 단계 (복사) |
| min_count | INT | 불가 | 그날 최소 횟수 (복사) |
| target_count | INT | 불가 | 그날 목표 횟수 = max_count + extra_count (복사) |
| status | VARCHAR(12) | 불가 | `IN_PROGRESS` / `DONE` / `SKIPPED` |

- 그 종목의 첫 세트를 저장하거나 "건너뛰기"를 누를 때 행을 만든다.
- 마지막 세트를 저장하면 `DONE`이 된다. 세트를 덜 하고 끝내려면 "종목 완료"로 `DONE`을 만든다.
- 기준값을 복사해 두므로, 운동 정보나 상태가 나중에 바뀌어도 그날 판정은 그대로다.

## exercise_set — 세트 기록

| 필드 | DB 타입 | null | 설명 |
| --- | --- | --- | --- |
| reg_dt | DATE | PK | |
| exercise_id | INT | PK | |
| set_no | INT | PK | 1부터 |
| count | INT | 불가 | 인정 횟수 (2단계에서는 신전 2초 미만인 반복은 뺌) |
| created_at | DATETIME | 불가 | 저장 시각 |

- 하지 않은 세트는 행이 없다. 실제로 0회였으면 0으로 저장한다.

## progress_log — 승급/감량 이력

| 필드 | DB 타입 | null | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK, 자동 증가 | |
| reg_dt | DATE | 불가 | 판정 기준이 된 운동 날짜 |
| action | VARCHAR(20) | 불가 | `STAGE2_ENTER` / `EXTRA_COUNT` / `WEIGHT_UP` / `WEIGHT_DOWN` |
| weight_type | CHAR(1) | 허용 | 그룹 액션(`WEIGHT_*`)의 그룹 |
| exercise_id | INT | 허용 | 종목 액션(`STAGE2_ENTER`, `EXTRA_COUNT`)의 종목 |
| detail | VARCHAR(200) | 허용 | 바뀐 내용. 예: `8.5→9.5` |
| created_at | DATETIME | 불가 | |

같은 날, 같은 대상에 같은 액션은 한 번만 기록한다.

## API 개요

자세한 요청/응답 형식은 각 단계 문서(R2, R5, R8)에서 정하고 이 표에 반영한다.

에러 응답은 모두 `{ "status": 400, "error": "Bad Request", "message": "weight: 200 미만이어야 합니다" }` 형식이다.

- 400: 형식/검증 오류, 404: 없음, 409: 지금 상태에서 할 수 없는 요청(R5, 예: 마친 운동에 세트 추가), 500: 그 외.
- 운동기록 API의 요청/응답 형식과 운영 규칙(새 날 시작 조건, 마친 뒤 수정 범위 등)은 `docs/재개발/R5-운동기록-API.md`.

| 메서드 | 경로 | 내용 | 단계 |
| --- | --- | --- | --- |
| GET | `/api/health` | 서버 연결 확인 `{"status":"ok"}` | R2 |
| GET | `/api/body-records/{date}` | 그날 체형기록. 없으면 404 | R2 |
| PUT | `/api/body-records/{date}` | 그날 체형기록 저장 (덮어쓰기). 본문은 body_record 필드(reg_dt 제외), 응답은 저장된 기록 | R2 |
| GET | `/api/goals` | 목표치 (init, min, goal, challenge 순서) | R2 |
| GET | `/api/body-records?from=&to=` | 기간의 체형기록 목록(날짜순). `from`, `to`는 생략할 수 있다(처음부터/끝까지). `from`이 `to`보다 뒤면 400 | R8 |
| GET | `/api/exercises` | 운동 정보 + 종목 상태 + 그룹별 현재 무게 | R5 |
| GET | `/api/workouts/latest` | 가장 최근 운동 날 `{reg_dt, finished_at}`(마치기 전이면 `finished_at`은 null). 운동 기록이 없으면 404 | R8 |
| GET | `/api/workouts/{date}` | 그날 종목 기록, 세트, 마침 여부, 승급/감량 버튼 목록(진행 중에도 나옴, R7) | R5 |
| PUT | `/api/workouts/{date}/exercises/{id}/sets/{setNo}` | 세트 저장 | R5 |
| DELETE | `/api/workouts/{date}/exercises/{id}/sets/{setNo}` | 마지막 세트 삭제 (마치기 전만) | R5 |
| POST | `/api/workouts/{date}/exercises/{id}/done` | 종목 완료 | R5 |
| POST | `/api/workouts/{date}/exercises/{id}/skip` | 종목 건너뛰기 | R5 |
| POST | `/api/workouts/{date}/finish` | 운동 마치기 (`?close_open=true`면 남은 종목을 정리하고 마침) | R5 |
| POST | `/api/workouts/{date}/actions` | 승급/감량 버튼 실행(가장 최근 운동 날만) | R5, R7 |

## 앱에만 두는 값 (DB 아님)

- 휴식 타이머 기본값(90초)
- 서버 주소(Tailscale 도메인)
