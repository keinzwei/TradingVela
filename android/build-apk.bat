@echo off
setlocal
echo ======================================================
echo  TradingVela-1.3.0 Android APK Builder (Kotlin + WebView)
echo ======================================================

echo [1/3] Building Vela WebGL2 + PineTS web bundle into app\src\main\assets\dist ...
cd web-engine
call npm install
if errorlevel 1 goto :fail
call npm run build:android
if errorlevel 1 goto :fail
cd ..

echo [2/3] Building TradingVela-1.3.0.apk via Gradle ...
if exist gradlew.bat (
    call gradlew.bat assembleRelease
) else (
    gradle assembleRelease
)
if errorlevel 1 goto :fail

echo [3/3] Copying APK to release\TradingVela-1.3.0.apk ...
if not exist release mkdir release
copy /Y app\build\outputs\apk\release\TradingVela-1.3.0.apk release\TradingVela-1.3.0.apk

echo.
echo DONE! APK siap di: release\TradingVela-1.3.0.apk
pause
exit /b 0

:fail
echo.
echo [ERROR] Build gagal. Periksa pesan error di atas.
pause
exit /b 1
