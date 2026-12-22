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

## 실행

```powershell
npm install
npm run android        # JDK 17로 빌드해서 연결된 기기/에뮬레이터에 설치하고 Metro를 띄운다
```

- `android/` 폴더는 빌드할 때 생성되고 커밋하지 않는다. 네이티브 설정은 `app.json`에 둔다.
- 네이티브 설정(`app.json` 플러그인, 네이티브 라이브러리)을 바꾸면 `npm run android`로 다시 빌드한다. JS/TS만 바꾸면 Metro가 바로 반영한다.
- 기본 서버 주소는 `.env`의 `EXPO_PUBLIC_API_URL`이다(커밋 안 함). 없으면 에뮬레이터용 `http://10.0.2.2:8080`을 쓴다. 앱 설정 화면에서 바꿀 수 있다.

## 검사

```powershell
npm run typecheck
npm run lint
```

## 구조

```
src/app/          화면 (파일 이름이 경로)
src/api/          서버 요청
src/components/   공통 컴포넌트
src/theme/        디자인 토큰 (색, 글자, 간격)
assets/fonts/     Pretendard (OFL)
```
