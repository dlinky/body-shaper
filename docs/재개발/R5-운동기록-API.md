# R5. 백엔드: 운동기록 API와 진행 규칙

**끝났다는 기준:** 진행 규칙 테스트(`진행-규칙.md` 5~8절의 모든 경우)가 통과하고, `curl`로 세트를 저장하고 운동을 마치면 판정 버튼 목록이 조회되고, 버튼을 실행하면 다음 운동의 무게/단계가 바뀐다.

테이블 10개는 R2에서 이미 만들었다. 이번 단계는 스키마를 바꾸지 않는다(root로 SQL을 다시 실행할 일 없음). 앱 화면은 R6, R7에서 만든다.

상태: 완료 (2026-12-22). 테스트 39개 통과(`ProgressJudge` 19개, 컨트롤러 20개). 개발 PC DB에 curl로 3일치 운동(12/10~12/12)을 기록해서 세트·완료·건너뛰기·마치기, 막히는 경우(400/409), 버튼 실행과 상태 변화(2단계 진입, 횟수 증량, W 무게 감량 8.5→7, L 무게 증량 2.5→4)를 확인했다. 확인 후 운동 테이블을 비우고 무게/단계를 시드 초기값으로 되돌렸다(체형기록은 그대로).

계획과 달라진 점:
- 진행 규칙 8절 1일의 "C 미달(min은 넘음)"은 C의 min과 max가 둘 다 15라서 세트를 다 하면 생길 수 없다. 테스트에서는 C를 1세트만 하고 종목 완료한 날로 옮겼다(결과는 문서와 같음: A, B만 `2단계 진입`).
- `status`, `action` 컬럼은 Entity에서 문자열로 두고 enum으로 바꿔 쓴다. Hibernate의 enum 매핑이 MySQL `ENUM` 타입을 기대해서 `ddl-auto: validate`와 맞지 않을 수 있어서다. `CHAR(1)`, `TEXT`, `TINYINT` 컬럼은 `columnDefinition`으로 타입을 맞췄다.
- "오늘"과 기록 시각은 `Clock` 빈(`common/ClockConfig`)으로 얻는다.
- **완료 후 추가(사용자 결정):** 넘어가기 확인 방식(1절). 서버에는 `finish?close_open=true`와 `unfinished_date`를 추가했다.
- 무게는 DB 값 그대로 나가서 JSON에 `8.5`, `7.0`처럼 보인다(숫자로는 같다).
- `@NotNull` 문구("값이 필요합니다")를 `ValidationMessages.properties`에 추가했다.

## 1. 정한 운영 규칙 (2026-12-22, 사용자 확인)

진행 규칙 문서에 없는 "언제 무엇을 할 수 있나"를 정한다.

| 항목 | 규칙 |
| --- | --- |
| 새 운동 날 시작 | **가장 최근 운동 날보다 뒤의 날짜에만** 새로 시작할 수 있다. 그보다 앞 날짜는 이미 있는 기록만 고친다(과거 날짜에 현재 상태가 복사되는 일을 막음) |
| 안 마친 날 | **이전 운동 날을 "운동 마치기" 해야 새 날을 시작할 수 있다.** 남은 종목은 "종목 완료"나 "건너뛰기"로 정리한 뒤 마친다 |
| 미래 날짜 | 서버 날짜보다 뒤의 날짜에는 기록할 수 없다(실수로 미래 날짜에 기록하면 위 규칙 때문에 이후 운동이 막히므로) |
| 세트 삭제 | **마지막 세트만** 지울 수 있다. 횟수는 같은 번호로 다시 저장해서 고친다 |
| 마친 뒤 수정 | **이미 저장한 세트의 횟수만** 고칠 수 있다. 세트 추가/삭제, 종목 완료/건너뛰기는 막는다. 아직 누르지 않은 버튼은 고친 기록으로 다시 계산한다 |

**넘어가기 확인 (2026-12-22, 사용자 결정, R5 완료 후 추가):** 앱은 "'건너뛰기'를 눌러 주세요"처럼 버튼을 누르라고 하지 않고, 넘어갈지 확인창으로 묻는다. "예"면 앱이 대신 처리한다(화면은 R6).

| 상황 | 앱이 묻는 말 | "예"를 누르면 |
| --- | --- | --- |
| 안 끝난 종목이 있는데 '운동 마치기' | "○○, ○○가 남았습니다. 넘어가고 운동을 마칠까요?" | `finish?close_open=true`: 세트가 있는 종목은 완료, 없는 종목은 건너뛰기로 정리하고 마친다 |
| 세트 없이 '종목 완료' | "저장한 세트가 없습니다. 이 종목을 건너뛸까요?" | 건너뛰기 |
| 세트가 있는데 '건너뛰기' | "저장한 세트가 N개 있습니다. 여기까지 하고 넘어갈까요?" | 종목 완료 |
| 전날을 안 마친 채 새 날 시작 | "12월 10일 운동을 마치고 넘어갈까요?" | 전날을 `finish?close_open=true`로 마치고, **전날 결과 화면(승급/감량 버튼)을 먼저 보여준 뒤** 새 날을 시작한다. 승급 기회를 놓치지 않게 하려는 것이다 |

- 서버의 409 문구는 그대로 둔다(앱이 확인창을 거치지 않은 요청에 대한 안내).

그 밖에 이 문서에서 정한 것(컨펌 대상):
- 세트 번호는 1부터 `set_count`까지이고, 빈 번호 없이 다음 번호만 새로 저장할 수 있다(2세트 없이 3세트 저장 불가).
- 횟수는 0~100 정수다.
- **종목 상태는 이렇게 바뀐다** (마치기 전):
  - 새 세트를 저장하면: 세트 수가 `set_count`에 닿으면 `DONE`, 아니면 `IN_PROGRESS`. 건너뛴 종목이나 "종목 완료"로 끝낸 종목도 새 세트를 저장하면 다시 이렇게 정해진다.
  - 이미 있는 세트의 횟수를 고치면 상태는 그대로다.
  - 마지막 세트를 지우면 `IN_PROGRESS`가 된다(세트가 0개가 돼도 종목 기록은 남는다).
  - "종목 완료"는 세트가 1개 이상일 때만 된다(세트가 없으면 건너뛰기를 쓴다).
  - "건너뛰기"는 세트가 없을 때만 된다(세트가 있으면 종목 완료를 쓴다).
- 비활성 종목(`active = false`)은 목록에 없고, 기록 요청은 404다.

## 2. 판정 구현

`진행-규칙.md` 5절을 **DB와 상관없는 순수 클래스**(`ProgressJudge`)로 만든다. 입력은 그날 종목 기록(복사된 기준값과 세트), 출력은 버튼 목록이다. 그래서 JUnit으로 모든 경우를 DB 없이 테스트할 수 있다.

- 판정에 쓰는 값은 **그날 기록에 복사된 기준값**이다(`stage`, `min_count`, `target_count`). 버튼을 눌러 현재 상태가 바뀌어도 그날 판정은 그대로다.
- "횟수 증량 경험"은 그날 기록의 `target_count - max_count ≥ 1`로 본다(`max_count`는 `exercise_info`의 현재 값). 테이블을 바꾸지 않으려는 선택이다. 운동 정보의 `max_count`를 바꾸면 그 전 기록의 판정이 달라질 수 있는데, 버튼은 가장 최근 날에만 나오므로 영향이 작다.
- "max 달성"의 세트 수는 `exercise_info.set_count`의 현재 값을 쓴다.
- 무게 버튼이 단계표 끝이면 목록에는 넣되 `available: false`, `reason: "최대 무게"`("최소 무게")로 보낸다.

**버튼이 나오는 날:** 그 날이 마친 날이고, 그 뒤에 운동 날이 없을 때만 실행할 수 있는 버튼을 보낸다(진행 규칙 7절). 이미 누른 버튼(`progress_log`)은 어느 날이든 `done: true`로 같이 보낸다.

## 3. API

모든 JSON 키는 snake_case다. 날짜는 `YYYY-MM-DD`. 기록을 바꾸는 요청은 모두 **그날 화면 전체(4절의 응답)**를 돌려준다. 앱이 응답 하나로 화면을 다시 그리게 하려는 것이다.

| 메서드 | 경로 | 내용 |
| --- | --- | --- |
| GET | `/api/exercises` | 활성 종목의 운동 정보 + 현재 단계/목표 횟수 + 그룹별 현재 무게와 단계표 |
| GET | `/api/workouts/{date}` | 그날 운동 화면 (기록이 없어도 200, 4절) |
| PUT | `/api/workouts/{date}/exercises/{id}/sets/{setNo}` | 세트 저장(새로 또는 횟수 수정). 본문 `{"count": 12}` |
| DELETE | `/api/workouts/{date}/exercises/{id}/sets/{setNo}` | 마지막 세트 삭제 |
| POST | `/api/workouts/{date}/exercises/{id}/done` | 종목 완료 |
| POST | `/api/workouts/{date}/exercises/{id}/skip` | 건너뛰기 |
| POST | `/api/workouts/{date}/finish` | 운동 마치기. `?close_open=true`면 남은 종목을 정리하고 마친다(세트 있으면 완료, 없으면 건너뛰기) |
| POST | `/api/workouts/{date}/actions` | 버튼 실행. 본문 `{"action": "WEIGHT_UP", "weight_type": "W"}` 또는 `{"action": "STAGE2_ENTER", "exercise_id": 1}` |

`DELETE`는 데이터 명세 API 표에 새로 넣는다.

### GET /api/exercises

```json
{
  "groups": [
    { "weight_type": "W", "weight": 8.5, "ladder": [2, 2.5, 4, 5, 6, 7, 8.5, 9.5, 11, 13.5] },
    { "weight_type": "L", "weight": 2.5, "ladder": [ ... ] }
  ],
  "exercises": [
    {
      "id": 1, "name": "인클라인 프레스", "target": "상부 대흉근, 전면 삼각근",
      "setup": "...", "howto": ["팔이 곧게 펴질 때까지 위로 민다", "..."],
      "weight_type": "W", "unilateral": false,
      "min_count": 8, "max_count": 12, "set_count": 3, "sort_order": 1,
      "stage": 1, "extra_count": 0, "target_count": 12
    }
  ]
}
```

## 4. 그날 운동 화면 (GET /api/workouts/{date} 와 모든 변경 요청의 응답)

```json
{
  "reg_dt": "2026-12-23",
  "started": true,
  "finished_at": null,
  "can_start": true,
  "start_blocked_reason": null,
  "unfinished_date": null,
  "can_finish": false,
  "exercises": [
    {
      "exercise_id": 1, "name": "인클라인 프레스", "weight_type": "W", "unilateral": false,
      "status": "IN_PROGRESS",
      "weight": 8.5, "stage": 1, "min_count": 8, "target_count": 12, "set_count": 3,
      "sets": [ { "set_no": 1, "count": 12 }, { "set_no": 2, "count": 11 } ]
    },
    {
      "exercise_id": 2, "name": "원암 덤벨 로우", "status": "NOT_STARTED",
      "weight": 8.5, "stage": 1, "min_count": 10, "target_count": 12, "set_count": 3, "sets": []
    }
  ],
  "actions": [
    {
      "action": "STAGE2_ENTER", "weight_type": "W", "exercise_id": 1,
      "detail": "1→2단계", "available": true, "reason": null, "done": false
    }
  ]
}
```

- `status`: `NOT_STARTED`(종목 기록 없음) / `IN_PROGRESS` / `DONE` / `SKIPPED`. 시작 안 한 종목의 무게/단계/목표는 **현재 상태**로 채운다(미리보기). 시작한 종목은 복사된 기준값이다.
- `started`: 그날 `workout_day`가 있는지. `finished_at`: 마친 시각(안 마쳤으면 null).
- `can_start`, `start_blocked_reason`: 시작 안 한 날에 새로 기록할 수 있는지와 막힌 이유(예: "12월 22일 운동을 아직 마치지 않았습니다. 12월 22일 화면에서 남은 종목을 완료하거나 건너뛴 뒤 '운동 마치기'를 눌러 주세요"). 이미 시작한 날은 `true`.
- `unfinished_date`: 새 날 시작이 "이전 날을 안 마침" 때문에 막혔으면 그 이전 날 날짜, 아니면 null. 앱은 이 날짜로 "마치고 넘어갈까요?"를 묻는다.
- `can_finish`: 안 마친 날이고 모든 활성 종목이 `DONE`이나 `SKIPPED`이면 true.
- `actions`: 2절 규칙. `detail` 예: `"8.5→9.5"`(무게), `"목표 12→13"`(횟수 증량), `"1→2단계"`.

## 5. 에러

R2의 형식(`{status, error, message}`)을 그대로 쓰고, **409 Conflict를 새로 추가**한다.

| 코드 | 경우 |
| --- | --- |
| 400 | 횟수 범위(0~100), 세트 번호 범위(1~set_count)나 빈 번호, 미래 날짜, 잘못된 action 본문 |
| 404 | 없는 종목이나 비활성 종목 |
| 409 | 지금 상태에서 할 수 없는 요청: 새 날 시작이 막힘(1절), 마친 날에 세트 추가/삭제/완료/건너뛰기, 마지막이 아닌 세트 삭제, 세트 없이 종목 완료, 세트가 있는데 건너뛰기, 안 끝난 종목이 있는데 마치기, 이미 마친 날 다시 마치기, 지금 나오지 않는 버튼 실행, 이미 누른 버튼 |

메시지는 앱에 그대로 보여줄 수 있게 한국어 문장으로 쓴다. 사용자가 할 일이 있으면 버튼 이름을 따옴표로 쓰고 "…를 눌러 주세요"로 끝낸다(예: "저장한 세트가 없습니다. 하지 않은 종목은 '건너뛰기'를 눌러 주세요").

## 6. 구현 배치

```
server/src/main/java/com/example/bodyshaper/
  common/    ConflictException 추가, ApiExceptionHandler에 409
  workout/
    (Entity) ExerciseInfo, WeightLadder, WeightState, ExerciseState,
             WorkoutDay, ExerciseRecord, ExerciseSet, ProgressLog (+ 복합키)
    (Repository) 테이블마다
    ProgressJudge      판정 (순수 클래스)
    ExerciseService    GET /api/exercises
    WorkoutService     그날 화면 조립, 세트/완료/건너뛰기/마치기, 버튼 실행
    ExerciseController, WorkoutController, Dto들
```

- 쓰기는 서비스 메서드마다 `@Transactional`이다. 버튼 실행은 상태 변경과 `progress_log` 기록을 한 트랜잭션으로 한다.
- 서버 시각(`created_at`, `finished_at`, "미래 날짜" 판단)은 서버 기기 시간(한국 시간)이다.

## 7. 테스트와 확인

1. **`ProgressJudge` 단위 테스트** (DB 없음). `진행-규칙.md`의 경우를 하나씩 테스트로 옮긴다:
   - min 미달 → 그 그룹은 `무게 감량`만 (다른 그룹은 따로 판정)
   - 그룹 전원 2단계 max → 증량 경험이 없어도 `무게 증량`
   - 증량 경험 + 오늘 2단계 max 조합 → `무게 증량`, 1단계 종목이 섞이면 안 나옴
   - 1단계 max → `2단계 진입`, 2단계 max → `횟수 증량`, 2단계 미달 → 없음
   - L 그룹(한 종목) 2단계 max → 바로 `무게 증량`
   - 세트를 덜 하고 완료 → 승급도 감량도 아님. 건너뛴 종목은 판정에서 빠짐(단, 무게 증량 조건의 "모든 활성 종목"에는 포함)
   - 8절 예시 1~4일을 순서대로
   - 단계표 끝에서 무게 버튼 `available: false`
2. **컨트롤러 테스트** (`@WebMvcTest`): JSON 형식(snake_case), 400/404/409 에러 형식.
3. `gradlew build` 통과(DB 없이).
4. **curl 시나리오** (개발 PC 서버 + DB, 제가 실행):
   - 오늘 날짜로 4종목 세트 저장 → 화면 조회에서 상태와 `can_finish` 확인
   - 마치기 → 버튼 목록 확인 → 버튼 실행 → `GET /api/exercises`에서 단계/무게가 바뀐 것 확인
   - 막히는 경우들이 409로 오는지: 안 마친 날 두고 다음 날 시작, 이전 날짜에 새로 시작, 마친 날에 세트 추가, 같은 버튼 두 번
   - 확인이 끝나면 운동 테이블(기록, 세트, 이력)을 비우고 무게/단계를 시드 초기값으로 되돌린다. 체형기록은 건드리지 않는다.

## 8. 커밋

1. `docs: R5 운동기록 API 단계 문서 추가` (이 문서, data-spec API 표에 DELETE 추가)
2. `feat: 운동 정보와 현재 상태 조회 API 추가` (Entity, `GET /api/exercises`)
3. `feat: 진행 규칙 판정과 테스트 추가` (`ProgressJudge`)
4. `feat: 운동기록 API 추가` (그날 화면, 세트, 완료, 건너뛰기, 마치기, 409)
5. `feat: 결과 버튼 실행 API 추가`
6. `docs: R5 완료 반영` (data-spec, CLAUDE.md)

끝나면 푸시한다.

## 9. 하지 않는 것

- 앱 화면(R6 운동기록, R7 결과 버튼)
- 운동 정보 수정 API(종목 추가/비활성은 DB에서 직접)
- 미니PC 배포(R9)
