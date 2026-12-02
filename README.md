# TradingVela v1.3.0 - Desktop & Android (FINAL RELEASE)

## Free Download (v1.3.0 - Final)

[![Download Windows 64-bit](https://img.shields.io/badge/DOWNLOAD%20WINDOWS%2064--BIT-TRADINGVELA%20V1.3.0-2962ff?style=for-the-badge)](https://github.com/keinzwei/TradingVela/releases/download/v1.3.0/TradingVela-1.3.0.exe) [![Download Android APK](https://img.shields.io/badge/DOWNLOAD%20ANDROID%20APK-TRADINGVELA%201.3.0.APK-089981?style=for-the-badge&logo=android&logoColor=white)](https://github.com/keinzwei/TradingVela/releases/download/v1.3.0/TradingVela-1.3.0.apk) [![GitHub Releases](https://img.shields.io/badge/GITHUB-RELEASES%20V1.3.0-131722?style=for-the-badge&logo=github)](https://github.com/keinzwei/TradingVela/releases/tag/v1.3.0)

> Click the **blue button** to download `TradingVela-1.3.0.exe` (portable Windows 64-bit, no installation required) or the **green button** to download `TradingVela-1.3.0.apk` (Android 8.0+).

## TradingVela v1.3.0 Showcase (Light & OLED Dark Mode)

![TradingVela v1.3.0 Hero Showcase](docs/hero-v1.3-android.jpg)

---

## Key Features (v1.3.0 Final)

- **Zero-Key 0ms Live WebSocket Streaming (Hybrid Cascade)**:
  - **Layer 1 (0ms Push)**: Instant tick-by-tick real-time quotes via **TradingView Public WebSocket** (`unauthorized_user_token`) and **Yahoo Finance Live WebSocket** (native zero-dependency `yaticker` Protobuf decoder) with multiplexed connections and automatic reconnection.
  - **Layer 2 (Background Consensus & Failover)**: Multi-source background consensus every **5000ms** (`OpenBB` + `TradingView` + `Yahoo`) with spot calibration (`XAUUSD`, `XAGUSD`, `USOIL`) and automatic **2500ms** HTTP failover.
- **Native Android App (`android/` - Kotlin + Jetpack Compose + Chromium WebView)**:
  - Native Jetpack Compose shell paired with hardware-accelerated Android System WebView (WebGL2) for Vela & PineTS.
  - Full-screen mobile UI with a compact 2-line floating symbol/price header, horizontally scrollable bottom toolbar, dedicated **Analysis Hub**, **Light** default & **OLED Dark (`#000000`)** theme, and **auto-fullscreen on Landscape** rotation.
  - Embedded **OkHttp Cloudflare 1.1.1.1 DoH** and a native **OkHttp WebSocket Header Proxy** for zero-server live streaming directly on-device.
- **Desktop App (Electron + Chromium)**:
  - Pill-style top bar, floating OHLCV + `SELL / BUY` bar, collapsible Right Sidebar (Watchlist, Alerts, Object Tree, Data Window), and embedded Cloudflare `1.1.1.1` DoH.
- **92 Curated Global Instruments & Full Chart Styles**:
  - US Equities (NASDAQ/NYSE), Commodities, Forex, Global Indices, Indonesia IDX, Crypto (Binance), and Perpetuals (Hyperliquid), with full chart style support including **Candles**, **Hollow Candles**, **Heikin Ashi**, **Bars**, **Line**, **Area**, and **Baseline**.
- **Vela WebGL2 + PineTS (Pine Script v5 / v6)**:
  - Run custom Pine Script indicators and strategies locally with zero execution timeouts.

---

## Building from Source

### Windows Desktop (Electron + Vite)
```bash
npm install
npm run build
npm start
# Build portable Windows .exe:
npm run dist:win
```

### Android APK (Kotlin + Jetpack Compose + WebView)
```bash
cd android/web-engine
npm install
npm run build:android
cd ..
./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/TradingVela-1.3.0.apk
```

---

## License & Attribution

- **Chart Engine**: Powered by [Vela](https://velacharts.dev) (`@luxalgo/vela`, Apache-2.0).
- **Pine Script Runtime**: Powered by [PineTS](https://github.com/LuxAlgo/PineTS) & [`@luxalgo/vela-pinets`](https://github.com/LuxAlgo/Vela-pinets) (AGPL-3.0).
- **Market Data Platform**: Powered by [OpenBB Platform](https://openbb.co) (AGPL-3.0).
- **UI Components & Icons Base**: Ported & adapted from [KLineChart Pro](https://github.com/klinecharts/pro) (Apache-2.0).
