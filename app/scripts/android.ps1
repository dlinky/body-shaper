# 앱을 빌드해서 연결된 기기(또는 에뮬레이터)에 설치하고 개발 서버를 띄운다.
# React Native의 Android 빌드는 JDK 17을 쓴다. 서버(Java 25)와 섞이지 않게 이 스크립트 안에서만 바꾼다.
# 사용: npm run android            (기기가 하나면 바로 설치)
#       npm run android -- --device (기기 선택)

$ErrorActionPreference = 'Stop'

$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-17.0.21.9-hotspot'
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"

if (-not (Test-Path "$env:JAVA_HOME\bin\java.exe")) { throw "JDK 17이 없다: $env:JAVA_HOME" }

Set-Location (Join-Path $PSScriptRoot '..')
npx expo run:android @args
exit $LASTEXITCODE
