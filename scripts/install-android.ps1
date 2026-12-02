[CmdletBinding()]
param(
    [switch]$CleanInstall,
    [switch]$BuildOnly,
    [string]$DeviceSerial
)

$ErrorActionPreference = "Stop"
$AppId = "net.beeprojects.devices"
$GradleVersion = "8.9"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $RepoRoot

function Assert-Command([string]$Name, [string]$Hint) {
    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "$Name no está instalado o no está en PATH. $Hint"
    }
}

Write-Host ""
Write-Host "=== Bee Devices: compilación e instalación Android (Kotlin nativo) ===" -ForegroundColor Cyan
Assert-Command "git" "Instala Git for Windows."

$Branch = (git branch --show-current).Trim()
if ($Branch -ne "main") {
    throw "Este script actualiza exclusivamente main. Rama actual: '$Branch'. Cambia a main y vuelve a ejecutarlo."
}
$Changes = git status --porcelain
if ($LASTEXITCODE -ne 0) { throw "No se pudo comprobar el estado de Git." }
if ($Changes) {
    throw "Hay cambios locales sin guardar. Haz commit/stash o utiliza un clon limpio antes de actualizar."
}

Write-Host ""
Write-Host "[1/6] Descargando la última versión Kotlin de main..." -ForegroundColor Yellow
git fetch origin main
if ($LASTEXITCODE -ne 0) { throw "git fetch ha fallado." }
git pull --ff-only origin main
if ($LASTEXITCODE -ne 0) { throw "git pull ha fallado. No se han sobrescrito cambios locales." }

Write-Host ""
Write-Host "[2/6] Comprobando JDK y Android SDK..." -ForegroundColor Yellow
$JavaCandidates = @()
if ($env:JAVA_HOME) { $JavaCandidates += $env:JAVA_HOME }
$AdoptiumRoot = Join-Path $env:ProgramFiles "Eclipse Adoptium"
if (Test-Path $AdoptiumRoot) {
    $JavaCandidates += Get-ChildItem -Path $AdoptiumRoot -Directory -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }
}
$JavaCandidates += @(
    (Join-Path $env:ProgramFiles "Java"),
    (Join-Path $env:ProgramFiles "Android\Android Studio\jbr"),
    (Join-Path $env:LOCALAPPDATA "Programs\Eclipse Adoptium")
) | Where-Object { $_ -and (Test-Path $_) }

$JdkHome = $null
$DetectedJava = @()
foreach ($Candidate in ($JavaCandidates | Select-Object -Unique)) {
    $JavaExe = Join-Path $Candidate "bin\java.exe"
    if (-not (Test-Path $JavaExe)) { continue }
    # java.exe -version escribe su versión en stderr. PowerShell 7 puede tratarlo
    # como NativeCommandError si ErrorActionPreference sigue en Stop; aquí es salida esperada.
    $PreviousErrorActionPreference = $ErrorActionPreference
    try {
        $ErrorActionPreference = "Continue"
        $Output = (& $JavaExe -version 2>&1 | Out-String)
    } finally {
        $ErrorActionPreference = $PreviousErrorActionPreference
    }
    if ($Output -match 'version\s+"(\d+)') {
        $Major = [int]$Matches[1]
        $DetectedJava += "$Candidate (Java $Major)"
        if ($Major -ge 17 -and -not $JdkHome) { $JdkHome = $Candidate }
    }
}
if (-not $JdkHome) {
    $Found = if ($DetectedJava.Count) { $DetectedJava -join "; " } else { "No se encontró ningún JDK." }
    throw "Se requiere JDK 17 o superior. Detectado: $Found. Instala Temurin 17/21 y vuelve a ejecutar."
}
$env:JAVA_HOME = $JdkHome
$env:Path = "$(Join-Path $JdkHome 'bin');$env:Path"
Write-Host "JDK seleccionado: $JdkHome" -ForegroundColor Green

$SdkCandidates = @()
if ($env:ANDROID_SDK_ROOT) { $SdkCandidates += $env:ANDROID_SDK_ROOT }
if ($env:ANDROID_HOME) { $SdkCandidates += $env:ANDROID_HOME }
$SdkCandidates += @(
    (Join-Path $env:LOCALAPPDATA "Android\Sdk"),
    (Join-Path $env:USERPROFILE "AppData\Local\Android\Sdk"),
    (Join-Path $env:ProgramFiles "Android\Sdk")
) | Where-Object { $_ }

$AndroidSdk = $null
foreach ($Candidate in ($SdkCandidates | Select-Object -Unique)) {
    if (Test-Path (Join-Path $Candidate "platform-tools\adb.exe")) { $AndroidSdk = $Candidate; break }
}
if (-not $AndroidSdk) {
    throw "No se encuentra Android SDK (adb.exe). Instala Android Studio y Android SDK Platform-Tools."
}
$env:ANDROID_HOME = $AndroidSdk
$env:ANDROID_SDK_ROOT = $AndroidSdk
$env:Path = "$(Join-Path $AndroidSdk 'platform-tools');$env:Path"
$SdkManager = Join-Path $AndroidSdk "cmdline-tools\latest\bin\sdkmanager.bat"
if (-not (Test-Path $SdkManager)) {
    $SdkManager = Get-ChildItem (Join-Path $AndroidSdk "cmdline-tools") -Filter sdkmanager.bat -Recurse -ErrorAction SilentlyContinue |
        Select-Object -First 1 -ExpandProperty FullName
}
if ($SdkManager) {
    Write-Host "Comprobando paquetes Android SDK requeridos..." -ForegroundColor Yellow
    & $SdkManager --install "platforms;android-35" "build-tools;35.0.0" "platform-tools"
    if ($LASTEXITCODE -ne 0) { throw "No se pudieron instalar/verificar los paquetes Android SDK. Acepta las licencias desde Android Studio > SDK Manager." }
} else {
    $Platform = Join-Path $AndroidSdk "platforms\android-35\android.jar"
    $BuildTools = Join-Path $AndroidSdk "build-tools\35.0.0\aapt.exe"
    if (-not (Test-Path $Platform) -or -not (Test-Path $BuildTools)) {
        throw "Falta Android SDK Platform 35 o Build Tools 35.0.0 y no se encontró sdkmanager.bat para instalarlos."
    }
}
Write-Host "Android SDK: $AndroidSdk" -ForegroundColor Green

Write-Host ""
Write-Host "[3/6] Preparando Gradle $GradleVersion..." -ForegroundColor Yellow
# Usar siempre una distribución local fijada evita que un Gradle global incompatible
# o un alias de PowerShell rompa la instalación.
$GradleHome = Join-Path $env:LOCALAPPDATA "BeeDevices\gradle-$GradleVersion"
$Gradle = Join-Path $GradleHome "gradle-$GradleVersion\bin\gradle.bat"
if (-not (Test-Path $Gradle)) {
    New-Item -ItemType Directory -Force -Path $GradleHome | Out-Null
    $Zip = Join-Path $GradleHome "gradle-$GradleVersion-bin.zip"
    $Url = "https://services.gradle.org/distributions/gradle-$GradleVersion-bin.zip"
    Write-Host "Descargando Gradle $GradleVersion..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri $Url -OutFile $Zip
    $Expected = (Invoke-RestMethod -Uri "$Url.sha256").ToString().Trim().ToLowerInvariant()
    $Actual = (Get-FileHash -Path $Zip -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($Expected -notmatch '^[a-f0-9]{64}$' -or $Actual -ne $Expected) {
        Remove-Item $Zip -Force -ErrorAction SilentlyContinue
        throw "La verificación SHA-256 de Gradle ha fallado. Se ha descartado el archivo descargado."
    }
    Expand-Archive -Path $Zip -DestinationPath $GradleHome -Force
    Remove-Item $Zip -Force
}
if (-not (Test-Path $Gradle)) {
    throw "No se encuentra Gradle $GradleVersion tras la descarga y extracción: $Gradle"
}
$GradleVersionOutput = (& $Gradle --version 2>&1 | Out-String)
if ($LASTEXITCODE -ne 0 -or $GradleVersionOutput -notmatch "Gradle $GradleVersion") {
    throw "La distribución local no es Gradle $GradleVersion o no puede ejecutarse."
}
Write-Host "Gradle $GradleVersion listo (distribución aislada)." -ForegroundColor Green

Write-Host ""
Write-Host "[4/6] Ejecutando pruebas unitarias, compilación APK y Android Lint..." -ForegroundColor Yellow
& $Gradle --no-daemon --stacktrace -p native-android :app:testDebugUnitTest :app:assembleDebug :app:lintDebug
if ($LASTEXITCODE -ne 0) { throw "Las pruebas, compilación o Android Lint han fallado. Revisa el error de Gradle." }

$Apk = Join-Path $RepoRoot "native-android\app\build\outputs\apk\debug\app-debug.apk"
if (-not (Test-Path $Apk)) { throw "Gradle terminó, pero no se encuentra el APK esperado: $Apk" }
Write-Host "APK Kotlin nativo generado: $Apk" -ForegroundColor Green
if ($BuildOnly) {
    Write-Host "Modo BuildOnly: no se ha intentado instalar en un teléfono."
    exit 0
}

Write-Host ""
Write-Host "[5/6] Buscando dispositivo Android..." -ForegroundColor Yellow
$DeviceLines = @(& (Join-Path $AndroidSdk "platform-tools\adb.exe") devices)
if ($LASTEXITCODE -ne 0) { throw "adb devices ha fallado." }
$Connected = @($DeviceLines | Select-Object -Skip 1 | Where-Object { $_ -match "^\S+\s+device$" })
if ($DeviceSerial) {
    $Selected = @($Connected | Where-Object { ($_ -split "\s+")[0] -eq $DeviceSerial })
    if ($Selected.Count -ne 1) { throw "No se encuentra el dispositivo autorizado con serial '$DeviceSerial'." }
} else {
    if ($Connected.Count -eq 0) { throw "No hay ningún Android autorizado. Activa Depuración USB y acepta el diálogo RSA. APK disponible en: $Apk" }
    if ($Connected.Count -gt 1) { throw "Hay varios Android conectados. Repite con -DeviceSerial <SERIAL>." }
    $DeviceSerial = ($Connected[0] -split "\s+")[0]
}
$Adb = Join-Path $AndroidSdk "platform-tools\adb.exe"

Write-Host ""
Write-Host "[6/6] Instalando Bee Devices Kotlin nativo..." -ForegroundColor Yellow
if ($CleanInstall) {
    Write-Warning "CleanInstall desinstala Bee Devices y elimina sus datos locales, incluida la credencial de emparejamiento."
    $UninstallOutput = & $Adb -s $DeviceSerial uninstall $AppId 2>&1
    if ($LASTEXITCODE -ne 0 -and ($UninstallOutput -join " ") -notmatch "Unknown package|not installed") {
        throw "No se pudo desinstalar la versión anterior: $($UninstallOutput -join ' ')"
    }
}
& $Adb -s $DeviceSerial install -r $Apk
if ($LASTEXITCODE -ne 0) {
    throw "No se pudo instalar el APK. Si aparece INSTALL_FAILED_VERSION_DOWNGRADE o INSTALL_FAILED_UPDATE_INCOMPATIBLE, revisa la versión/firma instalada. -CleanInstall borra los datos locales y obliga a emparejar de nuevo."
}
Write-Host ""
Write-Host "Bee Devices Kotlin nativo compilado e instalado correctamente." -ForegroundColor Green
