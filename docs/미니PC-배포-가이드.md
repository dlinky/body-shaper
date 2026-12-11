# 미니PC 배포 가이드

미니PC(Windows)에서 Body-Shaper를 실행하고, 휴대폰에서 Tailscale로 접속하기까지 해야 할 일을 정리했다. 위에서부터 순서대로 하고, 각 단계의 "확인"이 되면 다음으로 넘어간다.

## 전체 구조

```
휴대폰 (Tailscale 켬)
   │  http://body.<도메인>:8080   ← Cloudflare DNS가 미니PC의 Tailscale IP(100.x.y.z)를 알려줌
   ▼
Tailscale (암호화된 가상 사설망, 내 기기만 접속 가능)
   ▼
미니PC: java -jar (포트 8080) ──localhost──▶ MySQL (포트 3306, 외부에 열지 않음)
```

- 공유기 포트포워딩은 하지 않는다. 인터넷 쪽에서 보면 열린 포트가 없다.
- 앱에 로그인이 없으므로 "내 기기만 접속 가능"은 Tailscale이 보장한다.

## 배포 방식: 미니PC에서 clone하고 직접 빌드한다

jar를 옮기지 않고, 미니PC에서 저장소를 clone해서 `gradlew bootJar`로 빌드한다. 나중에 코드를 고쳤을 때 `git pull`과 빌드만 하면 돼서 업데이트가 편하다.

| 준비물 | 얻는 방법 | 비고 |
| --- | --- | --- |
| 소스 코드 | `git clone` | `Schema.sql`도 여기 들어 있다 |
| jar | 미니PC에서 `gradlew bootJar` | `build/libs/`에 생긴다 |
| `.env` | 개발 PC에서 직접 복사 (아래 참고) | DB 비밀번호. gitignore 대상이라 clone해도 없다. 미니PC의 MySQL 비밀번호를 다르게 정했다면 그 값으로 고친다 |

**앱 폴더는 clone한 프로젝트 최상위다.** `.env`도 여기에 두고, 앱도 여기서 실행한다.

### `.env` 복사 (scp)

미니PC의 Git Bash에서 개발 PC의 파일을 가져온다. 개발 PC에 OpenSSH 서버(`sshd`)가 켜져 있어야 한다.

```
scp <사용자>@<개발PC Tailscale IP>:C:/dev/projects/BodyShaper/.env <미니PC 프로젝트 경로>/.env
```

- **원격 경로(`:` 뒤)는 Windows 형식(`C:/...`)으로 쓴다.** `/c/dev/...`는 Git Bash에서만 통하는 표기다. 원격 경로는 개발 PC의 OpenSSH 서버가 그대로 받아서 해석하므로 Git Bash의 변환을 받지 못한다. 그래서 "파일을 찾을 수 없다"는 에러가 난다.
- 로컬 경로(미니PC 쪽)는 Git Bash가 해석하므로 `/c/...` 표기를 써도 된다.
- 역슬래시(`\`)는 Git Bash에서 이스케이프 문자라서 쓰지 않는다.
- 복사가 끝나면 개발 PC의 `sshd` 서비스는 꺼둬도 된다(선택).
- 메모장으로 `DB_PASSWORD=...` 한 줄을 직접 만들어도 된다.

---

## 5-6b. Java와 MySQL 준비

### 1) JDK 25 이상과 Git 설치

- 미니PC에서 빌드하므로 JRE가 아니라 **JDK**가 필요하다(컴파일러가 있어야 한다).
- `build.gradle`의 toolchain이 25다. `settings.gradle`에 JDK 자동 다운로드 플러그인(foojay resolver)이 없어서, Gradle은 **설치된 JDK 중에서** 25를 찾는다. `JAVA_HOME`을 JDK 25 경로로 잡아두면 확실하다.
- 17 같은 낮은 버전의 `java`로 jar를 실행하면 `UnsupportedClassVersionError`가 난다(class file version 69 = Java 25). 개발 PC에서 실제로 겪었다.
- Gradle은 따로 설치하지 않는다. `gradlew`(Gradle wrapper)가 처음 실행될 때 내려받는다(인터넷 필요).
- **확인:** 새 터미널에서 `java -version`을 입력했을 때 25 이상이 나온다. 다른 버전이 나오면 `where java`로 PATH 순서를 확인한다.

### 2) MySQL 8.0 설치

- 설치할 때 Windows 서비스로 등록하고, 부팅할 때 자동 시작하도록 한다(설치 프로그램의 기본값이다).
- 설치 프로그램이 방화벽에 3306 허용 규칙을 만들 수 있다. 앱과 DB가 같은 PC에 있으므로 **3306은 외부에 열 필요가 없다.** 설치가 끝나면 방화벽 규칙을 확인하고, 있으면 지운다.

### 3) DB, 테이블, 앱 계정 만들기

- root로 `Schema.sql`을 실행한다(Workbench나 `mysql` CLI).
- 앱 전용 계정 `bodyshaper`를 만든다. `localhost`에서만 접속하고, `body_shaper` 스키마의 데이터 읽기/쓰기 권한만 준다(CLAUDE.md "DB 계정은 최소 권한으로 쓴다" 결정).
  - 개발 PC에서 만들었던 방식 그대로 하면 된다. 필요한 권한은 `SELECT, INSERT, UPDATE, DELETE`다.
  - `Schema.sql`에는 계정 생성이 들어 있지 않다.
- **확인:** `bodyshaper` 계정으로 로그인해서 `body_shaper`의 테이블 두 개(`body_record`, `exercise_record`)가 보인다.

---

## 5-6c. 앱 실행과 Tailscale 접속

### 4) 미니PC에서 빌드하고 실행

- 프로젝트 최상위에서 `gradlew bootJar`로 빌드한다.
  - **`build`가 아니라 `bootJar`를 쓴다.** `build`는 테스트도 돌리는데, `BodyShaperApplicationTests`(contextLoads)는 앱을 실제로 띄워 보는 테스트라서 DB나 `.env`에 문제가 있으면 빌드까지 실패한다.
- **프로젝트 최상위에서** `java -jar build/libs/BodyShaper-0.0.1-SNAPSHOT.jar`로 실행한다.
- **`.env`는 "실행한 위치(현재 폴더)"를 기준으로 찾는다**(`optional:file:.env`). 다른 폴더에서 실행하면 비밀번호를 못 읽어서 DB 접속이 실패한다.
- **확인:** 미니PC의 브라우저에서 `http://localhost:8080`으로 저장과 불러오기가 된다.

### 5) Tailscale 설치

- 미니PC와 휴대폰에 Tailscale을 설치하고, **같은 계정**으로 로그인한다.
- Tailscale 관리 화면(admin console)에서 미니PC의 **Tailscale IP**(`100.x.y.z`)를 확인한다.
- 같은 화면에서 미니PC의 **키 만료(Key expiry)를 끈다.** 켜두면 일정 기간이 지나 미니PC가 tailnet에서 빠지고, 밖에서 접속이 끊긴다.
- **Funnel은 켜지 않는다.** Funnel은 tailnet 밖의 인터넷에 서비스를 공개하는 기능이다.

### 6) Windows 방화벽에서 8080 허용

- `java`가 처음 포트를 열 때 Windows가 허용할지 묻는 창이 뜰 수 있다. 공용 네트워크는 허용하지 않는다.
- 직접 규칙을 만들 때는 인바운드 TCP 8080을 허용한다. 원격 주소를 `100.64.0.0/10`(Tailscale 대역)으로 제한하면 Tailscale을 통해서만 접속할 수 있다(선택).
- **확인:** 휴대폰에서 Tailscale을 켜고 `http://100.x.y.z:8080`으로 접속된다.

### 7) 도메인 연결 (Cloudflare)

- Cloudflare DNS에 A 레코드를 추가한다. 예: `body.<도메인>` → `100.x.y.z`
- **프록시 상태는 "DNS only"(회색 구름)로 한다.** 주황 구름(Proxied)이면 Cloudflare가 대신 접속하려 하는데, `100.x` 주소에는 닿지 않아서 실패한다.
- 공개 DNS에 Tailscale IP가 보이지만, tailnet 밖에서는 닿지 않는 주소라서 괜찮다.
- 도메인으로는 안 되고 IP로는 된다면, 공유기나 DNS의 "DNS 리바인딩 보호"가 공개 도메인이 사설 대역 주소를 가리키는 응답을 막고 있을 수 있다.
- HTTPS는 없어도 된다. Tailscale 구간이 이미 암호화되어 있다.

### 5-6c 끝났다는 기준

- Tailscale을 켠 휴대폰에서 `http://body.<도메인>:8080`으로 저장과 불러오기가 된다.
- 와이파이를 끄고 **모바일 데이터로도** 된다.

---

## 5-6d. 자동 실행 (선택)

미니PC가 재부팅되면(Windows 업데이트 등) 앱이 저절로 켜지게 한다. MySQL과 Tailscale은 설치할 때 서비스로 등록되므로 jar만 처리하면 된다.

### 8) 절전 끄기

- 전원 설정에서 **절전 모드 진입을 "안 함"**으로 한다. 미니PC가 잠들면 접속이 끊긴다.

### 9) 작업 스케줄러로 jar 자동 실행

- 작업 스케줄러에서 새 작업을 만들고, 트리거는 "시스템 시작 시"로 한다.
- 동작에는 `java`(Java 25 경로를 직접 지정하면 PATH 순서 문제를 피할 수 있다)와 인수 `-jar build\libs\BodyShaper-0.0.1-SNAPSHOT.jar`를 넣는다.
- **"시작 위치(Start in)"에 앱 폴더(프로젝트 최상위)를 꼭 넣는다.** 비워두면 `.env`를 못 찾는다(4번 참고).
- "사용자의 로그온 여부에 관계없이 실행"을 선택한다.
- **관리자 계정이나 "가장 높은 수준의 권한으로 실행"은 쓰지 않는다.** 만약 앱이 뚫리더라도 피해가 그 사용자 권한 안에서 끝나게 하기 위해서다.
- 로그를 남기고 싶으면 `.bat` 파일을 만들어 출력을 파일로 보내는 방법도 있다(선택).

### 5-6d 끝났다는 기준

- 미니PC를 재부팅하고 **로그인하지 않은 상태에서도** 휴대폰으로 접속된다.

---

## 배포 후에 하는 일

### 앱 업데이트

개발 PC에서 고친 코드를 푸시한 다음, 미니PC에서 아래 순서로 한다.

1. 실행 중인 앱을 끈다(작업 스케줄러로 실행했다면 작업 종료). 켜둔 채로 빌드하면 jar 파일이 사용 중이라 덮어쓰지 못할 수 있다.
2. 프로젝트 최상위에서 `git pull`을 한다.
3. `gradlew bootJar`로 다시 빌드한다.
4. 다시 실행한다.
- `.env`는 gitignore 대상이라 `git pull`이 건드리지 않는다. `git status`에 `.env`가 보이면 커밋하지 않게 조심한다.
- 테이블 구조를 바꿨다면, 새 jar를 실행하기 전에 미니PC의 MySQL에도 root로 같은 변경을 적용한다. `ddl-auto: validate`라서 Entity와 테이블이 다르면 앱이 시작하지 않는다.

### 백업 (선택)

- 데이터는 미니PC에만 있다. 디스크가 고장 나면 기록이 사라진다.
- 가끔 `mysqldump`로 `body_shaper` 스키마를 파일로 내보내 다른 곳에 보관한다. 작업 스케줄러로 주기적으로 실행할 수도 있다.

### 보안 체크리스트

- [ ] 공유기 포트포워딩을 하지 않았다
- [ ] Tailscale Funnel이 꺼져 있다
- [ ] Cloudflare 레코드가 "DNS only"(회색 구름)다
- [ ] 방화벽에서 3306이 열려 있지 않다
- [ ] 앱을 관리자 권한으로 실행하지 않는다
- [ ] `.env`를 git이나 공유 폴더에 올리지 않았다
