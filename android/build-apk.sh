#!/usr/bin/env bash
set -euo pipefail

echo "[1/3] Building Vela WebGL2 + PineTS web bundle..."
(cd web-engine && npm install && npm run build:android)

echo "[2/3] Building TradingVela-1.3.0.apk..."
if [ -x "./gradlew" ]; then
  ./gradlew assembleRelease
else
  gradle assembleRelease
fi

echo "[3/3] Copying APK to release/TradingVela-1.3.0.apk..."
mkdir -p release
cp app/build/outputs/apk/release/TradingVela-1.3.0.apk release/TradingVela-1.3.0.apk
echo "DONE! Output: release/TradingVela-1.3.0.apk"
