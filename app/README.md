# BodyShaper 앱

Expo(SDK 58) + TypeScript + expo-router. 안드로이드만, 개발 빌드로 실행한다(Expo Go 안 씀).

## 처음 한 번 (개발 PC)

네이티브(C++) 빌드의 중간 파일 경로가 Windows 260자 제한을 넘는다. 아래 두 가지로 해결한다.

1. Windows 긴 경로 설정 (관리자 PowerShell):
   ```powershell
   New-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name LongPathsEnabled -Value 1 -PropertyType DWORD -Force
   ```
2. CMake 3.31.6 설치 (긴 경로를 처리하는 ninja 1.12가 들어 있다). `plugins/with-cmake-version.js`가 이 버전을 쓰게 한다.
   Android Studio의 SDK Manager > SDK Tools > CMake에서 설치하거나, `sdkmanager --package_file=<파일>`로 설치한다(파일 내용: `cmake;3.31.6`).

## 앱 두 개: 개발 빌드와 릴리스

| | 개발 빌드 | 릴리스 |
| --- | --- | --- |
| 이름 / 패키지 | BodyShaper Dev / `com.example.bodyshaper.dev` | BodyShaper / `com.example.bodyshaper` |
| 만드는 법 | `npm run android` (debug) | `npm run release` |
| JS | Metro에서 받음(개발 PC가 켜져 있어야 함) | APK 안에 들어 있음 |
| 서버 | 개발 PC 서버 (설정에서 `http://<개발 PC Tailscale IP>:8080`) | 미니PC 서버 (`http://body.<도메인>:8080`) |

- 패키지가 달라서 한 기기에 같이 설치된다. 기기에 저장되는 설정(서버 주소, 휴식 시간)도 따로다.
- 개발 빌드의 패키지와 이름은 `plugins/with-dev-variant.js`가 debug 빌드에만 바꾼다.

## 실행

```powershell
npm install
npm run android        # JDK 17로 개발 빌드를 만들어 연결된 기기/에뮬레이터에 설치하고 Metro를 띄운다
```

- `android/` 폴더는 빌드할 때 생성되고 커밋하지 않는다. 네이티브 설정은 `app.json`에 둔다.
- 네이티브 설정(`app.json` 플러그인, 네이티브 라이브러리)을 바꾸면 `npm run android`로 다시 빌드한다. JS/TS만 바꾸면 Metro가 바로 반영한다.
- 개발 빌드의 기본 서버 주소는 `.env`의 `EXPO_PUBLIC_API_URL`이다(커밋 안 함). 없으면 에뮬레이터용 `http://10.0.2.2:8080`을 쓴다. 휴대폰에서는 설정 화면에서 개발 PC의 Tailscale IP로 바꾼다.

## 휴대폰을 케이블 없이 연결 (무선 adb, Tailscale)

개발 PC와 휴대폰 모두 Tailscale이 켜져 있으면 어디서든(모바일 데이터 포함) 연결된다.

```powershell
npm run phone -- 100.x.x.x     # 휴대폰의 Tailscale IP (포트를 빼면 5555)
```

- 연결하고 Metro(8081)를 `adb reverse`로 이어 준다. 이후 앱을 켜면 Metro에서 JS를 받는다.
- 주소를 매번 쓰기 싫으면 환경변수로 둔다: `setx ADB_PHONE 100.x.x.x` (새 터미널부터 적용) → `npm run phone`.
- **휴대폰을 재부팅하면 무선 adb가 꺼진다.** USB를 한 번 꽂고 `npm run phone`을 실행하면 스크립트가 다시 켜고 연결한다. 그 다음 케이블을 빼도 된다.
- 연결이 끊기면(PC 절전, 네트워크 변경) `npm run phone`을 다시 실행한다.
- 무선 adb는 휴대폰의 5555 포트를 연다. 이 PC처럼 휴대폰에서 한 번 허용한 PC만 접속할 수 있다. 개발을 안 할 때 끄려면 `adb -s 100.x.x.x:5555 usb`(USB 모드로 돌아감)를 실행하거나 휴대폰을 재부팅한다.
- 네이티브 빌드를 무선으로 설치할 때도 `npm run android -- --device <기기>`를 쓴다. 에뮬레이터와 같이 연결돼 있으면 `--device`로 고른다.

## 릴리스 APK

### 처음 한 번: 서명 키와 기본 서버 주소

1. 서명 키를 저장소 밖에 만든다(JDK의 `keytool`).
   ```powershell
   keytool -genkeypair -v -storetype PKCS12 -keystore C:\dev\keys\bodyshaper-release.jks -alias bodyshaper -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=BodyShaper"
   ```
2. 사용자 홈의 `~/.gradle/gradle.properties`(저장소 밖)에 키 정보를 둔다.
   ```properties
   BODYSHAPER_RELEASE_STORE_FILE=C:/dev/keys/bodyshaper-release.jks
   BODYSHAPER_RELEASE_STORE_PASSWORD=...
   BODYSHAPER_RELEASE_KEY_ALIAS=bodyshaper
   BODYSHAPER_RELEASE_KEY_PASSWORD=...
   ```
   `plugins/with-release-signing.js`가 release 빌드에 이 키를 쓰게 한다. 값이 없으면 릴리스 빌드가 멈춘다(디버그 키로 서명되지 않게).
3. **키 파일(`.jks`)과 `gradle.properties`를 다른 곳에 백업한다.** 잃어버리면 같은 앱으로 업데이트할 수 없어서 지우고 다시 설치해야 한다(기록은 서버에 있어서 남는다).
4. `app/.env.production.local`(커밋 안 함)에 기본 서버 주소를 둔다. 릴리스 번들을 만들 때 들어간다.
   ```
   EXPO_PUBLIC_API_URL=http://body.<도메인>:8080
   ```

### 만들고 설치하기

```powershell
npm run release                                            # dist\BodyShaper-<버전>.apk
adb -s <기기> install -r dist\BodyShaper-1.0.0.apk          # 설정과 화면 상태는 그대로 남는다
```

- `scripts/release.ps1`이 `expo prebuild` 후 JDK 17로 `gradlew assembleRelease`를 돌린다. 처음에는 오래 걸린다(모든 ABI, 30분 넘게 걸렸다).
- **업데이트할 때는 `app.json`의 `android.versionCode`를 1 올린다**(`version`은 화면에 보이는 버전). 같은 키로 서명해야 `install -r`로 덮어쓴다.
- 설치한 APK가 우리 키로 서명됐는지는 `apksigner verify --print-certs dist\BodyShaper-<버전>.apk`(SDK build-tools)로 본다. `keytool -printcert -jarfile`은 v2 서명을 보여주지 않는다.
- 휴대폰이 모바일 데이터에서 `body.<도메인>`에 접속하려면 DNS에 AAAA 레코드가 있어야 한다(`docs/미니PC-배포-가이드.md` 2절 7번).

## 검사

```powershell
npm run typecheck
npm run lint
npm test
```

## 구조

```
src/app/          화면 (파일 이름이 경로)
src/api/          서버 요청
src/components/   공통 컴포넌트
src/theme/        디자인 토큰 (색, 글자, 간격)
assets/fonts/     Pretendard (OFL)
```
