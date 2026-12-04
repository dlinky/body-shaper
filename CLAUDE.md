# CLAUDE.md

이 파일은 Claude Code가 이 프로젝트를 이해하기 위한 기록이다. 프로젝트 상태나 결정이 바뀌면 이 파일도 같이 고친다.

## 사용자와 협업 방식 (가장 중요)

- 사용자는 풀스택 국비학원 수강생이다. Spring 기반 과정이고, 현재 HTML 기초를 끝낸 정도다.
- 경력: 2021~2022년에 AI와 Python 데이터 처리 툴을 조금 다뤘다. 2023년 이후로는 손코딩을 거의 하지 않았다.
- **이 프로젝트는 사용자가 직접 구현한다.** 목적은 개발 실력 향상이다.
  - 코드를 대신 짜주지 않는다. 힌트, 개념 설명, 관례("보통 어떻게 하는지")를 알려주고, 짧은 예시는 개념을 보여주는 용도로만 쓴다.
  - 사용자가 명시적으로 요청할 때만 코드 파일을 직접 수정한다. 문서(docs/, CLAUDE.md)는 요청이 있으면 작성한다.
  - 버그를 찾으면 고친 코드를 바로 주지 말고 위치와 원인을 짚어준다.
- 답변은 한국어로 한다. 학원 진도(Spring, JPA/MyBatis, REST)와 연결해서 설명하면 좋다.
- 사용자는 범위가 넓어지면 막히는 경향이 있다(2026-11-26 "현타"). 작업은 "끝났다는 기준"이 한 줄로 분명한 작은 단위로 나눠 제안한다.

## 프로젝트 개요

**Body-Shaper**: 개인용 체형관리 웹앱이다. 사용자가 실제로 쓰려고 만든다.

| 탭 | 기능 | 상태 |
| --- | --- | --- |
| 기록하기 | 하루치 체형기록과 운동기록 입력 | 서버 전송 완료, DB 저장 전 |
| 대시보드 | 목표치 대비 진행도 (꺾은선 차트, 방사형 차트) | 미착수 |
| 체형기록 | 체형기록 추이 | 미착수 |
| 운동기록 | 운동기록 추이 | 미착수 |

## 기술 스택과 구조

- 프론트엔드는 순수 HTML/CSS/JS로 만든다(프론트 프레임워크 없음). 모바일 기준이다(`max-width: 480px`).
- 백엔드는 Spring Boot(Gradle)다. 2026-12-03에 프론트 파일을 `src/main/resources/static/`으로 옮겼다. Spring을 실행하고 `http://localhost:8080`으로 연다. `file://`로 열면 fetch가 실패한다.
- `build.gradle`에는 webmvc와 mysql-connector가 있다. JPA 의존성은 아직 없다. Spring Boot 4.2라서 Jackson 3이 쓰인다. Jackson 3은 기본형(`int`, `float`) 필드에 null이 들어오면 에러를 낸다.

```
src/main/resources/
  application.yaml          서버 설정 (port 8080, Jackson SNAKE_CASE)
  static/
    index.html              화면 (기록하기 탭만 구현됨, 하단 네비게이션 bottom-nav)
    css/style.css           스타일
    js/app.js               로직: 입력값을 모아 POST /api/save로 전송
    const.json              고정 데이터: exercise_info, goal(init/min/goal/challenge), exercise_weight
    sample.json             기록 샘플 데이터
    resources/icon/         네비게이션 아이콘 (png, CSS filter로 흰색 처리)
src/main/java/com/example/bodyshaper/
  DataController.java       POST /api/save, 받은 요청을 콘솔에 찍고 그대로 돌려줌 (DB 저장 없음)
  DataRequest.java          요청 DTO (regDt, bodyData, exerciseData)
  BodyData.java             체형기록 DTO
  Exercise.java             운동기록 한 행 DTO (count_n은 @JsonProperty로 매핑)
docs/
  data-spec.md      데이터 명세 (테이블: body_record, exercise_info, exercise_record, goal)
  layout-spec.md    레이아웃 명세 (일부 내용이 실제 구현과 다름, 아래 참고)
  중간점검-브리핑.md  2026-11-26 중간점검: 잘한 점, 문제점, 로드맵
  커밋 가이드.md     커밋 규칙
  개발일지.md        일일 작업 기록
```

## 확정된 결정

- **밀어버리지 않고 범위를 줄여 마무리한다**(2026-11-26). docs/, const.json, 체형 폼 HTML, CSS는 살린다. app.js와 운동 입력 영역은 새로 작성한다.
- **저장소: localStorage를 쓰지 않고 서버(Spring + DB)에 저장한다(2026-12-04).** 처음에는 localStorage에 저장했지만, 5-2단계에서 서버 전송으로 바꾸면서 localStorage 코드를 모두 지웠다. JSON 파일은 읽기 전용(const.json)으로만 쓴다.
- **백엔드와 배포(2026-12-03): Spring Boot + JPA로 만들고, 집의 미니PC를 서버로 쓴다.** 서비스가 100% 안정적일 필요는 없기 때문이다. Vercel과 Supabase는 쓰지 않기로 했다. 이 프로젝트는 기능이 단순해서 MyBatis 대신 JPA를 쓴다.
- **네이밍:** 코드 안의 이름(JS 변수, Java 필드)은 camelCase로 쓴다. 코드 밖으로 나가는 데이터의 키(JSON, DB 컬럼)는 명세 그대로 snake_case로 쓴다. 변환 딕셔너리는 만들지 않는다. Spring에서는 Jackson `SNAKE_CASE` 설정(JSON)과 JPA 기본 네이밍 전략(필드 camelCase를 컬럼 snake_case로 변환)으로 자동 변환한다.
  - 자동 변환이 안 되는 `count_1`~`count_3`(Java 필드 `count1` 등)은 `@JsonProperty`로 직접 지정한다. DB 컬럼에도 같은 예외 처리가 필요하다(5-4).
  - Java 필드를 snake_case로 쓰지 않는 이유: Spring Data JPA는 메서드 이름(`findByReg_dt`)의 `_`를 속성 경로 구분자로 해석한다.
- **HTML id는 명세의 필드명과 같게 둔다**(`weight`, `vfl` 등). 반복문으로 바로 매핑하기 위해서다.
- **운동 입력 행은 `const.json`의 `exercise_info`로 JS에서 동적으로 생성한다**(하드코딩 금지). 운동 식별에는 데이터의 `id`를 그대로 쓴다.
- 증감값(어제 대비, 지난주 대비)은 저장하지 않고 계산만 한다.
- body_record는 하루 1건이다. 같은 날짜로 다시 저장하면 덮어쓴다.
- **API 요청 형식(2026-12-04): 체형기록과 운동기록을 `POST /api/save` 한 번으로 보낸다.**
  - 형식: `{ "reg_dt": "...", "body_data": { 체형 필드 }, "exercise_data": [ { exercise_id, weight, count_1, ... } ] }`
  - 키가 고정된 구조를 골랐다. 이렇게 하면 Java에서 Map 없이 record와 List로 받을 수 있고, `exercise_data`의 각 항목이 DB 한 행과 같은 모양이 된다.
  - `reg_dt`는 지금은 JS가 오늘 날짜(KST)로 정해서 보낸다. 명세는 `docs/data-spec.md`의 "API 요청 형식"에 있다.
- 세트 수(`set_count`)가 2인 운동은 `count_3`을 보내지 않는다. Java에서는 `Integer`로 받아 null이 되고, DB에서도 null로 둔다.
- **빈 입력칸은 null로 저장한다(2026-12-04).** 측정을 깜빡해서 값이 없는 날이 있을 수 있기 때문이다. 0으로 저장하면 차트에 0kg이 찍힌다. 아직 구현하지 않았다(아래 이슈 참고).
- **백엔드(5단계)를 3·4단계보다 먼저 한다(2026-12-03).** 이미 Spring으로 이전했기 때문이다. 이렇게 하면 탭 화면을 localStorage용과 API용으로 두 번 짜지 않아도 된다.

## 데이터 규칙

- 날짜는 `yyyy-MM-dd` 문자열, 시각은 24시간제 `HH:mm` 문자열로 저장한다(Java 패턴 표기 기준, `hh`는 12시간제라 쓰지 않는다).
- 숫자는 number 타입으로 저장한다(`input.value`는 문자열이라 변환이 필요하다). 체크박스는 boolean으로 저장한다.
- 자세한 필드는 `docs/data-spec.md`를 기준으로 한다. 명세와 코드가 다르면 **명세를 먼저 고치고 코드를 고친다.**

## 알려진 불일치와 이슈 (0단계에서 정리 예정)

- `sample.json`의 키는 `body_table`/`exercise_table`인데 명세는 `body_record`/`exercise_record`다. 또 `exercise_table`은 배열이 아니라 하루치 객체 하나다.
- layout-spec은 사이드바와 햄버거 메뉴를 기준으로 쓰여 있지만, 실제로는 bottom-nav로 바뀌었다. 메뉴명도 "데이터 입력"에서 "기록하기"로 바뀌었다.
- layout-spec의 `status: draft|saved` 필드가 data-spec에는 없다.
- 화면의 "단계(Level)"와 const.json의 `exercise_weight`가 명세에 없다.
- 방사형 차트 축에는 "체지방률"이라고 되어 있는데 데이터는 체지방량(kg)이다. 보정 공식은 시작값과 목표값이 같으면(가슴둘레 97) 0으로 나누게 된다.
- 빈 입력칸을 null로 저장하는 결정이 아직 구현되지 않았다. 지금은 빈칸이 숫자 0, 시각 `""`으로 서버에 도착한다(2026-12-04 확인).
  - JS: `Number("")`는 0을 반환한다.
  - Java: `BodyData`의 `float`, `Exercise`의 `int` 같은 기본형은 null을 담을 수 없다.
  - 명세(`data-spec.md`)에도 null 허용 필드가 아직 표시되지 않았다. 명세를 먼저 고친다.
- `Exercise.weight`가 `int`라서 소수 무게(2.5kg)를 받을 수 없다. 소수 무게를 쓸지는 사용자가 정한다.
- `DataController`의 try/catch는 JSON 파싱 에러를 잡지 못한다. 파싱 에러는 메서드가 실행되기 전에 나기 때문이다.
- `build.gradle`에 JPA 의존성이 없다(5-3/5-4에서 추가).
- `data-spec.md` API 표의 `body_data` 설명을 "body_record 필드(reg_dt 제외)"처럼 구체적으로 적으면 좋다(선택).

## 로드맵

| 단계 | 목표 | 끝났다는 기준 |
| --- | --- | --- |
| 0 | 문서 정리 | 명세와 sample.json의 이름과 구조가 일치 |
| 1 | 체형기록 저장 | 저장 후 새로고침해도 localStorage에 데이터가 남아 있음 |
| 2 | 운동기록 저장 | const.json으로 운동 행 자동 생성, 저장 |
| 3 | 체형기록 탭 | 날짜별 기록이 표로 표시됨 |
| 4 | 대시보드 | 체중 꺾은선 차트와 목표선 (Chart.js 등) |
| 5 | 백엔드 | Spring Boot + JPA로 이전하고 미니PC에 배포 |
| + | 보류 | 임시저장/수정 상태, 비교 어노테이션, 방사형 차트 |

**현재 단계:** 5-2 완료(2026-12-04, Spring 콘솔에서 `DataRequest` 전체 값 수신 확인). 다음은 5-3 MySQL 연결이다. 5-4 전에 빈칸 null 처리를 하는 것이 좋다. 1·2단계는 2026-12-03에 localStorage로 완료했지만, 이후 저장소를 서버로 바꿨다. 0단계 문서 정리는 완료 여부를 확인하지 못했다.

5-1(GET으로 JSON 확인)은 따로 하지 않고, 5-2에서 POST 응답을 확인하는 것으로 대신했다.

| 단계 | 할 일 | 끝났다는 기준 |
| --- | --- | --- |
| 5-1 | 컨트롤러만 (DB 없이) | 브라우저에서 `/api/...`에 들어가면 JSON이 보임 |
| 5-2 | 프론트에서 POST로 보내기 | 저장 버튼을 누르면 Spring 콘솔에 받은 값이 찍힘 |
| 5-3 | MySQL 연결 | 앱이 에러 없이 실행됨 |
| 5-4 | Entity, Repository로 저장 | DB에서 `SELECT`로 저장된 행이 보임 |
| 5-5 | GET으로 불러오기 | 새로고침하면 DB 값이 화면에 채워짐 |
| 5-6 | 운동기록에 같은 과정 반복 | 5-2~5-5를 운동기록으로 통과 |

## 작업 규칙

- 커밋은 `docs/커밋 가이드.md`의 Conventional Commits를 따른다(feat/fix/docs/style/refactor/test/chore). 한 커밋에는 한 종류의 변경만 담는다.
- 커밋과 푸시는 사용자가 요청할 때만 한다.
- 단계를 끝내거나 중요한 결정을 내리면 이 파일의 "확정된 결정", "알려진 이슈", "현재 단계"를 갱신한다.
