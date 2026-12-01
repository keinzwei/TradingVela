# TradingVela Desktop v1.3.0 (FINAL RELEASE)

> **VERSI FINAL / FINAL RELEASE**
>
> **TradingVela Desktop v1.3.0 adalah VERSI FINAL.** Tidak ada pembaruan versi baru lagi setelah rilis ini.
>
> **TradingVela Desktop v1.3.0 is the FINAL version.** There will be no further version updates after this release.

## Download Gratis (v1.3.0 - Final)

[![Download Windows 64-bit](https://img.shields.io/badge/DOWNLOAD%20WINDOWS%2064--BIT-TRADINGVELA%20V1.3.0%20FINAL-2962ff?style=for-the-badge)](https://github.com/keinzwei/TradingVela/releases/download/v1.3.0/TradingVela-1.3.0.exe) [![GitHub Releases](https://img.shields.io/badge/GITHUB-RELEASES%20V1.3.0%20FINAL-131722?style=for-the-badge&logo=github)](https://github.com/keinzwei/TradingVela/releases/tag/v1.3.0)

> Klik tombol biru di atas untuk langsung mengunduh `TradingVela-1.3.0.exe` (portable Windows 64-bit, tanpa instalasi).

## Tampilan TradingVela v1.3.0 (Light & Dark Mode)

### Light Mode (Default)
![TradingVela Desktop v1.3.0 Light Mode](docs/preview-v1.3-light.png)

### Dark Mode
![TradingVela Desktop v1.3.0 Dark Mode](docs/preview-v1.3-dark.png)

---

## Fitur Utama v1.3.0 (Final)

- **Live WS 0 Detik Tanpa API Key / Tanpa BYOK (Hybrid Cascade)**:
  - **Lapisan 1 (0ms Push)**: Streaming real-time tick-by-tick langsung aktif lewat **TradingView Public WebSocket** (`unauthorized_user_token`) dan **Yahoo Finance Live WebSocket** (decoder Protobuf `yaticker` native) menggunakan koneksi Singleton/Multiplexing + auto-reconnect.
  - **Lapisan 2 (Background Consensus & Failover)**: Konsensus multi-sumber latar belakang setiap **5000ms** (`OpenBB` + `TradingView` + `Yahoo`) dengan kalibrasi spot (`XAUUSD`, `XAGUSD`, `USOIL`) dan failover otomatis ke HTTP **2500ms** jika WebSocket terblokir.
  - Lencana **Live WS** menyala hijau otomatis di bar bawah beserta **Real-Time Data Hub**.
- **Tampilan TradingView UI Clone (Light Default & OLED Dark Mode)**:
  - Topbar bergaya pil, floating OHLCV + tombol `SELL / BUY`, badge mata uang kanan atas, dan **Right Sidebar** (Watchlist, Alerts, Object Tree indikator PineTS & drawings, Data Window) yang tersembunyi secara default agar chart tampil penuh.
- **Symbol Search Lengkap + Pencarian Live Ticker**:
  - 68+ instrumen kurasi (Saham AS NASDAQ/NYSE, Forex OANDA, Komoditas, Indeks Global, Saham Indonesia IDX, dan Kripto Binance/Hyperliquid) serta pencarian ticker bebas secara real-time.
- **Vela WebGL2 + PineTS (Pine Script v5/v6)**, **Ikon Baru v1.3.0**, dan **Cloudflare 1.1.1.1 DoH** bawaan.

---

## Cara Menjalankan dari Source Code

```bash
npm install
npm run build
npm start
# Build portable Windows .exe:
npm run dist:win
```

---

## Lisensi & Atribusi

- **Chart Engine**: Powered by [Vela](https://velacharts.dev) (`@luxalgo/vela`, Apache-2.0).
- **Pine Script Runtime**: Powered by [PineTS](https://github.com/LuxAlgo/PineTS) & [`@luxalgo/vela-pinets`](https://github.com/LuxAlgo/Vela-pinets) (AGPL-3.0).
- **Market Data Platform**: Powered by [OpenBB Platform](https://openbb.co) (AGPL-3.0).
- **UI Components & Icons Base**: Ported & adapted from [KLineChart Pro](https://github.com/klinecharts/pro) (Apache-2.0).