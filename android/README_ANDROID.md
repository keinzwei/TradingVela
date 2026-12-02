# TradingVela-1.3.0 Android (Kotlin + Jetpack Compose + Chromium WebView)

Aplikasi Android native untuk **TradingVela v1.3.0** yang menggunakan arsitektur hybrid seperti TradingView Android:
- **Shell & UI Native (Kotlin + Jetpack Compose):** Zero top-bar, bottom toolbar 99.9% menyerupai TradingView Android (`AAPL | 1D | 11 scrollable tools`), serta seluruh `ModalBottomSheet` native (Symbol Search, Timeframe, Drawing Tools, Indicators & PineTS Editor, Watchlist, Chart Style, Alerts, Chart Settings, Object Tree, More Menu).
- **Default Theme Light (`#FFFFFF`)** pada saat instalasi pertama, dengan switch 1-tap ke **OLED Dark (`#000000`)**.
- **Chart Engine (Android System WebView / Chromium + WebGL2):** Memuat bundle `TradingVela-1.3.0` (`@luxalgo/vela` + `pinets`) secara 100% lokal dari `app/src/main/assets/dist/` melalui `WebViewAssetLoader`.
- **Network Layer Native (OkHttp + Cloudflare 1.1.1.1 DoH + WebSocket Header Proxy):**
  - `CloudflareDoHClient.kt`: Bypass CORS & blokir DNS ISP lewat `https://1.1.1.1/dns-query`.
  - `NativeWebSocketProxy.kt`: Memproksi `wss://*.tradingview.com` dan `wss://*.yahoo.com` dengan header `Origin`, `Referer`, dan `User-Agent` valid agar Zero-Key Live WebSocket berjalan penuh di Android.

## Cara Build `TradingVela-1.3.0.apk`

### Prasyarat
- **Node.js 18+** (untuk build bundle `web-engine/`)
- **Android Studio Ladybug / Meerkat+** (JDK 17, Android SDK 35)

### Langkah Build Cepat (Windows / macOS / Linux)
1. Build web engine (`Vela + PineTS`) ke folder assets Android:
   ```bash
   cd web-engine
   npm install
   npm run build:android
   ```
   Output otomatis masuk ke `app/src/main/assets/dist/`.
2. Buka folder root `TradingVela-1.3.0-Android` di **Android Studio**, tunggu Gradle Sync selesai, lalu pilih **Build > Build Bundle(s) / APK(s) > Build APK(s)** (atau jalankan `build-apk.bat` di Windows / `./build-apk.sh` di Linux/macOS).
3. File APK jadi akan berada di:
   `app/build/outputs/apk/release/TradingVela-1.3.0.apk`
