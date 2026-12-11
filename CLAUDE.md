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
| 기록하기 | 하루치 체형기록과 운동기록 입력 | 날짜별 저장과 불러오기, 빈 칸 표시 완료 |
| 대시보드 | 목표치 대비 진행도 (꺾은선 차트, 방사형 차트) | 미착수 |
| 체형기록 | 체형기록 추이 | 미착수 |
| 운동기록 | 운동기록 추이 | 미착수 |

## 기술 스택과 구조

- 프론트엔드는 순수 HTML/CSS/JS로 만든다(프론트 프레임워크 없음). 모바일 기준이다(`max-width: 480px`).
- 백엔드는 Spring Boot(Gradle)다. 2026-12-03에 프론트 파일을 `src/main/resources/static/`으로 옮겼다. Spring을 실행하고 `http://localhost:8080`으로 연다. `file://`로 열면 fetch가 실패한다.
- `build.gradle`에는 webmvc, data-jpa, mysql-connector가 있다. Spring Boot 4.2라서 Jackson 3이 쓰인다. Jackson 3은 기본형(`int`, `float`) 필드에 null이 들어오면 에러를 낸다.
- DB는 로컬 MySQL 8.0이고, DB 이름은 `body_shaper`다. 앱은 전용 계정 `bodyshaper`로 접속한다(root 사용 안 함). 비밀번호는 프로젝트 최상위의 `.env`(`DB_PASSWORD=...`, gitignore 대상)에 있다. yaml에서 `spring.config.import: optional:file:.env[.properties]`로 불러온다.

```
Schema.sql                  DB와 테이블 생성 SQL (Workbench에서 root로 직접 실행)
.env                        DB_PASSWORD (커밋 안 됨)
src/main/resources/
  application.yaml          서버 설정 (port 8080, Jackson SNAKE_CASE, datasource, ddl-auto: validate)
  static/
    index.html              화면 (기록하기 탭만 구현됨, 하단 네비게이션 bottom-nav)
    css/style.css           스타일
    js/app.js               로직: 날짜 입력칸의 날짜로 GET /api/load 해서 폼 채우기(updateForm), 입력값을 모아 POST /api/save로 전송(saveRecord)
    const.json              고정 데이터: exercise_info, goal(init/min/goal/challenge), exercise_weight
    sample.json             기록 샘플 데이터
    resources/icon/         네비게이션 아이콘 (png, CSS filter로 흰색 처리)
src/main/java/com/example/bodyshaper/
  DataController.java       POST /api/save, GET /api/load?regDt=yyyy-MM-dd. HTTP 요청만 받아 RecordService를 호출함
  RecordService.java        @Service. save(): 한 트랜잭션으로 저장. load(): @Transactional(readOnly = true), 그날 기록을 DataRequest 모양으로 반환
  DataRequest.java          요청/응답 DTO (regDt: LocalDate, bodyData, exerciseData). 이름과 달리 응답에도 쓴다
  BodyData.java             체형기록 DTO (record, wakeup/sleep: LocalTime, 숫자는 Float)
  Exercise.java             운동기록 한 행 DTO (record, weight: Float, count_n은 Integer + @JsonProperty)
  BodyDataEntity.java       body_record Entity (@Id regDt, 생성자 (LocalDate, BodyData), toBodyData())
  BodyDataRepository.java   JpaRepository<BodyDataEntity, LocalDate>
  ExerciseEntity.java       exercise_record Entity (@EmbeddedId id, count_n은 @Column(name="count_n"), toExercise())
  ExerciseEntityPK.java     복합키 (@Embeddable, regDt + exerciseId, equals/hashCode, getter)
  ExerciseRepository.java   JpaRepository<ExerciseEntity, ExerciseEntityPK>, List findByIdRegDt(LocalDate)
docs/
  data-spec.md      데이터 명세 (테이블: body_record, exercise_info, exercise_record, goal)
  layout-spec.md    레이아웃 명세 (일부 내용이 실제 구현과 다름, 아래 참고)
  중간점검-브리핑.md  2026-11-26 중간점검: 잘한 점, 문제점, 로드맵
  미니PC-배포-가이드.md  5-6 배포 체크리스트 (Java 25, MySQL, Tailscale, Cloudflare DNS, 자동 실행)
  리팩토링-브리핑.md  6단계: 다음 프로젝트에서 다르게 해볼 것 (적용하지 않음, 참고용)
  커밋 가이드.md     커밋 규칙
  개발일지.md        일일 작업 기록
```

## 확정된 결정

- **밀어버리지 않고 범위를 줄여 마무리한다**(2026-11-26). docs/, const.json, 체형 폼 HTML, CSS는 살린다. app.js와 운동 입력 영역은 새로 작성한다.
- **저장소: localStorage를 쓰지 않고 서버(Spring + DB)에 저장한다(2026-12-04).** 처음에는 localStorage에 저장했지만, 5-2단계에서 서버 전송으로 바꾸면서 localStorage 코드를 모두 지웠다. JSON 파일은 읽기 전용(const.json)으로만 쓴다.
- **백엔드와 배포(2026-12-03): Spring Boot + JPA로 만들고, 집의 미니PC를 서버로 쓴다.** 서비스가 100% 안정적일 필요는 없기 때문이다. Vercel과 Supabase는 쓰지 않기로 했다. 이 프로젝트는 기능이 단순해서 MyBatis 대신 JPA를 쓴다.
- **네이밍:** 코드 안의 이름(JS 변수, Java 필드)은 camelCase로 쓴다. 코드 밖으로 나가는 데이터의 키(JSON, DB 컬럼)는 명세 그대로 snake_case로 쓴다. 변환 딕셔너리는 만들지 않는다. Spring에서는 Jackson `SNAKE_CASE` 설정(JSON)과 JPA 기본 네이밍 전략(필드 camelCase를 컬럼 snake_case로 변환)으로 자동 변환한다.
  - 자동 변환이 안 되는 `count_1`~`count_3`(Java 필드 `count1` 등)은 직접 지정한다. JSON 쪽(DTO)은 Jackson의 `@JsonProperty`, DB 쪽(Entity)은 JPA의 `@Column(name=...)`을 쓴다. 경계마다 담당 라이브러리가 다르기 때문이다.
  - Java 필드를 snake_case로 쓰지 않는 이유: Spring Data JPA는 메서드 이름(`findByReg_dt`)의 `_`를 속성 경로 구분자로 해석한다.
- **HTML id는 명세의 필드명과 같게 둔다**(`weight`, `vfl` 등). 반복문으로 바로 매핑하기 위해서다.
- **운동 입력 행은 `const.json`의 `exercise_info`로 JS에서 동적으로 생성한다**(하드코딩 금지). 운동 식별에는 데이터의 `id`를 그대로 쓴다.
- 증감값(어제 대비, 지난주 대비)은 저장하지 않고 계산만 한다.
- body_record는 하루 1건이다. 같은 날짜로 다시 저장하면 덮어쓴다.
- **API 요청 형식(2026-12-04): 체형기록과 운동기록을 `POST /api/save` 한 번으로 보낸다.**
  - 형식: `{ "reg_dt": "...", "body_data": { 체형 필드 }, "exercise_data": [ { exercise_id, weight, count_1, ... } ] }`
  - 키가 고정된 구조를 골랐다. 이렇게 하면 Java에서 Map 없이 record와 List로 받을 수 있고, `exercise_data`의 각 항목이 DB 한 행과 같은 모양이 된다.
  - `reg_dt`는 날짜 입력칸의 값을 보낸다(2026-12-10, 5-5b). 명세는 `docs/data-spec.md`의 "API 요청 형식"에 있다.
- 세트 수(`set_count`)가 2인 운동은 `count_3`을 보내지 않는다. Java에서는 `Integer`로 받아 null이 되고, DB에서도 null로 둔다.
- **빈 입력칸은 null로 저장한다(2026-12-04).** 측정을 깜빡해서 값이 없는 날이 있을 수 있기 때문이다. 0으로 저장하면 차트에 0kg이 찍힌다. 2026-12-04에 구현했다. JS는 빈 값과 0을 null로 바꾸고, Java는 숫자 필드를 모두 래퍼 타입(`Float`, `Integer`)으로 받는다. 체크박스(`boolean`)는 항상 true/false로 온다. 참고로 실제 0을 입력해도 null이 된다.
- **유스케이스(2026-12-04): 하루 기록은 여러 번에 나눠 입력한다.**
  - 체형기록은 일부를 아침에 입력한다(필수). 나머지는 저녁에 입력하거나 빼먹을 수 있다.
  - 운동기록은 아침에 못 하면 저녁에 입력한다. 컨디션 때문에 세트 2, 3이 비어 있을 수 있다.
  - 그래서 저장 버튼이 임시저장 역할도 한다. 빈 칸이 있어도 저장을 막지 않는다.
  - **빈 칸 표시(2026-12-10, 5-5c):** 목적은 "오늘 아직 측정하지 못한 항목"을 보는 것이다. 지나간 날 빠뜨린 측정은 다시 잴 수 없어서 표시해도 의미가 없다. 그래서 기준은 "필수 여부"가 아니라 "**기록이 있는 날**에 null인 칸"이다. 기록이 아예 없는 날과 그날 기록하지 않은 운동 행은 표시하지 않는다. 명세에 필수 열은 두지 않는다. 표시는 CSS 클래스 `input-blank`로 하고, `updateForm` 시작 때 `reset()`과 함께 모두 지운다.
  - 빨간색 표시는 null을 대신하지 않는다. 불러온 값이 null이어야 "입력 안 함"을 판단할 수 있다.
  - 주의: 하루 1건을 덮어쓰기 때문에, 폼이 빈 상태로 다시 저장하면 앞서 입력한 값이 null로 덮인다. 그래서 임시저장은 5-5(그날 기록 불러와서 폼 채우기)가 있어야 안전하다. 2026-12-10에 불러오기와 아래 "불러오기 실패 시 저장 막기"로 해결했다.
- **밀린 입력은 날짜 입력칸으로 처리한다(2026-12-04).** `<input type="date">`를 두고 기본값을 오늘로 한다. `reg_dt`는 이 입력칸의 값을 쓴다. 다음날 밀린 입력, 자정 넘어 기록하는 경우, 지난 기록 수정을 모두 해결한다. "새벽 4시 전은 전날" 같은 하루 경계 방식은 쓰지 않는다. 입력칸과 기본값(오늘)은 2026-12-04에 추가했다. 날짜를 바꾸면 그날 기록을 불러오고 그 날짜로 저장하는 동작은 2026-12-10에 구현했다(5-5b). 기본값(오늘)은 `init`에서 한 번만 정하고, 날짜 `change` 이벤트는 `updateForm`(불러오기)만 부른다.
- **불러오기는 "폼을 비우고 나서 채운다"(2026-12-10).** 응답에 있는 값만 채우면, 응답에 없는 행(그날 기록하지 않은 운동)이나 `body_data: null`인 날에 이전 날짜의 값이 남는다. 이 상태로 저장하면 다른 날짜에 잘못된 기록이 들어간다. 그래서 `updateForm`은 fetch 전에 `bodyForm.reset()`, `exerciseForm.reset()`으로 폼을 비운다. 날짜 입력칸은 두 `<form>` 밖에 있어서 reset의 영향을 받지 않는다.
- **불러오기에 실패하면 저장 버튼을 막는다(2026-12-10).** 불러오기에 실패하면 폼이 빈칸이 된다. 이때 저장하면 그날 DB 기록이 null로 덮인다. 그래서 불러오기를 시작할 때 `saveBtn.disabled = true`로 막고, 성공했을 때만 연다. 응답 실패(`response.ok`가 false)와 서버 연결 실패(fetch reject, try/catch) 모두 해당한다.
- **운동기록 응답은 `exercise_id`로 `const.json`의 운동과 매칭한다(2026-12-10).** 응답 배열의 순서나 개수를 가정하지 않는다(`find` 사용). 서버 응답의 키는 `exercise_id`, `const.json`의 키는 `id`로 이름이 다르다.
- **테이블은 `Schema.sql`로 직접 만든다(2026-12-04).** JPA `ddl-auto`는 `validate`로 설정했다(2026-12-05). Entity와 테이블이 다르면 앱이 시작하면서 알려준다.
- **DB 타입(2026-12-04):** `reg_dt`는 `DATE`(Java `LocalDate`), `wakeup`/`sleep`은 `TIME`(Java `LocalTime`), 측정값과 무게는 `FLOAT`(Java `Float`), 횟수는 `INT`(Java `Integer`)다. `reg_dt`와 `exercise_id` 외에는 모두 null을 허용한다(빈칸 null 결정). PK는 `body_record(reg_dt)`, `exercise_record(reg_dt, exercise_id)`다. JSON에서는 날짜와 시각을 계속 문자열로 주고받으므로 명세의 string 표기는 그대로 둔다.
- **운동 무게는 소수를 허용한다(2026-12-04).** 2.5kg 같은 무게가 있기 때문이다.
- **DB 계정은 최소 권한으로 쓴다(2026-12-04).** 앱 계정 `bodyshaper`는 `localhost`에서만 접속하고, `body_shaper` 스키마의 데이터 읽기/쓰기 권한만 가진다. 테이블 생성과 변경은 root가 `Schema.sql`로 한다.
- **DTO와 Entity는 분리한다(2026-12-05).** DTO(record)는 API로 주고받는 모양이고, Entity(class)는 테이블 한 행의 모양이다. 둘의 모양이 다르기 때문이다. 예를 들어 `reg_dt`는 요청에서는 바깥에 한 번만 있지만 테이블에서는 행마다 있다. Entity는 `(LocalDate regDt, DTO)`를 받는 생성자로 만들고, JPA용으로 `protected` 기본 생성자를 둔다.
- **운동기록 복합키는 `@EmbeddedId`로 매핑한다(2026-12-05).** 키 클래스 `ExerciseEntityPK`는 `@Embeddable`, `Serializable`, `protected` 기본 생성자, `equals`/`hashCode`를 갖춘다.
- **조회 API(2026-12-07): `GET /api/load?regDt=yyyy-MM-dd`.** `@RequestParam`을 쓴다. 쿼리 이름은 Jackson 설정과 무관해서 Java 매개변수 이름(`regDt`) 그대로다. 응답은 저장 요청과 같은 모양(`reg_dt`, `body_data`, `exercise_data`)이다. 기록이 없는 날은 `body_data: null`, `exercise_data: []`다.
  - Entity → DTO 변환은 Entity 안의 `to...()` 메서드로 한다(저장 때의 "DTO를 받는 생성자"와 반대 방향).
  - 체형기록은 `findById(...).map(Entity::to...).orElse(null)`, 운동기록은 `findByIdRegDt(...).stream().map(...).toList()`로 꺼낸다.
  - 운동기록은 운동 id를 하나씩 돌리지 않고, 복합키 안의 `regDt`로 한 번에 조회한다(Spring Data 메서드 이름 쿼리, 경로는 필드 이름 `id` + `RegDt`). 쿼리 1번이고, 서버가 프론트의 `const.json`에 의존하지 않는다.
- **계층: Controller → Service → Repository(2026-12-06).** 컨트롤러는 HTTP만 다루고(`@RequestBody` 등 웹 어노테이션은 여기에만 둔다), 서비스는 업무 로직(DTO를 Entity로 바꿔 저장)을 맡는다.
- **저장은 하나의 트랜잭션으로 묶고, 실패를 삼키지 않는다(2026-12-07).**
  - `RecordService.save`에 Spring의 `@Transactional`(`org.springframework.transaction.annotation`)을 붙였다.
  - 서비스에서 try/catch로 예외를 잡지 않는다. catch가 예외를 삼키면 메서드가 정상 종료로 처리되어 commit된다. 2026-12-06 실험에서 체형기록만 바뀐 반쪽 저장과 200 응답을 확인했다.
  - 예외가 컨트롤러 밖으로 나가면 Spring이 500으로 응답한다. JS는 `fetch`가 500에서도 reject하지 않으므로 `response.ok`로 실패를 확인한다.
- **외부 접속은 Tailscale로만 한다(2026-12-10).** 앱에 로그인이 없다. 사용자의 기준은 "셸 탈취 같은 보안사고만 없으면 로그인은 필요 없다"이다. 포트포워딩으로 공개하면 누구나 기록을 읽고 덮어쓸 수 있고, Spring/Tomcat 취약점에 그대로 노출된다. 그래서 Tailscale로 내 기기만 접속하게 한다.
  - 포트포워딩, Tailscale Funnel, Cloudflare 프록시(주황 구름), Cloudflare Tunnel은 쓰지 않는다.
  - 도메인: 사용자가 Cloudflare에서 관리하는 도메인에 A 레코드(DNS only)를 만들어 미니PC의 Tailscale IP(`100.x.y.z`)를 가리킨다. 문서에는 실제 도메인을 적지 않고 `body.<도메인>`으로 쓴다.
  - MySQL 3306은 외부에 열지 않는다. 앱은 관리자 권한으로 실행하지 않는다.
- **실행 환경은 Java 25다(2026-12-10).** `build.gradle` toolchain이 25라서 jar도 25로 컴파일된다(class file version 69). 개발 PC는 `JAVA_HOME`이 jdk-25지만 PATH에서는 Adoptium 17이 먼저 잡혀서, `java -jar`로 실행하면 `UnsupportedClassVersionError`가 난다. 이때는 25의 경로를 직접 지정해서 실행한다. 미니PC에는 25 이상을 설치한다.
- **`.env`는 실행한 위치(현재 폴더)를 기준으로 찾는다.** 프로젝트 최상위에 `.env`를 두고 그 폴더에서 실행한다. 작업 스케줄러로 실행할 때는 "시작 위치"를 지정한다.
- **미니PC에서는 clone해서 직접 빌드한다(2026-12-11).** jar를 옮기지 않고 `git pull` + `gradlew bootJar`로 업데이트한다. 그래서 미니PC에는 JRE가 아니라 JDK 25가 필요하다. `build`는 contextLoads 테스트가 DB를 요구하므로 `bootJar`를 쓴다. `.env`는 개발 PC에서 scp로 복사했다(원격 경로는 `C:/...` 형식, `/c/...`는 Git Bash 전용 표기라 원격에서 안 통함).
- **미니PC 자동 실행은 `.bat` + 작업 스케줄러로 한다(2026-12-11).** `.bat`은 `cd /d "%~dp0"`으로 자기 폴더(프로젝트 최상위)로 이동한 뒤 jar를 실행한다. Win+R이나 작업 스케줄러는 현재 폴더가 달라서 `.env`를 못 찾고 부팅 중에 종료됐기 때문이다. 작업은 "시스템 시작 시" + "로그온 여부에 관계없이 실행"이다. 이 옵션을 쓰려고 미니PC 계정에 비밀번호를 추가했다. 자세한 설정은 배포 가이드 9~10번에 있다.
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
- 저장 버튼이 `disabled`일 때 CSS 표시가 없다. 막혀 있어도 겉모습이 같으면 고장 난 것처럼 보일 수 있다. `.save-btn:disabled`로 흐리게 처리하는 것을 고려한다(선택).
- `updateForm`에서 `saveBtn.disabled = false`가 폼 채우기보다 앞에 있다. 그 뒤(`response.json()`, 폼 채우기)에서 에러가 나면 빈 폼인데 버튼이 열린 상태가 된다. 버튼을 여는 줄을 함수 맨 끝으로 옮기면 안전하다(선택).
- 응답에 `const.json`에 없는 `exercise_id`가 있으면(운동을 const.json에서 뺀 경우) `find`가 `undefined`를 돌려줘 TypeError가 난다(선택, 운동 목록을 바꿀 때 고려).
- `DataRequest`가 응답에도 쓰여서 이름과 역할이 어긋난다. `RecordDto`처럼 바꾸는 것을 고려한다(선택).
- 저장에 성공해도 화면에 아무 표시가 없다. 실패만 alert로 알린다(선택, 써보고 정한다).
- `spring.jpa.open-in-view` 경고가 뜬다. REST API만 쓰므로 보통 `false`로 끈다(선택).
- MySQL `FLOAT`는 근사값이라 70.3이 70.30000305처럼 읽힐 수 있다. 측정값은 보통 `DECIMAL`을 쓴다. 바꿀지는 사용자가 정한다(선택).
- `data-spec.md` API 표의 `body_data` 설명을 "body_record 필드(reg_dt 제외)"처럼 구체적으로 적으면 좋다(선택).

## 로드맵

| 단계 | 목표 | 끝났다는 기준 |
| --- | --- | --- |
| 0 | 문서 정리 | 명세와 sample.json의 이름과 구조가 일치 |
| 1 | 체형기록 저장 | 저장 후 새로고침해도 localStorage에 데이터가 남아 있음 |
| 2 | 운동기록 저장 | const.json으로 운동 행 자동 생성, 저장 |
| 3 | 체형기록 탭 | 날짜별 기록이 표로 표시됨 (보류) |
| 4 | 대시보드 | 체중 꺾은선 차트와 목표선 (Chart.js 등) (보류) |
| 5 | 백엔드 | Spring Boot + JPA로 이전하고 미니PC(Windows)에 배포 |
| 6 | 리팩토링 검토 (마지막 단계) | 리팩토링해볼 만한 부분을 정리한 브리핑 문서가 `docs/`에 있음 (완료) |
| + | 보류 | 비교 어노테이션, 방사형 차트 (임시저장/수정 상태는 5-5로 옮김) |

**범위 확정(2026-12-10): 미니PC 배포(5-6)와 리팩토링 검토 브리핑(6단계)을 마지막으로 프로젝트를 마무리한다.** 공부 겸 직접 쓰려고 만든 앱이고 취업용 포트폴리오로 쓸 계획은 없어서, 기록하기 탭만으로 충분하다고 판단했다. 3·4단계(체형기록 탭, 대시보드)는 보류한다. 6단계의 브리핑 문서는 리팩토링을 직접 적용하는 게 아니라 "해볼 만한 부분"을 검토해 정리하는 것이다(예: 알려진 이슈의 선택 항목, `DataRequest` 이름, keys 배열 중복 등).

**현재 단계:** 5-5a와 5-5b 완료(2026-12-10). 새로고침하면 그날 기록(세트 횟수 포함)이 폼에 채워진다. 날짜를 바꾸면 폼을 비우고 그날 기록을 불러오며, 그 날짜로 저장된다. 기록이 없는 날은 빈 폼이 되고, 불러오기에 실패하면 저장 버튼이 막힌다. 사용자가 확인 시나리오(저장 → 새로고침 → 기록 없는 날로 이동 → 일부 저장 → 날짜 왕복)를 통과했다. 5-5c(빈 칸 표시)도 같은 날 완료해서 5-5 전체가 끝났다. 남은 일은 5-6(미니PC 배포)과 6단계(리팩토링 검토 브리핑)다. 5-6a(jar 빌드와 로컬 실행)는 2026-12-10에 완료했다. 2026-12-11에 미니PC에서 clone, 빌드, `.env` 복사, MySQL 준비를 마치고, `.bat` + 작업 스케줄러로 실행되는 것까지 확인했다. 같은 날 5-6c(Tailscale과 도메인으로 휴대폰 접속)와 5-6d(재부팅 후 자동 실행)도 사용자가 확인해서 5-6과 5단계가 끝났다. 6단계(리팩토링 검토 브리핑)도 2026-12-11에 `docs/리팩토링-브리핑.md`로 완료해서 **프로젝트를 마무리했다.** 리팩토링은 이 프로젝트에 적용하지 않고, 사용자가 새 프로젝트에서 처음부터 해보기로 했다. 1·2단계는 2026-12-03에 localStorage로 완료했지만, 이후 저장소를 서버로 바꿨다. 0단계 문서 정리는 완료 여부를 확인하지 못했다.

5-1(GET으로 JSON 확인)은 따로 하지 않고, 5-2에서 POST 응답을 확인하는 것으로 대신했다. 체형기록과 운동기록을 한 요청으로 보내기로 해서, 5-4와 5-5는 처음부터 두 기록을 함께 다룬다(기존 5-6 "운동기록 반복"은 없앴다).

| 단계 | 할 일 | 끝났다는 기준 |
| --- | --- | --- |
| 5-1 | 컨트롤러만 (DB 없이) | 5-2로 대체함 |
| 5-2 | 프론트에서 POST로 보내기 | 저장 버튼을 누르면 Spring 콘솔에 받은 값이 찍힘 (완료) |
| 5-2.5 | 빈칸 null 처리 (필수 검사는 빼기) | 빈칸이 있어도 저장되고, 서버에 null로 도착함 (완료) |
| 5-3 | MySQL 연결 | 앱이 에러 없이 실행됨 (완료) |
| 5-4 | Entity, Repository로 저장 | DB에서 `SELECT`로 체형기록과 운동기록 행이 보임 (완료) |
| 5-4.5 | 서비스와 트랜잭션 | 아래 세 가지가 모두 됨 (완료) |
| 5-5 | 불러오기와 임시저장 | 아래 세 가지가 모두 됨 (완료) |
| 5-6 | 미니PC(Windows) 배포 | 아래 순서가 모두 됨 (완료) |

5-4.5는 아래처럼 나눠 진행한다.

| 단계 | 할 일 | 끝났다는 기준 |
| --- | --- | --- |
| 5-4.5a | 저장 로직을 `@Service` 클래스로 옮기기 | 동작은 그대로, 컨트롤러는 서비스만 부름 |
| 5-4.5b | `@Transactional` 붙이기 | 운동기록 저장에서 일부러 에러를 내면 체형기록도 저장되지 않음 |
| 5-4.5c | try/catch를 정리하고 실패를 브라우저에 알리기 | 실패하면 브라우저 콘솔에 에러 상태코드가 보임 |

5-5는 범위가 넓어서 아래처럼 다시 나눠 진행한다.

| 단계 | 할 일 | 끝났다는 기준 |
| --- | --- | --- |
| 5-5a | GET으로 그날 기록 불러오기 | 새로고침하면 DB 값이 폼에 채워짐 (완료) |
| 5-5b | 날짜 입력칸 (기본값 오늘) | 날짜를 바꾸면 그날 기록이 불러와지고, 그 날짜로 저장됨 (완료) |
| 5-5c | 빈 칸 표시 | 기록이 있는 날, 불러온 값이 null인 칸이 연한 빨간색으로 표시됨 (완료) |

5-5a는 아래 순서로 진행한다.

| 순서 | 할 일 | 끝났다는 기준 |
| --- | --- | --- |
| 1 | GET API (체형기록만) | 브라우저 주소창에 날짜를 넣어 열면 JSON이 보임 (완료) |
| 2 | 운동기록도 응답에 넣기 (복합키 안의 `regDt`로 조회) | 같은 주소에서 운동 4건이 함께 보임 (완료) |
| 3 | JS에서 불러와 폼 채우기 | 새로고침하면 폼에 값이 채워짐 (완료) |

5-6은 아래 순서로 진행한다. 미니PC는 Windows다. 자세한 할 일은 `docs/미니PC-배포-가이드.md`에 있다.

| 순서 | 할 일 | 끝났다는 기준 |
| --- | --- | --- |
| 5-6a | jar 파일로 빌드 | 내 PC에서 `java -jar`로 실행하고 `localhost:8080`에 접속됨 (완료) |
| 5-6b | 미니PC에 Java 25 이상과 MySQL 설치, `Schema.sql`과 `bodyshaper` 계정 만들기 | 미니PC에서 `body_shaper` 테이블이 보임 (완료) |
| 5-6c | 미니PC에서 jar와 `.env`로 실행, Tailscale과 도메인 연결 | Tailscale을 켠 휴대폰에서 `http://body.<도메인>:8080`으로 저장과 불러오기가 됨 (모바일 데이터로도) (완료) |
| 5-6d | (선택) 자동 실행 | 미니PC를 재부팅하고 로그인하지 않아도 앱에 접속됨 (완료) |

## 작업 규칙

- 커밋은 `docs/커밋 가이드.md`의 Conventional Commits를 따른다(feat/fix/docs/style/refactor/test/chore). 한 커밋에는 한 종류의 변경만 담는다.
- 커밋과 푸시는 사용자가 요청할 때만 한다.
- 단계를 끝내거나 중요한 결정을 내리면 이 파일의 "확정된 결정", "알려진 이슈", "현재 단계"를 갱신한다.
