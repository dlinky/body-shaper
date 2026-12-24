# 앱을 빌드해서 연결된 기기(또는 에뮬레이터)에 설치한다.
# 사용: npm run android                  (빌드, 설치, Metro 실행)
#       npm run android -- --device       (기기 선택)
#
# - React Native의 Android 빌드는 JDK 17을 쓴다. 서버(Java 25)와 섞이지 않게 이 스크립트 안에서만 바꾼다.
# - Windows 경로 260자 제한: 네이티브(C++) 빌드의 중간 파일 경로가 260자를 넘는다.
#   Windows 긴 경로 설정(LongPathsEnabled=1, 관리자 권한으로 한 번)과 새 CMake(plugins/with-cmake-version.js)로 해결한다.

$ErrorActionPreference = 'Stop'

$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-17.0.21.9-hotspot'
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"
if (-not (Test-Path "$env:JAVA_HOME\bin\java.exe")) { throw "JDK 17이 없다: $env:JAVA_HOME" }

$longPaths = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem').LongPathsEnabled
if ($longPaths -ne 1) { throw 'Windows 긴 경로 설정이 꺼져 있다 (LongPathsEnabled). app/README.md 참고' }

Set-Location (Join-Path $PSScriptRoot '..')
# npx는 npx.ps1로 실행되면 @args가 전달되지 않는다(--device 등이 사라짐). npx.cmd를 직접 부른다
# 개발 빌드는 패키지가 com.example.bodyshaper.dev다(plugins/with-dev-variant.js). 설치 후 이 앱을 연다
& npx.cmd expo run:android --app-id com.example.bodyshaper.dev @args
exit $LASTEXITCODE
