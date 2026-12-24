# 릴리스 APK를 만든다. 설치는 adb install -r dist\BodyShaper-<버전>.apk
# 사용: npm run release
#
# - 서명 키: ~/.gradle/gradle.properties의 BODYSHAPER_RELEASE_* (plugins/with-release-signing.js, app/README.md)
# - 기본 서버 주소: app/.env.production.local의 EXPO_PUBLIC_API_URL (커밋 안 함). 릴리스 번들에 들어간다
# - android.ps1처럼 JDK 17은 이 스크립트 안에서만 쓴다

$ErrorActionPreference = 'Stop'

$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-17.0.21.9-hotspot'
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"
if (-not (Test-Path "$env:JAVA_HOME\bin\java.exe")) { throw "JDK 17이 없다: $env:JAVA_HOME" }

Set-Location (Join-Path $PSScriptRoot '..')

$envFile = '.env.production.local'
if (-not (Select-String -Path $envFile -Pattern '^EXPO_PUBLIC_API_URL=' -Quiet -ErrorAction SilentlyContinue)) {
  throw "$envFile 에 EXPO_PUBLIC_API_URL=http://body.<도메인>:8080 을 넣는다 (app/README.md)"
}

# android/가 없거나 설정이 바뀌었으면 다시 만든다(이미 있으면 바뀐 부분만)
& npx.cmd expo prebuild --platform android --no-install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Push-Location android
try {
  $env:NODE_ENV = 'production'
  & .\gradlew.bat assembleRelease
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
  Pop-Location
}

$version = (Get-Content app.json -Raw | ConvertFrom-Json).expo.version
New-Item -ItemType Directory -Force dist | Out-Null
$out = "dist\BodyShaper-$version.apk"
Copy-Item android\app\build\outputs\apk\release\app-release.apk $out -Force
Write-Host "만듦: $out"
Write-Host "설치: adb -s <기기> install -r $out"
