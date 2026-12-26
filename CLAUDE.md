# CLAUDE.md

이 파일은 Claude Code가 이 프로젝트를 이해하기 위한 기록이다. 프로젝트 상태나 결정이 바뀌면 이 파일도 같이 고친다.

## 사용자와 협업 방식 (가장 중요)

- **2026-12-21부터 재개발 중이다. Claude가 직접 구현한다(에이전틱 코딩).** 1차 개발(2026-11~12)은 사용자가 손코딩으로 실력을 키우는 게 목적이었다. 지금은 실제로 쓰는 게 목적이라 방식을 바꿨다.
- **단계마다 문서로 컨펌을 받는다.** 단계를 시작하기 전에 `docs/재개발/R{n}-*.md`로 할 일, 끝났다는 기준, 확인 방법을 쓴다. 사용자가 컨펌하면 개발한다. 여러 단계를 한꺼번에 개발하지 않는다.
- 설계에 필요한 정보가 없으면 짐작하지 말고 먼저 묻는다.
- 답변은 한국어로 한다.
- 단계는 "끝났다는 기준"이 한 줄로 분명하게 작게 나눈다.
- 사용자 배경: 풀스택 국비학원 수강생(Spring 과정)이다. 1차에서 Spring Boot + JPA + MySQL 백엔드를 직접 만들고 미니PC에 배포해봤다. React Native는 처음이다.
- `docs/개발일지.md`는 사용자의 개인 기록이다. 요청이 없으면 고치지 않는다.

## 프로젝트 개요

**BodyShaper**: 개인용 체형관리 안드로이드 앱이다. 체형기록(체중, 체지방 등)과 운동기록을 매일 남기고, 목표치 대비 진행도를 본다. 운동은 단계/무게 승급 규칙에 따라 진행한다.

- 요구사항: `docs/BodyShaper 재개발 요구사항서.md`
- 전체 계획, 화면 구성, 진행 규칙 요약, 단계 목록: `docs/재개발/00-전체-계획.md`
- 1차 웹 버전: git 태그 `v1-web`, 1차 문서는 `docs/v1/`

## 기술 스택과 구조

| 구분 | 내용 |
| --- | --- |
| 앱 | React Native + Expo 개발 빌드(Expo Go 안 씀). 안드로이드만. 로컬 빌드(Android Studio) |
| 백엔드 | Spring Boot 4.2(Gradle), JPA, Java 25. Jackson 3(기본형 필드에 null이 오면 에러) |
| DB | MySQL 8.0, DB `body_shaper`, 앱 전용 계정 `bodyshaper` |
| 서버 운영 | 집의 미니PC(Windows 11) |
| 연결 | Tailscale |

```
server/                 Spring Boot
  .env                  DB_PASSWORD (커밋 안 됨, server/에서 실행해야 찾음)
  db/schema.sql         테이블 10개 생성 (root로 실행, 기존 테이블 삭제함)
  db/seed.sql           시드 데이터 (schema.sql 다음에 root로 실행)
  src/main/java/com/example/bodyshaper/
    common/             에러 응답(ApiExceptionHandler, ApiError, NotFound/BadRequest/ConflictException), ClockConfig, /api/health
    body/               체형기록 Entity, Repository, Service, Controller, Dto
    goal/               목표치 (읽기 전용, 서비스 없음)
    workout/            운동 정보/상태(ExerciseService), 그날 운동·버튼 실행(WorkoutService), 판정(ProgressJudge, 순수 클래스)
  src/main/resources/application.yaml, ValidationMessages.properties
app/                    Expo 앱 (SDK 58, TypeScript, expo-router). 실행/처음 설정은 app/README.md
  app.json              앱 설정과 config plugin (android/는 빌드 때 생성, 커밋 안 함)
  plugins/              with-cmake-version.js (긴 경로 문제로 CMake 3.31.6 지정), with-dev-variant.js (debug만 .dev 패키지, "BodyShaper Dev"), with-release-signing.js (릴리스 서명)
  scripts/android.ps1   JDK 17로 개발 빌드를 만들어 기기에 설치 (npm run android)
  scripts/release.ps1   릴리스 APK를 dist/에 만듦 (npm run release)
  scripts/phone.ps1     휴대폰 무선 adb 연결(Tailscale) + Metro reverse (npm run phone)
  src/app/              화면: (tabs)/index·body·workout, settings
  src/api/              client.ts(fetch 래퍼, 에러 구분), server-url.tsx(서버 주소), health.ts, body.ts(체형기록 훅, 전체 조회), goal.ts(목표치)
  src/api/workout.ts    운동기록 훅(그날 운동, 최근 운동 날, 운동 정보, 변경 요청)
  src/components/       AppText, Screen, Card, Button, IconButton, TextField, ServerStatusCard, DateBar, FieldRow, NumberField, TimeField, TriStateField, Stepper, CountDialog, RestBar, ExercisePage, ActionRow, ResultView, LineChart(react-native-svg), Segmented, ProgressBar
  src/features/body/    체형기록 항목 정의(fields.ts), 폼 변환/검사(form.ts) + 테스트
  src/features/workout/ 화면 계산(logic.ts), 승급/감량 문구(actions.ts), 결과 화면(result.ts) + 테스트, 휴식 타이머(rest-timer.tsx, 알림 예약), 기본 휴식 시간(rest-settings.ts)
  src/features/dashboard/ 오늘 할 일(today.ts), 차트 계산(chart.ts), 목표 진행(progress.ts) + 테스트
  src/lib/date.ts       날짜 키(YYYY-MM-DD, 기기 시간 기준)와 표시
  src/theme/            디자인 토큰 (색, 글자, 간격)
docs/
  재개발/               재개발 계획, 단계별 문서, 진행-규칙.md, 참고/const.json(1차 고정 데이터)
  data-spec.md          데이터 명세 (R1 확정)
  미니PC-배포-가이드.md  미니PC 설치, 업데이트, 백업 (R9에서 server/ 기준으로 고침)
  커밋 가이드.md
  개발일지.md           사용자 개인 기록
  v1/                   1차 문서
```

## 유지하는 결정 (1차에서 넘어옴)

- **외부 접속은 Tailscale로만 한다.** 앱에 로그인이 없다. 포트포워딩, Tailscale Funnel, Cloudflare 프록시/Tunnel은 쓰지 않는다. 도메인은 Cloudflare DNS only A 레코드로 미니PC의 Tailscale IP를 가리킨다. 문서에는 실제 도메인 대신 `body.<도메인>`으로 쓴다. MySQL 3306은 외부에 열지 않고, 앱은 관리자 권한으로 실행하지 않는다.
- **DB 계정은 최소 권한이다.** `bodyshaper`는 `localhost`에서만 접속하고 `body_shaper` 스키마의 데이터 읽기/쓰기만 한다. 테이블 생성과 변경은 root가 스키마 SQL로 한다. JPA `ddl-auto`는 `validate`다.
- **비밀번호는 `.env`(`DB_PASSWORD=...`, gitignore 대상)에 두고** yaml에서 `spring.config.import: optional:file:.env[.properties]`로 불러온다. 현재 폴더 기준이라 `server/`에서 실행한다.
- **Java 25.** 개발 PC는 PATH에 Adoptium 17이 먼저 잡혀 있다. Gradle은 `JAVA_HOME`(jdk-25)을 쓰지만 `java -jar`는 `C:/dev/tools/jdk-25.0.5+8/bin/java`처럼 경로를 직접 지정한다. R2부터 테스트가 DB 없이 돌아서 `gradlew build`를 쓸 수 있다(미니PC에서는 `bootJar`도 됨).
- **네이밍:** 코드 안의 이름(JS/TS 변수, Java 필드)은 camelCase, 코드 밖 데이터의 키(JSON, DB 컬럼)는 snake_case. Jackson `SNAKE_CASE`와 JPA 기본 네이밍 전략으로 자동 변환한다. Java 필드에 `_`를 쓰지 않는다(Spring Data 메서드 이름에서 경로 구분자로 해석됨).
- **DTO와 Entity를 분리한다.** 계층은 Controller → Service → Repository다. 웹 어노테이션은 컨트롤러에만 둔다.
- **트랜잭션 안에서 예외를 삼키지 않는다.** catch로 삼키면 반쪽 저장이 commit된다. 실패는 500으로 나가고, 클라이언트는 `response.ok`로 확인한다.
- **측정하지 않은 값은 null이다.** 0으로 저장하면 차트에 0이 찍힌다. 증감값(어제 대비 등)은 저장하지 않고 계산한다.
- **하루 기록은 여러 번에 나눠 입력한다.** 저장은 임시저장 역할도 한다. 날짜를 선택해서 밀린 입력과 수정을 한다("새벽 4시 전은 전날" 같은 경계는 안 씀). 불러오기에 실패하면 빈 폼으로 덮어쓰지 않도록 저장을 막는다.
- **미니PC 배포:** clone해서 직접 빌드(`git pull` + `gradlew bootJar`), `.bat` + 작업 스케줄러("시스템 시작 시", "로그온 여부에 관계없이 실행")로 자동 실행. scp 원격 경로는 `C:/...` 형식. R9부터의 위치와 순서는 아래 "배포 규칙(R9)"과 `docs/미니PC-배포-가이드.md`.

## 재개발에서 확정한 결정 (2026-12-21)

- 저장소는 `server/`(Spring)와 `app/`(Expo)로 나눈다.
- 기존 DB는 테스트 레코드뿐이라 빈 DB로 새로 시작한다.
- 화면은 대시보드 / 체중기록 / 운동기록 3탭이다. 1차의 체형기록/운동기록 추이 탭은 없앤다.
- **데이터 명세는 `docs/data-spec.md`, 운동 진행 규칙은 `docs/재개발/진행-규칙.md`가 기준이다(R1, 2026-12-21).** 요약:
  - 고정 데이터(운동 정보, 목표치, 무게 단계표)는 DB 시드다. `const.json`은 쓰지 않는다.
  - 승급과 강등은 무게 그룹(W/L)별로 판정한다. 무게를 하나로 맞춘 건 원판을 덜 바꾸려는 편의 때문이다.
  - 2단계 max 달성이 곧 승급이다(횟수 증량 또는 그룹 무게 증량). 자동 적용은 없고 버튼으로 결정한다(R7부터 종목이 끝날 때 묻는다). 같은 그룹에 감량 조건이 있으면 감량 버튼만 보여준다.
  - 무게는 덤벨 하나 기준이고 단계표 `2, 2.5, 4, 5, 6, 7, 8.5, 9.5, 11, 13.5`에서 한 칸씩 움직인다. 시작은 W 8.5, L 2.5.
  - 세트는 한 행에 하나씩 저장한다. 종목 기록에 그날 기준값(무게, 단계, 최소/목표 횟수)을 복사해 둔다.
  - 측정값은 `DECIMAL`(Java `BigDecimal`)을 쓴다. boolean도 null을 허용한다.
- **API 규칙(R2, 2026-12-22):**
  - 패키지는 기능별로 나눈다(`common`, `body`, `goal`, 이후 운동).
  - 에러는 `@RestControllerAdvice`(`ApiExceptionHandler`) 한 곳에서 `{status, error, message}` 형식으로 만든다. 400(형식/검증), 404(없음), 500(그 외, 로그에 스택트레이스).
  - 그날 체형기록이 없으면 GET은 404다. 앱은 404를 "기록 없음(빈 폼)"으로, 그 외 실패는 "불러오기 실패(저장 막음)"로 구분한다.
  - 체형기록 PUT은 하루치를 통째로 덮어쓴다. 범위 검증은 입력 실수를 막는 정도다(Bean Validation).
  - 테스트는 DB 없이 돈다(`@WebMvcTest` + `@MockitoBean`). DB까지 포함한 확인은 curl로 한다.
- **앱 규칙(R3, 2026-12-22):**
  - 색, 글자, 간격은 `src/theme` 토큰만 쓴다. 라이트/다크는 기기 설정을 따른다. 글꼴은 Pretendard(expo-font 플러그인으로 내장, `fontWeight`로 굵기 선택), 숫자는 `tabular`. 터치 영역은 최소 48dp.
  - 서버 데이터는 TanStack Query로 불러온다. 요청은 `api/client.ts`의 `request`를 쓴다. 서버에 닿지 못함은 `NetworkError`, 4xx/5xx는 `ApiError`(서버 에러 형식)다.
  - 서버 주소는 설정 화면에서 바꾸고 기기에 저장한다. 기본값은 `EXPO_PUBLIC_API_URL`, 없으면 에뮬레이터용 `http://10.0.2.2:8080`.
  - 빌드는 항상 `npm run android`(scripts/android.ps1)로 한다. JDK 17은 이 스크립트 안에서만 쓴다. 개발 PC는 Windows 긴 경로 설정(`LongPathsEnabled=1`)과 SDK CMake 3.31.6이 필요하다(네이티브 빌드 경로가 260자를 넘음).
  - Android 17은 처음 실행 때 "근처 기기"(로컬 네트워크) 권한을 묻는다. 개발 PC 방화벽에 jdk-25 Java 8080 포트를 "개인" 네트워크(Tailscale)에서 허용하는 규칙을 추가했다.
- **체중기록 화면 규칙(R4, 2026-12-22):**
  - 아침/저녁 두 카드. 빈 칸은 연한 빨강으로 보인다. 날짜 바로 하루씩 이동하거나 달력에서 고른다(오늘 이후 불가).
  - 앱도 저장 전에 서버와 같은 범위로 검사한다. 체중 30 이상 200 미만, 체지방량·골격근량은 200 미만이고 체중보다 작아야 한다(서버 `@BelowWeight`).
  - 저장하지 않은 변경이 있으면 날짜를 바꾸기 전에 확인창(저장/버리기/취소)을 띄운다. 탭 이동은 상태가 남아서 확인하지 않는다.
  - 테스트는 `npm test`(jest-expo). TS 6이라 `@jest/globals`에서 가져온다.
  - 휴대폰은 `npm run phone`으로 케이블 없이 연결한다(adb TCP 5555, Tailscale 경유, 재부팅하면 USB로 한 번 다시 켬). PowerShell에서는 `npx.cmd`를 불러야 인자가 넘어간다.
- **운동기록 API 규칙(R5, 2026-12-22):** 자세한 내용은 `docs/재개발/R5-운동기록-API.md`.
  - 새 운동 날은 가장 최근 운동 날보다 뒤이고, 이전 날을 "운동 마치기" 했을 때만 시작한다. 미래 날짜는 400.
  - 세트는 빈 번호 없이 저장하고, 마지막 세트만 지운다. 마친 날은 저장한 세트의 횟수만 고친다.
  - 판정은 그날 기록에 복사된 기준값으로 한다. 버튼은 가장 최근에 마친 날(그 뒤 운동 날 없음)에만 실행할 수 있다.
  - 지금 상태에서 할 수 없는 요청은 409(`ConflictException`). 변경 요청은 모두 그날 화면 전체를 돌려준다.
  - status/action 컬럼은 Entity에서 문자열로 둔다(enum 매핑이 validate와 안 맞을 수 있음).
  - 앱은 "'건너뛰기'를 눌러 주세요"처럼 버튼을 누르게 하지 않고 "넘어갈까요?"로 묻고 대신 처리한다. 남은 종목 정리는 `finish?close_open=true`(세트 있으면 완료, 없으면 건너뛰기). 전날을 안 마친 채 새 날을 시작하면 전날을 정리해서 마치고 **전날 결과 화면을 먼저** 보여준다(`unfinished_date`).
- **운동기록 화면 규칙(R6, 2026-12-24):** 자세한 내용은 `docs/재개발/R6-운동기록-화면.md`.
  - 종목은 가로 스와이프 페이지다. 페이지에는 종목 이름·자극 부위·순서, 저장한 세트 칸(눌러서 수정), 동작 설명만 보인다. 정보는 운동 중에 필요한 것만 보여준다.
  - 세트 입력(횟수 −/+, 'N/M 세트 완료')은 화면 아래 고정 영역에 둬서 화면 비율과 상관없이 보이게 한다. '운동 마치기'는 오른쪽 아래 작은 버튼이다.
  - '종목 완료'/'건너뛰기' 버튼은 없다. 남은 종목은 '운동 마치기'의 넘어가기 확인으로 정리한다.
  - 휴식 타이머는 세트를 저장하면 시작한다. 끝 시각을 기기에 저장하고, 화면이 꺼져도 알림(`alarmClock`, 소리·진동)으로 알린다. 휴식 중에 저장하면 남은 시간을 보여주고 묻는다. 운동기록 탭에서는 화면이 꺼지지 않는다.
- 휴식 타이머는 기본 90초이고 설정 화면에서 조절한다.
- **승급/감량 규칙(R7, 2026-12-24):** 자세한 내용은 `docs/재개발/R7-승급-감량-버튼.md`.
  - 판정은 운동 중에도 한다. 앱은 변경 요청 응답에 새로 생긴 버튼이 있으면 확인창(짧은 제목 + 본문)으로 차례로 묻는다. "그대로"면 승급하지 않은 것으로 본다(종목 페이지에 버튼이 남음).
  - 무게 버튼은 그 그룹의 모든 종목이 끝난 뒤에만 나온다. 종목 기록은 시작할 때 무게를 복사하므로 그룹 중간에 무게를 바꾸지 않는다. 끝난 종목에 min 미달이 있으면 그룹이 끝날 때까지 단계 버튼도 없다.
  - 버튼은 가장 최근 운동 날(진행 중이든 마쳤든)에만 실행할 수 있다.
  - 마친 날 화면은 W/L 그룹별로 무게, 종목 카드(목표×세트-단계, 세트 횟수, 다음 운동 결과)만 보여준다. 건너뛴 종목은 숨긴다.
- **대시보드 규칙(R8, 2026-12-24):** 자세한 내용은 `docs/재개발/R8-대시보드.md`.
  - 카드 순서는 오늘 할 일(아침/저녁 채운 수, 운동 상태) → 차트 → 목표 진행 → 운동 상태 → 서버 상태다. 줄을 누르면 그 탭으로 간다.
  - 체형기록은 `GET /api/body-records`로 전체를 한 번 불러오고 기간과 진행도는 앱에서 계산한다. 오늘 운동 상태는 `GET /api/workouts/latest`로 판단한다. 저장과 운동 변경 요청이 이 캐시를 갱신한다.
  - 차트는 직접 만든 `LineChart`(react-native-svg)다. 기간은 2주/1달/3달/전체(기본 1달). 기간이 정해지면 오늘까지 그 일수, 전체는 첫 기록부터다. 세로축은 값과 목표선을 담는 정수 범위다. 목표선 값이 같으면 하나로 합친다.
  - 진행률 = (시작 − 최근) ÷ (시작 − 목표), 0% 미만은 0%, 막대는 도전까지. 시작과 목표가 같으면 "유지 목표"로 보여준다.
  - 서버 상태 카드의 "다시 시도"는 실패한 요청도 다시 불러온다.
- **배포 규칙(R9, 2026-12-26):** 자세한 내용은 `docs/재개발/R9-배포.md`, `docs/미니PC-배포-가이드.md`.
  - 미니PC 저장소는 `C:/dev/servers/BodyShaper`(다른 서버도 `C:/dev/servers/` 아래). 최상위 `run-server.bat`이 `server/`로 이동해서 Java 25로 실행하고 로그는 `server/app.log`. 작업 스케줄러 작업 이름은 `bodyshaper`.
  - Claude는 개발 PC에서 `ssh minipc`(키 인증만, Tailscale 대역만 허용)로 배포·업데이트한다. root가 필요한 SQL과 작업 스케줄러 수정(Windows 비밀번호 필요)은 사용자가 한다.
  - 미니PC DB에는 이제 실제 기록이 있다. 테이블을 바꿀 때 `schema.sql`을 다시 돌리지 말고 백업 후 변경 SQL을 따로 만든다.
  - 도메인은 A(Tailscale IPv4)와 **AAAA(Tailscale IPv6)** 레코드 둘 다 DNS only. AAAA가 없으면 모바일 데이터(IPv6, DNS64)에서 접속하지 못한다. 방화벽(8080, SSH)도 IPv4/IPv6 Tailscale 대역을 모두 허용한다.
  - 앱은 두 개다. 개발 빌드 "BodyShaper Dev"(`com.example.bodyshaper.dev`, 개발 PC 서버)와 릴리스 "BodyShaper"(`com.example.bodyshaper`, 미니PC 서버). 릴리스는 `npm run release`로 만들고 `adb install -r`로 설치한다. 업데이트할 때 `android.versionCode`를 올린다.
  - 릴리스 서명 키는 `C:/dev/keys/bodyshaper-release.jks`, 비밀번호는 `~/.gradle/gradle.properties`, 기본 서버 주소는 `app/.env.production.local`. 모두 저장소 밖이거나 gitignore 대상이고 커밋하지 않는다.
- 장비: 중량조절 덤벨 두 개(원암 덤벨 로우는 한쪽씩). 손잡이는 0kg으로 본다. 원판은 1kg, 1.25kg, 2kg, 2.5kg 각 4개.

## 현재 단계

R0(초기화), R1(데이터 명세와 진행 규칙) 완료(2026-12-21). R2(스키마, 체형기록 API) 완료(2026-12-22). R3(앱 뼈대) 완료(2026-12-22): 에뮬레이터와 휴대폰에서 Tailscale로 서버 연결을 확인했다. R4(체중기록 화면) 완료(2026-12-22): 휴대폰에서 실제 기록 입력·저장·불러오기를 확인했다. R5(운동기록 API와 진행 규칙) 완료(2026-12-22): 판정 테스트와 curl로 3일치 시나리오를 확인했다. R6(운동기록 화면) 완료(2026-12-24): 휴대폰에서 4종목 기록, 운동 마치기, 화면 꺼짐 상태의 휴식 알림을 확인했다. R7(승급/감량 버튼) 완료(2026-12-24): 종목이 끝날 때 묻는 확인창과 마친 날 결과 화면을 에뮬레이터와 휴대폰에서 확인했다. R8(대시보드) 완료(2026-12-24): 오늘 할 일, 차트와 목표선, 목표 진행, 운동 상태를 에뮬레이터와 휴대폰(커버 화면 포함)에서 확인했다. R9(배포) 완료(2026-12-26): 미니PC 서버를 재개발 버전으로 바꾸고, 휴대폰 릴리스 앱으로 저장한 기록이 미니PC DB에 들어가는 것을 와이파이와 모바일 데이터에서 확인했다. 개발 빌드는 따로 남아 개발 PC 서버를 쓴다. 다음은 R10(카메라 운동보조, 먼저 가능성 검증)이다.

## 작업 규칙

- 커밋은 `docs/커밋 가이드.md`의 Conventional Commits를 따른다(feat/fix/docs/style/refactor/test/chore). 한 커밋에는 한 종류의 변경만 담는다.
- 커밋과 푸시는 사용자가 요청할 때만 한다. 단, 컨펌받은 단계 문서에 커밋/푸시가 적혀 있으면 그 단계 안에서 한다.
- 단계를 끝내거나 중요한 결정을 내리면 이 파일의 "확정한 결정"과 "현재 단계"를 갱신한다.
- 데이터 명세와 코드가 다르면 명세를 먼저 고치고 코드를 고친다.
