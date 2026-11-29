# TradingVela Desktop
<img width="1917" height="1127" alt="image" src="https://github.com/user-attachments/assets/f4d4ee56-fda3-469d-b74e-5baaa1c80d5b" />
<img width="1917" height="1131" alt="image" src="https://github.com/user-attachments/assets/b9514f08-5b04-4129-89f5-1aee349e4d73" />

Aplikasi desktop trading profesional berbasis **Electron + Chromium** yang mem-porting arsitektur antarmuka **KLineChart Pro (SolidJS + LESS)** menjadi tampilan setara **TradingView Desktop**, ditenagai sepenuhnya oleh engine **Vela™ WebGL2 (`@luxalgo/vela`)** dan runtime **PineTS (`@luxalgo/vela-pinets` + `pinets`)**.

---

## Fitur Utama

- **Tampilan 99,9% TradingView Desktop**:
  - **Frameless Electron Titlebar & Multi-Tab**: Tab pasar live dengan harga real-time, menu aplikasi, mode layar penuh (`F11`), dan kontrol jendela native Windows (`Minimize`, `Maximize`, `Close`).
  - **Top Header Toolbar (`PeriodBar`)**: Pencarian simbol (`SymbolSearchModal`), perbandingan simbol (`+ Compare`), favorit timeframe (`1m` – `1M`), pilihan gaya grafik (`Candles`, `Hollow Candles`, `Bars`, `Heikin Ashi`, `Line`, `Step Line`, `Area`, `Baseline`, `Columns`), tombol `Indicators` (`/`), `Templates`, `Alert`, `Bar Replay`, `Undo/Redo`, **Multi-Chart Grid (`1`, `2v`, `2h`, `3r`, `4`)** lengkap dengan sinkronisasi Crosshair/Simbol/Interval, `Settings`, dan `Snapshot`.
  - **Left Drawing Toolbar (`DrawingBar`)**: Hasil porting ikon SVG & flyout menu KLineChart Pro yang dihubungkan ke **79 alat gambar interaktif Vela** (`Trend Line`, `Ray`, `Pitchfork`, `Fib Retracement`, `Gann Box`, `Fair Value Gap`, `Order Block`, `Liquidity`, `XABCD Harmonics`, `Elliott Wave`, `Long/Short Position`, `Lower-TF Magnifier`, `Measure Ruler`, `Magnet Off/Weak/Strong`, `Stay in Drawing Mode`, `Lock`, `Hide/Show`, `Clear`).
  - **In-Chart OHLCV Status Line & Legend**: Pembacaan `O H L C`, perubahan harga & persentase, serta volume secara real-time mengikuti crosshair tanpa bertabrakan dengan baris legenda indikator Vela.
  - **Chart Layar Penuh (v1.1)**: Kolom Watchlist/Right Sidebar dihapus sehingga grafik memakai seluruh lebar layar. Pencarian simbol tetap lewat `SymbolSearchModal`, dan Price Alerts lewat tombol `Alert` (`AlertModal`).
  - **Data Harga Real-Time Asli (v1.1)**: `RealMarketProvider` (Yahoo Finance + kalibrasi TradingView Scanner, mis. `OANDA:XAUUSD`) untuk Forex/Emas/Indeks/Saham, serta `data-api.binance.vision` untuk kripto. Seluruh koneksi melalui DNS Cloudflare `1.1.1.1` (DNS-over-HTTPS).
  - **Bottom Range Bar, Pine Script® Editor & Strategy Tester**:
    - **Pine Editor**: Tulis, buka file `.pine`, simpan `.pine`, dan jalankan indikator maupun strategi **Pine Script® v5 & v6** secara langsung di Web Worker melalui `@luxalgo/vela-pinets`.
    - **Strategy Tester**: Ringkasan metrik backtest (`Net Profit`, `Total Closed Trades`, `Percent Profitable`, `Account Equity`) serta tabel riwayat transaksi (`List of Trades`) otomatis dari eksekusi `strategy()` PineTS.

---

## Perubahan v1.1

1. **Watchlist dihapus** → chart tampil penuh selebar layar.
2. **Timeframe default `1D`** (1 Hari).
3. **Perbaikan tombol**: tombol `✕` (modal, tab, jendela), `Bar Style`, serta seluruh dropdown (Timeframe, Templates, Layout, Menu Aplikasi, flyout Drawing) kini bisa diklik. Toolbar responsif: tidak ada tombol yang terpotong di lebar layar 1024–1920 px (timeframe yang disembunyikan tetap tersedia di dropdown `All Timeframes`).
4. **Autosave Layout saat keluar** (tombol `✕`, `Alt+F4`, menu *Save Layout & Exit*, maupun tutup dari Taskbar) ke `%APPDATA%\TradingVela\workspace-layout-v1.1.json`, lalu dipulihkan otomatis saat aplikasi dibuka kembali. Reset via menu *Reset Layout to Default*.
5. **Aset default `XAUUSD`** (OANDA, Gold Spot / U.S. Dollar).
6. **DNS Cloudflare `1.1.1.1` tertanam** (DoH `secure` di Chromium + `dns.setServers` di Node), ditandai lencana hijau `● DNS 1.1.1.1` di bar bawah.

File hasil kompilasi: `release\TradingVela.exe` (portable, satu file) dan `release\win-unpacked\TradingVela.exe`.

---

## Cara Menjalankan

```bash
# 1. Mode pengembangan (Vite HMR + Electron live window)
npm run dev

# 2. Menjalankan aplikasi Electron dari hasil build produksi
npm start

# 3. Membuat paket aplikasi Windows (folder siap jalan di ./release)
npm run dist:win
```

---

## Pintasan Keyboard (Shortcuts)

| Pintasan | Fungsi |
| --- | --- |
| `/` | Buka dialog **Indicators, Metrics & Strategies** |
| `Alt + T` | Aktifkan **Trend Line** |
| `Alt + H` | Aktifkan **Horizontal Line** |
| `Alt + V` | Aktifkan **Vertical Line** |
| `Alt + F` | Aktifkan **Fibonacci Retracement** |
| `Alt + S` | Ambil **Chart Snapshot (PNG)** |
| `Ctrl + T` | Buka **Tab Grafik Baru** |
| `Ctrl + O` | Buka file **`.pine`** dari komputer |
| `Ctrl + Enter` | Jalankan / perbarui kode di **Pine Editor** |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo objek gambar |
| `F11` | Layar penuh (Fullscreen) |
| `Esc` | Kembalikan kursor ke Crosshair / tutup modal |

---

## Lisensi & Atribusi

- **Chart Engine**: Powered by [Vela™](https://velacharts.dev) (`@luxalgo/vela`, Apache-2.0, termasuk atribusi sesuai `NOTICE`).
- **Pine Script® Runtime**: Powered by [PineTS](https://github.com/LuxAlgo/PineTS) & [`@luxalgo/vela-pinets`](https://github.com/LuxAlgo/Vela-pinets) (AGPL-3.0).
- **UI Components & Icons Base**: Ported & adapted from [KLineChart Pro](https://github.com/klinecharts/pro) (Apache-2.0).
