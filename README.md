# TradingVela Desktop v1.2
## Download Gratis (v1.2.0)
<p>
  <a href="https://github.com/keinzwei/TradingVela/releases/download/v1.2.0/TradingVela-1.2.0.exe">
    <img src="https://img.shields.io/badge/Download_Windows_64--bit-TradingVela--1.2.0.exe-2962ff?style=for-the-badge&logo=windows" alt="Download Windows (.exe)" />
  </a>
  <a href="https://github.com/keinzwei/TradingVela/releases/latest">
    <img src="https://img.shields.io/badge/GitHub-Releases_v1.2.0-181717?style=for-the-badge&logo=github" alt="GitHub Releases v1.2.0" />
  </a>
</p>

> Klik tombol biru di atas untuk langsung mengunduh **`TradingVela-1.2.0.exe`** (portable 64-bit, tanpa instalasi).
### Tampilan TradingVela v1.2 (Light & Dark Mode)
<img width="1917" height="1138" alt="b7b1ac41-042c-488c-8b62-5c2d7881ad5d" src="https://github.com/user-attachments/assets/d9526f19-2259-485d-b377-9c58b0d78592" />
<img width="1917" height="1131" alt="699ce9c9-f84e-48ef-b4f5-051147041add" src="https://github.com/user-attachments/assets/749be254-90e4-450b-a3af-92fdc7677c00" />

Aplikasi desktop trading berbasis **Electron + Chromium** yang mem-porting antarmuka **KLineChart Pro (SolidJS + LESS)** menjadi tampilan setara **TradingView Desktop**, ditenagai oleh engine **Vela™ WebGL2 (`@luxalgo/vela`)**, runtime **PineTS (`@luxalgo/vela-pinets` + `pinets`)**, dan **OpenBB Multi-Source Real-Time Engine**.

---

## Perubahan v1.2

### Perbaikan 3 Bug
1. **Default baru bersih (Light + AAPL, tanpa Volume & EMA Ribbon)**: Aplikasi dibuka dengan tema **Terang (Light)**, aset default **Apple Inc. (`AAPL`) · `1D`**, dan grafik bersih tanpa indikator Volume maupun EMA Ribbon (layout v1.1 lama tidak dimigrasi otomatis agar indikator lama tidak terbawa). Pengguna tetap dapat menambahkannya secara manual kapan saja lewat dialog **Indicators** (`/`) atau **Pine Editor**.
2. **Perbaikan tombol Close (`✕`) pada modal, tab, dan jendela**:
   - Area drag jendela Electron (`-webkit-app-region: drag`) kini dibatasi hanya pada ruang kosong titlebar (`.tv-titlebar-drag-spacer`), bukan seluruh header.
   - Seluruh modal (`.klinecharts-pro-modal`) kini dimulai di bawah titlebar 34px (`top: 34px`) dengan `no-drag` eksplisit dan tombol close berukuran `36×36 px`, sehingga tombol `✕` di pojok kanan atas modal tidak lagi tertimpa area drag jendela Windows dan langsung merespons klik pertama.
3. **Perbaikan Save Layout**:
   - Memperbaiki *race condition* autosave yang sebelumnya menimpa layout tersimpan sebelum proses pemulihan (*restore*) selesai.
   - Penulisan file layout (`%APPDATA%\TradingVela\workspace-layout-v1.2.json`) kini menyimpan **posisi zoom & geser grafik (`visibleRange`)**, konfigurasi renderer, tema, simbol/tab, gambar, dan parameter `inputs` indikator menggunakan penulisan atomik serta *flush* sinkron sebelum jendela ditutup.
   - Menambahkan menu **Save Layout Now (`Ctrl+S`)** di menu aplikasi serta notifikasi konfirmasi status penyimpanan aktual.

### Perubahan Utama: Sumber Data Harga Real-Time Multi-Sumber via OpenBB
- Mengganti `RealMarketProvider` dengan **`OpenBBMultiSourceProvider`** (`src/engine/providers/OpenBBMultiSourceProvider.ts`) yang menarik data harga real-time dari **beberapa sumber sekaligus secara paralel (`Promise.allSettled`)** menggunakan **OpenBB Platform REST API** (`http://127.0.0.1:6900/api/v1/...`):
  - **Equities**: `/api/v1/equity/price/historical` & `/api/v1/equity/price/quote` (`yfinance`, `cboe`, `fmp`, `polygon`, `tiingo`, `alpha_vantage`)
  - **Forex & Spot Metals**: `/api/v1/currency/price/historical` (`yfinance`, `fmp`, `polygon`, `tiingo`) + `/api/v1/derivatives/futures/historical` (`GC=F`, `SI=F`, `CL=F`)
  - **Indices & Crypto**: `/api/v1/index/price/historical` & `/api/v1/crypto/price/historical`
- **Multi-Source Consensus Fusion**: Menggabungkan harga real-time dari seluruh provider yang merespons dengan mode pilihan (*Median Consensus*, *Lowest Latency*, atau *Priority Order*), lengkap dengan telemetri latensi (ms) & spread (%) secara live.
- **Zero-Friction Fallback**: Jika server lokal `openbb-api` belum dijalankan, TradingVela otomatis menggunakan fallback multi-sumber langsung agar grafik tetap tampil real-time, serta menyediakan tombol **Start Local OpenBB** dan pengaturan provider melalui lencana **OpenBB** di bar bawah.

---

## Menjalankan OpenBB Platform API (Opsional / Direkomendasikan)

```bash
# 1. Install OpenBB Platform (Python 3.10+)
pip install openbb

# 2. Jalankan OpenBB API server (port default 6900)
openbb-api --host 127.0.0.1 --port 6900
# atau jalankan skrip Windows:
scripts\start-openbb.bat
# atau lewat npm:
npm run openbb:start
```

---

## Cara Menjalankan & Build Aplikasi

```bash
# 1. Install dependensi
npm install

# 2. Mode pengembangan (Vite HMR + Electron)
npm run dev

# 3. Jalankan build produksi di Electron
npm start

# 4. Build paket Windows (.exe portable di ./release)
npm run dist:win
```

---

## Lisensi & Atribusi

- **Chart Engine**: Powered by [Vela™](https://velacharts.dev) (`@luxalgo/vela`, Apache-2.0).
- **Pine Script® Runtime**: Powered by [PineTS](https://github.com/LuxAlgo/PineTS) & [`@luxalgo/vela-pinets`](https://github.com/LuxAlgo/Vela-pinets) (AGPL-3.0).
- **Market Data Platform**: Powered by [OpenBB Platform](https://openbb.co) (AGPL-3.0).
- **UI Components & Icons Base**: Ported & adapted from [KLineChart Pro](https://github.com/klinecharts/pro) (Apache-2.0).
