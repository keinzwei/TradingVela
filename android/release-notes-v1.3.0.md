# TradingVela v1.3.0 — Desktop & Android Release

TradingVela is a free, open-source charting platform powered by **Vela WebGL2**, **PineTS (Pine Script® v5/v6)**, **Zero-Key Live WebSocket Streaming**, and **Embedded Cloudflare 1.1.1.1 DoH**.

## Downloads

| Platform | File | Requirements |
| :--- | :--- | :--- |
| **Windows (x64 Portable)** | `TradingVela.exe` | Windows 10 / 11 (64-bit) |
| **Android (APK)** | `TradingVela-1.3.0.apk` | Android 8.0+ (API 26+) with Android System WebView |

## What's New in Android (`TradingVela-1.3.0.apk`)

* **Native Hybrid Architecture (Kotlin + Jetpack Compose + Chromium WebView):** Built on the same architectural pattern as modern mobile charting apps—native Jetpack Compose navigation and modal sheets paired with hardware-accelerated Android System WebView for Vela WebGL2 & PineTS rendering.
* **Clean Full-Screen Mobile UI:** Zero desktop toolbar clutter, compact 2-line floating symbol & live price header, horizontally scrollable bottom toolbar, and a dedicated **Analysis Hub** (Layout, Manage, Chart Settings, Pine Editor, Indicators, Compare, Alerts, Bar Replay, Indicator Templates, Chart Type, and Object Tree).
* **Light Default + OLED Dark Theme:** Opens in crisp Light mode (`#FFFFFF`) on first install with a 1-tap toggle to true OLED Dark (`#000000`).
* **Auto-Fullscreen on Landscape:** Automatically enters immersive edge-to-edge fullscreen when rotated to Landscape and exits cleanly back to Portrait.
* **Zero-Key Live WebSockets + Cloudflare 1.1.1.1 DoH:** Built-in OkHttp DNS-over-HTTPS (`1.1.1.1`) and a native OkHttp WebSocket header proxy keep TradingView & Yahoo Finance live streams running directly on-device with zero external server required.
* **92 Curated Global Instruments:** Fully synced with TradingVela Desktop v1.3.0 across US Stocks, Commodities, Forex, Indices, Crypto (Binance), and Perpetuals (Hyperliquid), plus full chart style support including **Heikin Ashi** and **Hollow Candles**.

## Building Android from Source

The Android Kotlin + Jetpack Compose source code is available in the `android/` directory of this repository:

```bash
cd android/web-engine
npm install
npm run build:android
cd ..
./gradlew assembleRelease
```

The signed release APK is generated at `app/build/outputs/apk/release/TradingVela-1.3.0.apk`.
