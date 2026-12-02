@echo off
setlocal
REM ============================================================================
REM Simpan file ini sebagai: upload-android-release.bat
REM Letakkan di dalam folder: E:\Desktop\TradingVela-1.3.0-Android\
REM (bersama file release-notes-v1.3.0.md)
REM Prasyarat: GitHub CLI (`gh`) sudah login (`gh auth login`)
REM ============================================================================

set REPO=keinzwei/TradingVela
set TAG=v1.3.0
set APK_PATH=release\TradingVela-1.3.0.apk
set NOTES_FILE=release-notes-v1.3.0.md

echo [1/4] Checking GitHub CLI authentication...
gh auth status >nul 2>&1
if errorlevel 1 (
    echo [ERROR] GitHub CLI belum login. Jalankan dulu: gh auth login
    pause
    exit /b 1
)

if not exist "%APK_PATH%" (
    echo [ERROR] File APK tidak ditemukan di %APK_PATH%. Jalankan build-apk.bat dulu.
    pause
    exit /b 1
)

echo [2/4] Uploading TradingVela-1.3.0.apk to %REPO% release %TAG%...
gh release upload %TAG% "%APK_PATH%" --repo %REPO% --clobber
if errorlevel 1 (
    echo [ERROR] Gagal mengupload APK ke GitHub Release.
    pause
    exit /b 1
)

echo [3/4] Updating Release Notes for %TAG%...
if exist "%NOTES_FILE%" (
    gh release edit %TAG% --repo %REPO% --notes-file "%NOTES_FILE%"
    if errorlevel 1 (
        echo [WARN] APK terupload, tetapi gagal update deskripsi release.
        pause
        exit /b 1
    )
) else (
    echo [WARN] %NOTES_FILE% tidak ditemukan di folder ini. Lewati update deskripsi.
)

echo [4/4] Done!
echo https://github.com/%REPO%/releases/tag/%TAG%
pause
endlocal
