# 미니PC 배포 가이드

미니PC(Windows 11)에서 BodyShaper 서버(`server/`)를 실행하고, 휴대폰에서 Tailscale로 접속하기까지 할 일을 정리했다. 처음 설치는 위에서부터 순서대로 하고, 이미 배포한 뒤에는 "업데이트" 절만 보면 된다.

R9(2026-12-25)에 재개발 서버 기준으로 고쳤다. 1차 웹 버전의 배포 기록은 git 태그 `v1-web`의 같은 파일에 있다.

## 전체 구조

```
휴대폰 (Tailscale 켬, 릴리스 앱 "BodyShaper")
   │  http://body.<도메인>:8080   ← Cloudflare DNS가 미니PC의 Tailscale IP(A: 100.x.y.z, AAAA: fd7a:…)를 알려줌
   ▼
Tailscale (암호화된 가상 사설망, 내 기기만 접속 가능)
   ▼
미니PC: java -jar (포트 8080) ──localhost──▶ MySQL (포트 3306, 외부에 열지 않음)

개발 PC ──SSH (Tailscale로만)──▶ 미니PC   ← 배포와 업데이트
```

- 공유기 포트포워딩은 하지 않는다. 인터넷 쪽에서 보면 열린 포트가 없다.
- 앱에 로그인이 없으므로 "내 기기만 접속 가능"은 Tailscale이 보장한다.

## 미니PC의 파일 위치

| 위치 | 내용 |
| --- | --- |
| `C:\dev\servers\BodyShaper` | 저장소 clone. 다른 서버도 `C:\dev\servers\` 아래에 둔다 |
| `C:\dev\servers\BodyShaper\run-server.bat` | 실행용 `.bat` (미니PC 전용, gitignore 대상) |
| `C:\dev\servers\BodyShaper\server\.env` | `DB_PASSWORD=...` (gitignore 대상, clone해도 없다) |
| `C:\dev\servers\BodyShaper\server\app.log` | 서버 출력 (실행할 때마다 덮어씀) |
| `C:\dev\servers\backups\` | `mysqldump` 백업 |
| `C:\dev\tools\jdk-25…` | Java 25 (JDK) |
| `C:\ProgramData\ssh\` | OpenSSH 서버 설정과 관리자용 공개키 |

**서버는 `server/` 폴더에서 실행해야 한다.** `.env`를 "현재 폴더" 기준으로 찾기 때문이다(`optional:file:.env`).

---

## 1. 처음 한 번: 미니PC 준비

### 1) JDK 25, Git, MySQL

- 미니PC에서 빌드하므로 JRE가 아니라 **JDK 25**가 필요하다. `build.gradle`의 toolchain이 25이고, Gradle은 설치된 JDK에서 25를 찾는다. 빌드할 때 `JAVA_HOME`을 JDK 25로 잡으면 확실하다.
- 낮은 버전의 `java`로 jar를 실행하면 `UnsupportedClassVersionError`가 난다. `.bat`에서는 `java.exe` 전체 경로를 쓴다.
- Gradle은 설치하지 않는다. `gradlew`가 처음 실행될 때 내려받는다.
- MySQL은 Windows 서비스로 설치하고 자동 시작으로 둔다. 설치 프로그램이 만든 **3306 방화벽 허용 규칙은 지운다**(앱과 DB가 같은 PC라 필요 없다).

### 2) 절전 끄기, Tailscale

- 전원 설정에서 절전 모드 진입을 "안 함"으로 한다.
- 미니PC와 휴대폰에 Tailscale을 설치하고 같은 계정으로 로그인한다. 관리 화면에서 미니PC의 **키 만료(Key expiry)를 끈다.**
- **Funnel은 켜지 않는다.**

### 3) SSH 서버 (Claude나 개발 PC에서 원격으로 배포할 때)

1. 설정 > 시스템 > 선택적 기능 > "OpenSSH 서버"를 추가하고, 관리자 PowerShell에서 켠다.
   ```powershell
   Start-Service sshd; Set-Service sshd -StartupType Automatic
   ```
2. 개발 PC에서 만든 공개키 한 줄을 등록한다. **관리자 계정은 `~/.ssh/authorized_keys`를 읽지 않는다.** `C:\ProgramData\ssh\administrators_authorized_keys`에 넣고 권한을 고친다(관리자 PowerShell). 파일은 ASCII로 저장해야 한다(메모장의 UTF-16이면 인식하지 못한다).
   ```powershell
   Set-Content -Encoding ascii C:\ProgramData\ssh\administrators_authorized_keys 'ssh-ed25519 AAAA… 설명'
   icacls C:\ProgramData\ssh\administrators_authorized_keys /inheritance:r /grant "*S-1-5-32-544:F" /grant "SYSTEM:F"
   ```
   `*S-1-5-32-544`는 Administrators 그룹이다. 한글 Windows에서는 그룹 이름이 달라서 SID로 쓴다.
3. SSH는 Tailscale 대역에서만 받는다(방화벽은 2절 6번).
4. 키로 접속되는 것을 확인한 뒤 비밀번호 로그인을 끈다. `C:\ProgramData\ssh\sshd_config`에서 아래 두 줄을 `Match` 블록보다 **위에** 둔다(아래에 두면 `Match` 대상에만 적용된다). 그리고 `Restart-Service sshd`.
   ```
   PasswordAuthentication no
   KbdInteractiveAuthentication no
   ```
   키보드 대화형 인증이 켜져 있으면 비밀번호 입력이 그쪽으로 계속 된다.
- 개발 PC의 `~/.ssh/config`에 `Host minipc`(Tailscale IP, 사용자, `IdentityFile`)를 두면 `ssh minipc`로 들어간다.
- **scp 원격 경로는 `C:/...` 형식으로 쓴다.** `/c/...`는 Git Bash에서만 통하는 표기라서 원격 쪽 OpenSSH가 해석하지 못한다.

---

## 2. 처음 한 번: 서버 설치

### 1) clone과 `.env`

```powershell
git clone https://github.com/<계정>/body-shaper.git C:\dev\servers\BodyShaper
```

`server\.env`를 만든다. 내용은 `DB_PASSWORD=<bodyshaper 계정 비밀번호>` 한 줄이다(개발 PC에서 scp로 복사하거나 직접 쓴다).

### 2) DB: 스키마, 시드, 앱 계정 (root)

- `server\db\schema.sql`(테이블 10개, **기존 테이블과 데이터를 지운다**)과 `seed.sql`(운동 정보, 목표치, 무게 단계표, 시작 상태)을 root로 차례로 실행한다. 한글 시드가 깨지지 않게 UTF-8로 넣는다. 관리자가 아니어도 되는 PowerShell에서:
  ```powershell
  $bin = 'C:\Program Files\MySQL\MySQL Server <버전>\bin'
  $db  = 'C:\dev\servers\BodyShaper\server\db'
  $OutputEncoding = New-Object System.Text.UTF8Encoding $false
  (Get-Content -Raw -Encoding UTF8 "$db\schema.sql") + "`n" + (Get-Content -Raw -Encoding UTF8 "$db\seed.sql") |
    & "$bin\mysql.exe" -u root -p --default-character-set=utf8mb4
  ```
  - `mysql -e "source ..."`는 미니PC의 MySQL 26.10 클라이언트에서 문법 오류(1064)가 났다. 그래서 파일 내용을 표준 입력으로 넣는다.
- 앱 전용 계정이 없으면 만든다. `localhost`에서만 접속하고 데이터 읽기/쓰기만 한다.
  ```sql
  CREATE USER 'bodyshaper'@'localhost' IDENTIFIED BY '<비밀번호>';
  GRANT SELECT, INSERT, UPDATE, DELETE ON body_shaper.* TO 'bodyshaper'@'localhost';
  ```
  권한이 `body_shaper.*`에 걸려 있으므로 `schema.sql`로 테이블을 다시 만들어도 그대로 쓰인다.
- **root 비밀번호를 잊었을 때:** 관리자 PowerShell에서 서비스를 멈추고, `ALTER USER 'root'@'localhost' IDENTIFIED BY '<새 비밀번호>';` 한 줄이 든 파일을 `mysqld.exe --defaults-file="<my.ini>" --init-file="<파일>"`로 한 번 띄워 적용한 뒤 끄고, 서비스를 다시 켠다. 비밀번호 파일은 바로 지운다. `my.ini` 경로는 `sc qc <MySQL 서비스 이름>`의 실행 경로에 나온다.

### 3) 빌드

```powershell
cd C:\dev\servers\BodyShaper\server
$env:JAVA_HOME = 'C:\dev\tools\jdk-25…'
.\gradlew.bat bootJar
```

결과는 `server\build\libs\BodyShaper-0.0.1-SNAPSHOT.jar`다. 테스트는 DB 없이 돌아서 `build`를 써도 되지만, 미니PC에서는 `bootJar`면 충분하다.

### 4) 실행용 `run-server.bat` (저장소 최상위)

```bat
@echo off
rem BodyShaper server. Run by task "bodyshaper". Runs in server\ so server\.env is found.
cd /d "%~dp0server"
"C:\dev\tools\jdk-25…\bin\java.exe" -jar build\libs\BodyShaper-0.0.1-SNAPSHOT.jar > app.log 2>&1
```

- `cd /d "%~dp0server"`: `%~dp0`은 이 `.bat`이 있는 폴더다. 어떤 방법으로 실행해도 `server\`에서 실행되어 `.env`를 찾는다. 작업 스케줄러의 현재 폴더는 보통 `C:\Windows\System32`라서 이 줄이 없으면 `.env`를 못 찾고 종료된다.
- 출력은 `server\app.log`에 남는다. 창 없이 돌기 때문에 에러를 볼 곳은 이 로그뿐이다.
- `.bat`과 `*.log`는 루트 `.gitignore`에 들어 있다.

### 5) 작업 스케줄러 (작업 이름 `bodyshaper`)

- 동작: `C:\dev\servers\BodyShaper\run-server.bat`
- 트리거: "시스템 시작 시", **작업 지연 1분**(MySQL보다 먼저 뜨면 `ddl-auto: validate`에서 DB 접속에 실패해 종료된다).
- **"사용자의 로그온 여부에 관계없이 실행"**을 선택한다. 비밀번호가 있는 계정에서만 되고, 저장할 때 Windows 비밀번호를 묻는다. 그래서 동작 경로를 바꾸는 것도 SSH(`Set-ScheduledTask`)로는 안 되고 작업 스케줄러 화면에서 한다.
- 설정 탭의 "다음 시간 이상 작업이 실행되면 중지"(기본 3일)를 끈다.
- **"가장 높은 수준의 권한으로 실행"은 쓰지 않는다.**
- 켜기: `schtasks /Run /TN bodyshaper`, 끄기: `schtasks /End /TN bodyshaper`.

### 6) 방화벽

8080과 SSH는 Tailscale 대역(IPv4 `100.64.0.0/10`, IPv6 `fd7a:115c:a1e0::/48`)에서만 받는다. **IPv6 대역도 넣어야 한다.** 휴대폰이 모바일 데이터에서는 AAAA 레코드로 IPv6 접속을 한다(7절).

```powershell
$ts = @('100.64.0.0/10', 'fd7a:115c:a1e0::/48')
New-NetFirewallRule -Name BodyShaper-8080-Tailscale -DisplayName 'BodyShaper 8080 (Tailscale)' -Direction Inbound -Protocol TCP -LocalPort 8080 -RemoteAddress $ts -Profile Any -Action Allow
Set-NetFirewallRule -Name OpenSSH-Server-In-TCP -RemoteAddress $ts
```

`java`가 처음 포트를 열 때 Windows가 만든 "OpenJDK Platform binary" 허용 규칙은 원격 주소를 제한할 수 없어서(같은 와이파이의 다른 기기에도 열림) 끈다(`Disable-NetFirewallRule`).

### 7) 도메인 (Cloudflare)

`body.<도메인>`에 레코드를 **두 개** 만든다. 둘 다 프록시 상태는 **DNS only(회색 구름)**다.

| 종류 | 값 | 확인 방법 |
| --- | --- | --- |
| A | 미니PC Tailscale IPv4 (`100.x.y.z`) | `tailscale ip -4` |
| AAAA | 미니PC Tailscale IPv6 (`fd7a:115c:a1e0::…`) | `tailscale ip -6` |

- **AAAA가 없으면 모바일 데이터에서 앱이 접속하지 못한다(R9에서 겪음).** 휴대폰의 모바일 데이터는 IPv6 망이다. 통신사 DNS는 A 레코드만 있는 도메인에 `64:ff9b::…` IPv6 주소를 만들어 준다(DNS64). 앱은 그 주소로 먼저 접속하려 하는데, 그 길은 Tailscale이 아니라 통신사 망이라 닿지 않는다. 그래서 10초 제한에 걸린다. 와이파이(IPv4)에서는 문제가 없어서 놓치기 쉽다.
- 주황 구름(Proxied)이면 Cloudflare가 대신 접속하려 해서 실패한다.
- 공개 DNS에 Tailscale IP가 보이지만 tailnet 밖에서는 닿지 않는 주소라서 괜찮다.
- HTTPS는 없다. Tailscale 구간이 암호화되어 있다.

### 설치 확인

- 개발 PC(Tailscale 켬)에서 `http://body.<도메인>:8080/api/health`가 `{"status":"ok"}`, `/api/goals`가 4줄, `/api/exercises`가 W 8.5 / L 2.5, 1단계다.
- 휴대폰 릴리스 앱에서 와이파이와 **모바일 데이터** 모두 저장과 불러오기가 된다.
- 미니PC를 재부팅하고 로그인하지 않은 상태에서도 접속된다.

---

## 3. 업데이트 (코드를 고쳐서 푸시한 뒤)

개발 PC에서 `ssh minipc`로 들어가서 한다.

```powershell
schtasks /End /TN bodyshaper                 # 켜둔 채로 빌드하면 jar가 사용 중이라 덮어쓰지 못한다
cd C:\dev\servers\BodyShaper
git pull
cd server
$env:JAVA_HOME = 'C:\dev\tools\jdk-25…'
.\gradlew.bat bootJar
schtasks /Run /TN bodyshaper
```

- **테이블 구조를 바꿨다면** 새 jar를 실행하기 전에 root로 변경 SQL을 적용한다. `ddl-auto: validate`라서 Entity와 테이블이 다르면 서버가 시작하지 않는다. `schema.sql`을 다시 실행하면 데이터가 지워지므로, 실제 기록이 있는 지금은 `ALTER TABLE` 같은 변경 SQL을 따로 만든다. 그 전에 백업한다.
- `git status`에 `server/.env`, `run-server.bat`, `app.log`가 보이지 않아야 한다(모두 gitignore 대상).
- 앱(APK) 업데이트는 `app/README.md`의 "릴리스 APK"를 본다.

## 실행 중인지 확인하는 방법

- **헬스 체크:** `curl http://localhost:8080/api/health` (미니PC) 또는 `http://body.<도메인>:8080/api/health` (Tailscale 기기)
- **로그:** `Get-Content C:\dev\servers\BodyShaper\server\app.log -Tail 30`. 마지막에 `Started BodyShaperApplication`이 보이면 떠 있다.
- **포트:** `Get-NetTCPConnection -LocalPort 8080 -State Listen`
- **작업 스케줄러의 "마지막 실행 결과":**

  | 코드 | 뜻 | 흔한 원인 |
  | --- | --- | --- |
  | `0x41301` | 실행 중 | 정상 (서버는 계속 떠 있어야 한다) |
  | `0x0` / `0x1` | 실행했다가 종료됨 | `.env`를 못 찾음, DB 접속 실패, 테이블이 Entity와 다름, Java 버전. `app.log`를 본다 |
  | `0x80070002` | 파일을 찾을 수 없음 | `.bat`이나 `java` 경로가 틀렸다 |
  | `0x41303` | 아직 실행된 적 없음 | 트리거가 아직 발생하지 않았다 |

## 백업

- 데이터는 미니PC에만 있다. 가끔 `bodyshaper` 계정으로 내보내서 다른 곳에 보관한다.
  ```powershell
  $env:MYSQL_PWD = '<bodyshaper 비밀번호>'
  & "$bin\mysqldump.exe" -u bodyshaper --skip-lock-tables --no-tablespaces body_shaper > C:\dev\servers\backups\body_shaper-<날짜>.sql
  Remove-Item Env:MYSQL_PWD
  ```
  `bodyshaper`는 최소 권한이라 `--single-transaction`(FLUSH 권한 필요)은 실패한다. 그래서 `--skip-lock-tables`를 쓴다. 혼자 쓰는 앱이라 백업 중에 쓰기가 끼어들 일은 거의 없다.
- 자동 백업(작업 스케줄러)은 아직 하지 않았다.

## 보안 체크리스트

- [ ] 공유기 포트포워딩을 하지 않았다
- [ ] Tailscale Funnel이 꺼져 있다
- [ ] Cloudflare A/AAAA 레코드가 "DNS only"(회색 구름)다
- [ ] 방화벽에서 3306이 열려 있지 않고, 8080과 SSH(22)는 Tailscale 대역만 허용한다
- [ ] SSH는 키로만 로그인한다(`PasswordAuthentication no`, `KbdInteractiveAuthentication no`)
- [ ] 서버를 관리자 권한으로 실행하지 않는다
- [ ] `.env`, root 비밀번호, 릴리스 서명 키를 git이나 공유 폴더에 올리지 않았다
