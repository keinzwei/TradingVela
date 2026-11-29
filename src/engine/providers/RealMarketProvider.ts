import type {
  BarRange,
  DataProvider,
  OHLCV,
  ProviderInfo,
  SymbolDescriptor,
  SymbolInfo as VelaSymbolInfo,
} from '@luxalgo/vela';
import { fetchMarketJson } from '../netClient';
import type { SymbolInfo } from '../../types';

export interface RealInstrumentConfig {
  info: SymbolInfo;
  yahooTicker: string;
  tvTicker: string;
  /** True when Yahoo uses a futures proxy (e.g. GC=F for Spot XAUUSD) that must be calibrated to live Spot price */
  calibrateToSpot?: boolean;
  timezone: string;
}

export const REAL_GLOBAL_INSTRUMENTS: RealInstrumentConfig[] = [
  {
    info: {
      ticker: 'XAUUSD',
      velaSymbol: 'global:XAUUSD',
      shortName: 'XAUUSD',
      name: 'Gold Spot / U.S. Dollar',
      exchange: 'OANDA',
      market: 'commodity',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'GC=F',
    tvTicker: 'OANDA:XAUUSD',
    calibrateToSpot: true,
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'XAGUSD',
      velaSymbol: 'global:XAGUSD',
      shortName: 'XAGUSD',
      name: 'Silver Spot / U.S. Dollar',
      exchange: 'OANDA',
      market: 'commodity',
      pricePrecision: 3,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'SI=F',
    tvTicker: 'OANDA:XAGUSD',
    calibrateToSpot: true,
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'USOIL',
      velaSymbol: 'global:USOIL',
      shortName: 'USOIL',
      name: 'WTI Crude Oil Spot',
      exchange: 'TVC',
      market: 'commodity',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'CL=F',
    tvTicker: 'TVC:USOIL',
    calibrateToSpot: true,
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'EURUSD',
      velaSymbol: 'global:EURUSD',
      shortName: 'EURUSD',
      name: 'Euro / U.S. Dollar',
      exchange: 'FX_IDC',
      market: 'forex',
      pricePrecision: 5,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'EURUSD=X',
    tvTicker: 'FX_IDC:EURUSD',
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'GBPUSD',
      velaSymbol: 'global:GBPUSD',
      shortName: 'GBPUSD',
      name: 'British Pound / U.S. Dollar',
      exchange: 'FX_IDC',
      market: 'forex',
      pricePrecision: 5,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'GBPUSD=X',
    tvTicker: 'FX_IDC:GBPUSD',
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'USDJPY',
      velaSymbol: 'global:USDJPY',
      shortName: 'USDJPY',
      name: 'U.S. Dollar / Japanese Yen',
      exchange: 'FX_IDC',
      market: 'forex',
      pricePrecision: 3,
      volumePrecision: 0,
      priceCurrency: 'JPY',
    },
    yahooTicker: 'USDJPY=X',
    tvTicker: 'FX_IDC:USDJPY',
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'AUDUSD',
      velaSymbol: 'global:AUDUSD',
      shortName: 'AUDUSD',
      name: 'Australian Dollar / U.S. Dollar',
      exchange: 'FX_IDC',
      market: 'forex',
      pricePrecision: 5,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'AUDUSD=X',
    tvTicker: 'FX_IDC:AUDUSD',
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'USDIDR',
      velaSymbol: 'global:USDIDR',
      shortName: 'USDIDR',
      name: 'U.S. Dollar / Indonesian Rupiah',
      exchange: 'FX_IDC',
      market: 'forex',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    yahooTicker: 'IDR=X',
    tvTicker: 'FX_IDC:USDIDR',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'DXY',
      velaSymbol: 'global:DXY',
      shortName: 'DXY',
      name: 'U.S. Dollar Currency Index',
      exchange: 'TVC',
      market: 'index',
      pricePrecision: 3,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'DX-Y.NYB',
    tvTicker: 'TVC:DXY',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'NAS100',
      velaSymbol: 'global:NAS100',
      shortName: 'NAS100',
      name: 'US Nasdaq 100 Index',
      exchange: 'NASDAQ',
      market: 'index',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: '^NDX',
    tvTicker: 'NASDAQ:NDX',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'SPX500',
      velaSymbol: 'global:SPX500',
      shortName: 'SPX500',
      name: 'S&P 500 Index',
      exchange: 'SP',
      market: 'index',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: '^GSPC',
    tvTicker: 'SP:SPX',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'NVDA',
      velaSymbol: 'global:NVDA',
      shortName: 'NVDA',
      name: 'NVIDIA Corporation',
      exchange: 'NASDAQ',
      market: 'stocks',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'NVDA',
    tvTicker: 'NASDAQ:NVDA',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'AAPL',
      velaSymbol: 'global:AAPL',
      shortName: 'AAPL',
      name: 'Apple Inc.',
      exchange: 'NASDAQ',
      market: 'stocks',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'AAPL',
    tvTicker: 'NASDAQ:AAPL',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'TSLA',
      velaSymbol: 'global:TSLA',
      shortName: 'TSLA',
      name: 'Tesla, Inc.',
      exchange: 'NASDAQ',
      market: 'stocks',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'TSLA',
    tvTicker: 'NASDAQ:TSLA',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'MSFT',
      velaSymbol: 'global:MSFT',
      shortName: 'MSFT',
      name: 'Microsoft Corporation',
      exchange: 'NASDAQ',
      market: 'stocks',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    yahooTicker: 'MSFT',
    tvTicker: 'NASDAQ:MSFT',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'BBCA',
      velaSymbol: 'global:BBCA',
      shortName: 'BBCA',
      name: 'Bank Central Asia Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    yahooTicker: 'BBCA.JK',
    tvTicker: 'IDX:BBCA',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'BMRI',
      velaSymbol: 'global:BMRI',
      shortName: 'BMRI',
      name: 'Bank Mandiri (Persero) Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    yahooTicker: 'BMRI.JK',
    tvTicker: 'IDX:BMRI',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'BBRI',
      velaSymbol: 'global:BBRI',
      shortName: 'BBRI',
      name: 'Bank Rakyat Indonesia (Persero) Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    yahooTicker: 'BBRI.JK',
    tvTicker: 'IDX:BBRI',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'TLKM',
      velaSymbol: 'global:TLKM',
      shortName: 'TLKM',
      name: 'Telkom Indonesia (Persero) Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    yahooTicker: 'TLKM.JK',
    tvTicker: 'IDX:TLKM',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'ANTM',
      velaSymbol: 'global:ANTM',
      shortName: 'ANTM',
      name: 'Aneka Tambang Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    yahooTicker: 'ANTM.JK',
    tvTicker: 'IDX:ANTM',
    timezone: 'Asia/Jakarta',
  },
];

export const DEFAULT_XAUUSD_SYMBOL: SymbolInfo = REAL_GLOBAL_INSTRUMENTS[0]!.info;

interface YahooQuerySpec {
  yahooInterval: string;
  defaultRange: string;
  aggregateMinutes?: number;
  isDailyOrCoarser?: boolean;
}

function mapTimeframeToYahoo(tf: string): YahooQuerySpec {
  const norm = tf.trim();
  switch (norm) {
    case '1':
    case '1m':
      return { yahooInterval: '1m', defaultRange: '5d' };
    case '3':
    case '3m':
      return { yahooInterval: '1m', defaultRange: '5d', aggregateMinutes: 3 };
    case '5':
    case '5m':
      return { yahooInterval: '5m', defaultRange: '1mo' };
    case '15':
    case '15m':
      return { yahooInterval: '15m', defaultRange: '1mo' };
    case '30':
    case '30m':
      return { yahooInterval: '30m', defaultRange: '1mo' };
    case '60':
    case '1h':
    case '1H':
      return { yahooInterval: '60m', defaultRange: '6mo' };
    case '120':
    case '2h':
    case '2H':
      return { yahooInterval: '60m', defaultRange: '6mo', aggregateMinutes: 120 };
    case '240':
    case '4h':
    case '4H':
      return { yahooInterval: '60m', defaultRange: '6mo', aggregateMinutes: 240 };
    case 'W':
    case '1W':
    case '1w':
      return { yahooInterval: '1wk', defaultRange: '10y', isDailyOrCoarser: true };
    case 'M':
    case '1M':
      return { yahooInterval: '1mo', defaultRange: 'max', isDailyOrCoarser: true };
    case 'D':
    case '1D':
    case '1d':
    default:
      return { yahooInterval: '1d', defaultRange: '5y', isDailyOrCoarser: true };
  }
}

function mapTimeframeToTvSuffix(tf: string): string {
  const norm = tf.trim();
  switch (norm) {
    case '1':
    case '1m':
      return '|1';
    case '3':
    case '3m':
    case '5':
    case '5m':
      return '|5';
    case '15':
    case '15m':
      return '|15';
    case '30':
    case '30m':
      return '|30';
    case '60':
    case '1h':
    case '1H':
      return '|60';
    case '120':
    case '2h':
    case '2H':
      return '|120';
    case '240':
    case '4h':
    case '4H':
      return '|240';
    case 'W':
    case '1W':
    case '1w':
      return '|1W';
    case 'M':
    case '1M':
      return '|1M';
    default:
      return '';
  }
}

interface TvLiveBarQuote {
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

async function fetchTvLiveQuote(tvTicker: string, tf: string): Promise<TvLiveBarQuote | null> {
  try {
    const sfx = mapTimeframeToTvSuffix(tf);
    const columns = [`open${sfx}`, `high${sfx}`, `low${sfx}`, `close${sfx}`, `volume${sfx}`];
    const body = JSON.stringify({
      symbols: { tickers: [tvTicker] },
      columns,
    });
    const res = await fetchMarketJson<{
      data?: Array<{ s: string; d: Array<number | null> }>;
    }>({
      url: 'https://scanner.tradingview.com/global/scan',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      timeoutMs: 6500,
    });

    const d = res?.data?.[0]?.d;
    if (!d || d[3] == null || !Number.isFinite(Number(d[3]))) return null;
    const close = Number(d[3]);
    const open = d[0] != null ? Number(d[0]) : close;
    const high = d[1] != null ? Number(d[1]) : Math.max(open, close);
    const low = d[2] != null ? Number(d[2]) : Math.min(open, close);
    const volume = d[4] != null ? Number(d[4]) : undefined;
    return { open, high, low, close, volume };
  } catch {
    return null;
  }
}

function aggregateBars(bars: OHLCV[], minutes: number): OHLCV[] {
  const bucketMs = minutes * 60_000;
  const map = new Map<number, OHLCV>();
  for (const b of bars) {
    const bucket = Math.floor(b.time / bucketMs) * bucketMs;
    const cur = map.get(bucket);
    if (!cur) {
      map.set(bucket, { ...b, time: bucket });
    } else {
      cur.high = Math.max(cur.high, b.high);
      cur.low = Math.min(cur.low, b.low);
      cur.close = b.close;
      cur.volume = (cur.volume ?? 0) + (b.volume ?? 0);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.time - b.time);
}

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          open?: Array<number | null>;
          high?: Array<number | null>;
          low?: Array<number | null>;
          close?: Array<number | null>;
          volume?: Array<number | null>;
        }>;
      };
    }>;
  };
}

async function fetchYahooBars(yahooTicker: string, tf: string, range: BarRange): Promise<OHLCV[]> {
  const spec = mapTimeframeToYahoo(tf);
  const hosts = [
    'https://query1.finance.yahoo.com',
    'https://query2.finance.yahoo.com',
  ];

  const encodedSym = encodeURIComponent(yahooTicker);
  let queryParams = `interval=${spec.yahooInterval}&includePrePost=false`;

  // Use explicit period1/period2 when Vela pages backwards for deeper history
  if (range.from != null && range.to != null) {
    const p1 = Math.max(0, Math.floor(range.from / 1000) - 86400 * 3);
    const p2 = Math.floor(range.to / 1000) + 86400;
    queryParams += `&period1=${p1}&period2=${p2}`;
  } else {
    queryParams += `&range=${spec.defaultRange}`;
  }

  let data: YahooChartResponse | null = null;
  let lastErr: unknown;

  for (const host of hosts) {
    try {
      data = await fetchMarketJson<YahooChartResponse>({
        url: `${host}/v8/finance/chart/${encodedSym}?${queryParams}`,
        timeoutMs: 8500,
      });
      if (data?.chart?.result?.[0]) break;
    } catch (err) {
      lastErr = err;
    }
  }

  const result = data?.chart?.result?.[0];
  if (!result || !result.timestamp || !result.indicators?.quote?.[0]) {
    if (lastErr) throw lastErr;
    return [];
  }

  const ts = result.timestamp;
  const q = result.indicators.quote[0];
  const rawBars: OHLCV[] = [];

  for (let i = 0; i < ts.length; i++) {
    const sec = ts[i];
    const o = q.open?.[i];
    const h = q.high?.[i];
    const l = q.low?.[i];
    const c = q.close?.[i];
    if (sec == null || o == null || h == null || l == null || c == null) continue;
    if (!Number.isFinite(o) || !Number.isFinite(h) || !Number.isFinite(l) || !Number.isFinite(c)) continue;

    let timeMs = sec * 1000;
    // Vela Rule: Daily/Weekly/Monthly bars open at 00:00 UTC of their date
    if (spec.isDailyOrCoarser) {
      const d = new Date(timeMs);
      timeMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
    }

    rawBars.push({
      time: timeMs,
      open: o,
      high: Math.max(o, h, c),
      low: Math.min(o, l, c),
      close: c,
      volume: q.volume?.[i] != null && Number.isFinite(q.volume[i]) ? Number(q.volume[i]) : 0,
    });
  }

  rawBars.sort((a, b) => a.time - b.time);

  // Deduplicate identical open-times (keeping latest values)
  const deduped: OHLCV[] = [];
  for (const b of rawBars) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.time === b.time) {
      deduped[deduped.length - 1] = b;
    } else {
      deduped.push(b);
    }
  }

  return spec.aggregateMinutes ? aggregateBars(deduped, spec.aggregateMinutes) : deduped;
}

export class RealMarketProvider implements DataProvider {
  info(): ProviderInfo {
    return {
      name: 'global',
      displayName: 'Global Real-Time Markets',
      supportedTimeframes: ['1', '3', '5', '15', '30', '60', '120', '240', 'D', 'W', 'M'],
      capabilities: {
        enumerate: true,
        stream: true,
        symbolInfo: true,
      },
    };
  }

  async listSymbols(): Promise<SymbolDescriptor[]> {
    return REAL_GLOBAL_INSTRUMENTS.map((item) => ({
      ticker: item.info.ticker,
      description: item.info.name,
      type: item.info.market,
      prefix: item.info.exchange,
    }));
  }

  private resolveInstrument(ticker: string): RealInstrumentConfig {
    const clean = ticker.trim().toUpperCase();
    const found = REAL_GLOBAL_INSTRUMENTS.find((s) => s.info.ticker === clean);
    if (found) return found;

    return {
      info: {
        ticker: clean,
        velaSymbol: `global:${clean}`,
        shortName: clean,
        name: clean,
        exchange: 'GLOBAL',
        market: 'stocks',
        pricePrecision: 2,
      },
      yahooTicker: clean,
      tvTicker: clean,
      timezone: 'America/New_York',
    };
  }

  async getSymbolInfo(ticker: string): Promise<VelaSymbolInfo | undefined> {
    const inst = this.resolveInstrument(ticker);
    const prec = inst.info.pricePrecision ?? 2;
    return {
      ticker: inst.info.ticker,
      description: inst.info.name ?? inst.info.ticker,
      type: inst.info.market ?? 'commodity',
      currency: inst.info.priceCurrency ?? 'USD',
      timezone: inst.timezone,
      session: '24x7',
      mintick: Number((10 ** -prec).toFixed(8)),
      timeframes: { finest: '1', default: '1D' },
    };
  }

  async getBars(ticker: string, timeframe: string, range: BarRange): Promise<OHLCV[]> {
    const inst = this.resolveInstrument(ticker);
    const prec = inst.info.pricePrecision ?? 2;
    const round = (v: number) => Number(v.toFixed(prec));

    // Fetch historical candles + real-time TradingView Spot quote concurrently
    const [barsResult, tvQuote] = await Promise.allSettled([
      fetchYahooBars(inst.yahooTicker, timeframe, range),
      fetchTvLiveQuote(inst.tvTicker, timeframe),
    ]);

    let bars: OHLCV[] = barsResult.status === 'fulfilled' ? barsResult.value : [];
    const spotQuote = tvQuote.status === 'fulfilled' ? tvQuote.value : null;

    // Fallback for XAUUSD if Yahoo is ever unreachable: use real PAXGUSDT gold klines from Binance Vision
    if (bars.length === 0 && inst.info.ticker === 'XAUUSD') {
      try {
        const tfMap: Record<string, string> = {
          '1': '1m', '5': '5m', '15': '15m', '30': '30m',
          '60': '1h', '240': '4h', D: '1d', '1D': '1d', W: '1w', M: '1M',
        };
        const iv = tfMap[timeframe] ?? '1d';
        const raw = await fetchMarketJson<Array<Array<string | number>>>({
          url: `https://data-api.binance.vision/api/v3/klines?symbol=PAXGUSDT&interval=${iv}&limit=${range.limit ?? 500}`,
        });
        bars = raw.map((k) => ({
          time: Number(k[0]),
          open: Number(k[1]),
          high: Number(k[2]),
          low: Number(k[3]),
          close: Number(k[4]),
          volume: Number(k[5]),
        }));
      } catch {
        // Ignore fallback failure
      }
    }

    if (bars.length === 0) return [];

    // Calibrate futures-backed commodities (XAUUSD, XAGUSD, USOIL) to exact live Spot price!
    if (spotQuote && spotQuote.close > 0) {
      const lastBar = bars[bars.length - 1]!;
      if (inst.calibrateToSpot && lastBar.close > 0) {
        const ratio = spotQuote.close / lastBar.close;
        // Sanity check ratio (within ±8% carry basis)
        if (ratio > 0.92 && ratio < 1.08) {
          bars = bars.map((b) => ({
            time: b.time,
            open: round(b.open * ratio),
            high: round(b.high * ratio),
            low: round(b.low * ratio),
            close: round(b.close * ratio),
            volume: b.volume,
          }));
        }
      }

      // Snap the newest bar's close (and daily OHLC when on 1D) to exact live TradingView Spot quote
      const newest = bars[bars.length - 1]!;
      const isDaily = timeframe === 'D' || timeframe === '1D' || timeframe === '1d';
      if (isDaily && inst.calibrateToSpot) {
        bars[bars.length - 1] = {
          ...newest,
          open: round(spotQuote.open),
          high: round(Math.max(spotQuote.open, spotQuote.high, spotQuote.close)),
          low: round(Math.min(spotQuote.open, spotQuote.low, spotQuote.close)),
          close: round(spotQuote.close),
          volume: spotQuote.volume ?? newest.volume,
        };
      } else {
        const c = round(spotQuote.close);
        bars[bars.length - 1] = {
          ...newest,
          close: c,
          high: round(Math.max(newest.high, c)),
          low: round(Math.min(newest.low, c)),
        };
      }
    }

    // Filter to requested range window if specified
    if (range.to != null) {
      bars = bars.filter((b) => b.time <= range.to! + 86_400_000);
    }
    if (range.limit != null && bars.length > range.limit) {
      bars = bars.slice(bars.length - range.limit);
    }

    return bars;
  }

  subscribe(ticker: string, timeframe: string, onBar: (bar: OHLCV) => void): () => void {
    const inst = this.resolveInstrument(ticker);
    const prec = inst.info.pricePrecision ?? 2;
    const round = (v: number) => Number(v.toFixed(prec));
    let disposed = false;
    let lastKnownBar: OHLCV | null = null;

    // Seed last bar open-time from getBars once, then stream live TradingView quotes every 2.5s
    const seedAndPoll = async () => {
      try {
        const recent = await this.getBars(ticker, timeframe, { limit: 3 });
        if (recent.length > 0 && !disposed) {
          lastKnownBar = { ...recent[recent.length - 1]! };
          onBar(lastKnownBar);
        }
      } catch {
        // Ignore initial seed error
      }
    };

    void seedAndPoll();

    const pollLive = async () => {
      if (disposed || !lastKnownBar) return;
      const live = await fetchTvLiveQuote(inst.tvTicker, timeframe);
      if (!live || disposed || !lastKnownBar) return;

      const isDaily = timeframe === 'D' || timeframe === '1D' || timeframe === '1d';
      const now = Date.now();
      const todayUtc = Date.UTC(
        new Date(now).getUTCFullYear(),
        new Date(now).getUTCMonth(),
        new Date(now).getUTCDate(),
      );

      if (isDaily && todayUtc > lastKnownBar.time && new Date(now).getUTCDay() !== 0 && new Date(now).getUTCDay() !== 6) {
        lastKnownBar = {
          time: todayUtc,
          open: round(live.open),
          high: round(Math.max(live.open, live.high, live.close)),
          low: round(Math.min(live.open, live.low, live.close)),
          close: round(live.close),
          volume: live.volume ?? 0,
        };
      } else {
        const c = round(live.close);
        lastKnownBar = {
          ...lastKnownBar,
          close: c,
          high: round(Math.max(lastKnownBar.high, c)),
          low: round(Math.min(lastKnownBar.low, c)),
          volume: live.volume ?? lastKnownBar.volume,
        };
      }

      onBar(lastKnownBar);
    };

    const timer = setInterval(() => void pollLive(), 2500);

    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }
}
