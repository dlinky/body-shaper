# 휴대폰을 케이블 없이 adb로 연결한다 (Tailscale 경유). npm run phone
#   주소: 인자(npm run phone -- 100.x.x.x) 또는 환경변수 ADB_PHONE. 포트를 빼면 5555
#   연결 후 Metro(8081)를 adb reverse로 이어 준다.
#   휴대폰을 재부팅하면 무선 adb가 꺼진다. 그때는 USB를 한 번 꽂고 다시 실행하면 이 스크립트가 켠다.
# Stop이면 PowerShell 5.1에서 adb의 stderr 출력만으로 멈춘다. 실패는 아래에서 직접 throw한다
$ErrorActionPreference = 'Continue'

if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$adb = Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'

$address = if ($args.Count -gt 0) { [string]$args[0] } else { $env:ADB_PHONE }
if (-not $address) { throw '휴대폰 주소가 없습니다. npm run phone -- <휴대폰 Tailscale IP> 또는 환경변수 ADB_PHONE을 설정하세요.' }
if ($address -notmatch ':\d+$') { $address = "${address}:5555" }

function Connect-Phone {
    $out = (& $adb connect $address 2>&1 | ForEach-Object { "$_" }) -join "`n"
    Write-Host $out.Trim()
    $state = & $adb -s $address get-state 2>$null
    return ($state -eq 'device')
}

if (-not (Connect-Phone)) {
    # 재부팅 등으로 무선 adb가 꺼진 경우: USB로 연결된 기기가 있으면 켠다
    $usb = & $adb devices | Select-String -Pattern '^\w+\s+device$' | Where-Object { $_.Line -notmatch '^emulator-' }
    if (-not $usb) { throw "연결 실패. 휴대폰과 PC의 Tailscale이 켜져 있는지 보고, 안 되면 USB를 꽂고 다시 실행하세요." }
    $serial = ($usb[0].Line -split '\s+')[0]
    Write-Host "USB 기기($serial)에서 무선 adb(5555)를 켭니다"
    & $adb -s $serial tcpip 5555 | Out-Host
    Start-Sleep -Seconds 4
    if (-not (Connect-Phone)) { throw '무선 adb를 켰지만 연결하지 못했습니다.' }
}

& $adb -s $address reverse tcp:8081 tcp:8081 | Out-Null
Write-Host "연결됨: $address (Metro 8081 연결). 케이블을 빼도 됩니다."
