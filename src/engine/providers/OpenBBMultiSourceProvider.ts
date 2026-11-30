import type {
  BarRange,
  DataProvider,
  OHLCV,
  ProviderInfo,
  SymbolDescriptor,
  SymbolInfo as VelaSymbolInfo,
} from '@luxalgo/vela';
import { fetchMarketJson } from '../netClient';
import type {
  OpenBBConfig,
  OpenBBFeedTelemetry,
  OpenBBProviderKey,
  OpenBBSourceQuote,
  SymbolInfo,
} from '../../types';

export interface OpenBBInstrumentConfig {
  info: SymbolInfo;
  /** Asset class used to route to the right OpenBB /api/v1/... router */
  assetClass: 'commodity' | 'forex' | 'index' | 'equity' | 'crypto';
  /** Canonical symbol passed to OpenBB currency/equity/index/crypto endpoints */
  openbbSymbol: string;
  /** Yahoo / OpenBB yfinance symbol (e.g. GC=F, EURUSD=X, ^NDX, BBCA.JK) */
  yahooTicker: string;
  /** TradingView scanner ticker for multi-source fallback & spot calibration */
  tvTicker: string;
  /** Optional Binance symbol for 24/7 gold/crypto fallback */
  binanceProxy?: string;
  /** True when futures proxy (GC=F / SI=F / CL=F) should calibrate to live Spot consensus */
  calibrateToSpot?: boolean;
  timezone: string;
}

export const DEFAULT_OPENBB_CONFIG: OpenBBConfig = {
  baseUrl: 'http://127.0.0.1:6900',
  providers: ['yfinance', 'cboe', 'fmp', 'polygon', 'tiingo', 'alpha_vantage'],
  consensusMode: 'median',
  pollIntervalMs: 2500,
  autoStartLocal: true,
  enableDirectFallback: true,
};

export const OPENBB_GLOBAL_INSTRUMENTS: OpenBBInstrumentConfig[] = [
  {
    info: {
      ticker: 'XAUUSD',
      velaSymbol: 'openbb:XAUUSD',
      shortName: 'XAUUSD',
      name: 'Gold Spot / U.S. Dollar',
      exchange: 'OPENBB',
      market: 'commodity',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'commodity',
    openbbSymbol: 'XAUUSD',
    yahooTicker: 'GC=F',
    tvTicker: 'OANDA:XAUUSD',
    binanceProxy: 'PAXGUSDT',
    calibrateToSpot: true,
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'XAGUSD',
      velaSymbol: 'openbb:XAGUSD',
      shortName: 'XAGUSD',
      name: 'Silver Spot / U.S. Dollar',
      exchange: 'OPENBB',
      market: 'commodity',
      pricePrecision: 3,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'commodity',
    openbbSymbol: 'XAGUSD',
    yahooTicker: 'SI=F',
    tvTicker: 'OANDA:XAGUSD',
    calibrateToSpot: true,
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'USOIL',
      velaSymbol: 'openbb:USOIL',
      shortName: 'USOIL',
      name: 'WTI Crude Oil Spot',
      exchange: 'OPENBB',
      market: 'commodity',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'commodity',
    openbbSymbol: 'CL=F',
    yahooTicker: 'CL=F',
    tvTicker: 'TVC:USOIL',
    calibrateToSpot: true,
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'EURUSD',
      velaSymbol: 'openbb:EURUSD',
      shortName: 'EURUSD',
      name: 'Euro / U.S. Dollar',
      exchange: 'OPENBB',
      market: 'forex',
      pricePrecision: 5,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'forex',
    openbbSymbol: 'EURUSD',
    yahooTicker: 'EURUSD=X',
    tvTicker: 'FX_IDC:EURUSD',
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'GBPUSD',
      velaSymbol: 'openbb:GBPUSD',
      shortName: 'GBPUSD',
      name: 'British Pound / U.S. Dollar',
      exchange: 'OPENBB',
      market: 'forex',
      pricePrecision: 5,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'forex',
    openbbSymbol: 'GBPUSD',
    yahooTicker: 'GBPUSD=X',
    tvTicker: 'FX_IDC:GBPUSD',
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'USDJPY',
      velaSymbol: 'openbb:USDJPY',
      shortName: 'USDJPY',
      name: 'U.S. Dollar / Japanese Yen',
      exchange: 'OPENBB',
      market: 'forex',
      pricePrecision: 3,
      volumePrecision: 0,
      priceCurrency: 'JPY',
    },
    assetClass: 'forex',
    openbbSymbol: 'USDJPY',
    yahooTicker: 'USDJPY=X',
    tvTicker: 'FX_IDC:USDJPY',
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'AUDUSD',
      velaSymbol: 'openbb:AUDUSD',
      shortName: 'AUDUSD',
      name: 'Australian Dollar / U.S. Dollar',
      exchange: 'OPENBB',
      market: 'forex',
      pricePrecision: 5,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'forex',
    openbbSymbol: 'AUDUSD',
    yahooTicker: 'AUDUSD=X',
    tvTicker: 'FX_IDC:AUDUSD',
    timezone: 'Etc/UTC',
  },
  {
    info: {
      ticker: 'USDIDR',
      velaSymbol: 'openbb:USDIDR',
      shortName: 'USDIDR',
      name: 'U.S. Dollar / Indonesian Rupiah',
      exchange: 'OPENBB',
      market: 'forex',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    assetClass: 'forex',
    openbbSymbol: 'USDIDR',
    yahooTicker: 'IDR=X',
    tvTicker: 'FX_IDC:USDIDR',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'DXY',
      velaSymbol: 'openbb:DXY',
      shortName: 'DXY',
      name: 'U.S. Dollar Currency Index',
      exchange: 'OPENBB',
      market: 'index',
      pricePrecision: 3,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'index',
    openbbSymbol: 'DX-Y.NYB',
    yahooTicker: 'DX-Y.NYB',
    tvTicker: 'TVC:DXY',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'NAS100',
      velaSymbol: 'openbb:NAS100',
      shortName: 'NAS100',
      name: 'US Nasdaq 100 Index',
      exchange: 'OPENBB',
      market: 'index',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'index',
    openbbSymbol: '^NDX',
    yahooTicker: '^NDX',
    tvTicker: 'NASDAQ:NDX',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'SPX500',
      velaSymbol: 'openbb:SPX500',
      shortName: 'SPX500',
      name: 'S&P 500 Index',
      exchange: 'OPENBB',
      market: 'index',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'index',
    openbbSymbol: '^GSPC',
    yahooTicker: '^GSPC',
    tvTicker: 'SP:SPX',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'NVDA',
      velaSymbol: 'openbb:NVDA',
      shortName: 'NVDA',
      name: 'NVIDIA Corporation',
      exchange: 'OPENBB',
      market: 'stocks',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'equity',
    openbbSymbol: 'NVDA',
    yahooTicker: 'NVDA',
    tvTicker: 'NASDAQ:NVDA',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'AAPL',
      velaSymbol: 'openbb:AAPL',
      shortName: 'AAPL',
      name: 'Apple Inc.',
      exchange: 'OPENBB',
      market: 'stocks',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'equity',
    openbbSymbol: 'AAPL',
    yahooTicker: 'AAPL',
    tvTicker: 'NASDAQ:AAPL',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'TSLA',
      velaSymbol: 'openbb:TSLA',
      shortName: 'TSLA',
      name: 'Tesla, Inc.',
      exchange: 'OPENBB',
      market: 'stocks',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'equity',
    openbbSymbol: 'TSLA',
    yahooTicker: 'TSLA',
    tvTicker: 'NASDAQ:TSLA',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'MSFT',
      velaSymbol: 'openbb:MSFT',
      shortName: 'MSFT',
      name: 'Microsoft Corporation',
      exchange: 'OPENBB',
      market: 'stocks',
      pricePrecision: 2,
      volumePrecision: 0,
      priceCurrency: 'USD',
    },
    assetClass: 'equity',
    openbbSymbol: 'MSFT',
    yahooTicker: 'MSFT',
    tvTicker: 'NASDAQ:MSFT',
    timezone: 'America/New_York',
  },
  {
    info: {
      ticker: 'BBCA',
      velaSymbol: 'openbb:BBCA',
      shortName: 'BBCA',
      name: 'Bank Central Asia Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    assetClass: 'equity',
    openbbSymbol: 'BBCA.JK',
    yahooTicker: 'BBCA.JK',
    tvTicker: 'IDX:BBCA',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'BMRI',
      velaSymbol: 'openbb:BMRI',
      shortName: 'BMRI',
      name: 'Bank Mandiri (Persero) Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    assetClass: 'equity',
    openbbSymbol: 'BMRI.JK',
    yahooTicker: 'BMRI.JK',
    tvTicker: 'IDX:BMRI',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'BBRI',
      velaSymbol: 'openbb:BBRI',
      shortName: 'BBRI',
      name: 'Bank Rakyat Indonesia (Persero) Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    assetClass: 'equity',
    openbbSymbol: 'BBRI.JK',
    yahooTicker: 'BBRI.JK',
    tvTicker: 'IDX:BBRI',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'TLKM',
      velaSymbol: 'openbb:TLKM',
      shortName: 'TLKM',
      name: 'Telkom Indonesia (Persero) Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    assetClass: 'equity',
    openbbSymbol: 'TLKM.JK',
    yahooTicker: 'TLKM.JK',
    tvTicker: 'IDX:TLKM',
    timezone: 'Asia/Jakarta',
  },
  {
    info: {
      ticker: 'ANTM',
      velaSymbol: 'openbb:ANTM',
      shortName: 'ANTM',
      name: 'Aneka Tambang Tbk PT',
      exchange: 'IDX',
      market: 'stocks',
      pricePrecision: 0,
      volumePrecision: 0,
      priceCurrency: 'IDR',
    },
    assetClass: 'equity',
    openbbSymbol: 'ANTM.JK',
    yahooTicker: 'ANTM.JK',
    tvTicker: 'IDX:ANTM',
    timezone: 'Asia/Jakarta',
  },
];

export const DEFAULT_XAUUSD_SYMBOL: SymbolInfo = OPENBB_GLOBAL_INSTRUMENTS[0]!.info;
export const DEFAULT_AAPL_SYMBOL: SymbolInfo =
  OPENBB_GLOBAL_INSTRUMENTS.find((item) => item.info.ticker === 'AAPL')?.info ?? OPENBB_GLOBAL_INSTRUMENTS[0]!.info;
// Backwards-compatible alias
export const REAL_GLOBAL_INSTRUMENTS = OPENBB_GLOBAL_INSTRUMENTS;

interface TimeframeSpec {
  openbbInterval: string;
  yahooInterval: string;
  defaultRange: string;
  lookbackDays: number;
  aggregateMinutes?: number;
  isDailyOrCoarser?: boolean;
}

function mapTimeframe(tf: string): TimeframeSpec {
  const norm = tf.trim();
  switch (norm) {
    case '1':
    case '1m':
      return { openbbInterval: '1m', yahooInterval: '1m', defaultRange: '5d', lookbackDays: 5 };
    case '3':
    case '3m':
      return { openbbInterval: '1m', yahooInterval: '1m', defaultRange: '5d', lookbackDays: 5, aggregateMinutes: 3 };
    case '5':
    case '5m':
      return { openbbInterval: '5m', yahooInterval: '5m', defaultRange: '1mo', lookbackDays: 25 };
    case '15':
    case '15m':
      return { openbbInterval: '15m', yahooInterval: '15m', defaultRange: '1mo', lookbackDays: 30 };
    case '30':
    case '30m':
      return { openbbInterval: '30m', yahooInterval: '30m', defaultRange: '1mo', lookbackDays: 45 };
    case '60':
    case '1h':
    case '1H':
      return { openbbInterval: '1h', yahooInterval: '60m', defaultRange: '6mo', lookbackDays: 160 };
    case '120':
    case '2h':
    case '2H':
      return { openbbInterval: '1h', yahooInterval: '60m', defaultRange: '6mo', lookbackDays: 180, aggregateMinutes: 120 };
    case '240':
    case '4h':
    case '4H':
      return { openbbInterval: '1h', yahooInterval: '60m', defaultRange: '6mo', lookbackDays: 200, aggregateMinutes: 240 };
    case 'W':
    case '1W':
    case '1w':
      return { openbbInterval: '1W', yahooInterval: '1wk', defaultRange: '10y', lookbackDays: 3650, isDailyOrCoarser: true };
    case 'M':
    case '1M':
      return { openbbInterval: '1M', yahooInterval: '1mo', defaultRange: 'max', lookbackDays: 7300, isDailyOrCoarser: true };
    case 'D':
    case '1D':
    case '1d':
    default:
      return { openbbInterval: '1d', yahooInterval: '1d', defaultRange: '5y', lookbackDays: 1200, isDailyOrCoarser: true };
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

function toIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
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

function normalizeBarTimestamps(bars: OHLCV[], isDailyOrCoarser?: boolean): OHLCV[] {
  const sorted = bars
    .filter((b) => Number.isFinite(b.time) && Number.isFinite(b.open) && Number.isFinite(b.high) && Number.isFinite(b.low) && Number.isFinite(b.close))
    .map((b) => {
      let t = b.time;
      if (isDailyOrCoarser) {
        const d = new Date(t);
        t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
      }
      return {
        time: t,
        open: b.open,
        high: Math.max(b.open, b.high, b.close),
        low: Math.min(b.open, b.low, b.close),
        close: b.close,
        volume: b.volume != null && Number.isFinite(b.volume) ? b.volume : 0,
      };
    })
    .sort((a, b) => a.time - b.time);

  const deduped: OHLCV[] = [];
  for (const b of sorted) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.time === b.time) {
      deduped[deduped.length - 1] = b;
    } else {
      deduped.push(b);
    }
  }
  return deduped;
}

interface OpenBBHistoricalRow {
  date?: string | number;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  close?: number | null;
  volume?: number | null;
}

interface OpenBBQuoteRow {
  last_price?: number | null;
  close?: number | null;
  price?: number | null;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  volume?: number | null;
  bid?: number | null;
  ask?: number | null;
}

interface OpenBBEnvelope<T> {
  results?: T[];
  provider?: string;
}

function parseOpenBBDate(raw: string | number | undefined): number | null {
  if (raw == null) return null;
  if (typeof raw === 'number') return raw > 1e12 ? raw : raw * 1000;
  const s = String(raw).trim();
  if (!s) return null;
  // Date-only ISO string (YYYY-MM-DD) -> UTC midnight
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return Date.parse(`${s}T00:00:00Z`);
  }
  const parsed = Date.parse(s);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Determine which OpenBB REST API endpoints & providers to fan out concurrently for a given instrument.
 */
function buildOpenBBProviderQueries(
  inst: OpenBBInstrumentConfig,
  enabledProviders: OpenBBProviderKey[],
): Array<{ provider: OpenBBProviderKey; endpoint: string; symbol: string; isSpot: boolean }> {
  const active = new Set(enabledProviders);
  const queries: Array<{ provider: OpenBBProviderKey; endpoint: string; symbol: string; isSpot: boolean }> = [];

  if (inst.assetClass === 'commodity') {
    // Spot metals via OpenBB currency router (fmp, polygon, tiingo support XAUUSD/XAGUSD)
    if (inst.info.ticker === 'XAUUSD' || inst.info.ticker === 'XAGUSD') {
      for (const p of ['fmp', 'polygon', 'tiingo'] as OpenBBProviderKey[]) {
        if (active.has(p)) {
          queries.push({ provider: p, endpoint: '/api/v1/currency/price/historical', symbol: inst.openbbSymbol, isSpot: true });
        }
      }
    }
    // Futures proxy via OpenBB derivatives/futures router on yfinance (free, no API key required)
    if (active.has('yfinance')) {
      queries.push({
        provider: 'yfinance',
        endpoint: '/api/v1/derivatives/futures/historical',
        symbol: inst.yahooTicker,
        isSpot: false,
      });
    }
  } else if (inst.assetClass === 'forex') {
    for (const p of ['yfinance', 'fmp', 'polygon', 'tiingo'] as OpenBBProviderKey[]) {
      if (active.has(p)) {
        queries.push({
          provider: p,
          endpoint: '/api/v1/currency/price/historical',
          symbol: inst.openbbSymbol,
          isSpot: true,
        });
      }
    }
  } else if (inst.assetClass === 'index') {
    for (const p of ['yfinance', 'cboe', 'fmp', 'polygon'] as OpenBBProviderKey[]) {
      if (active.has(p)) {
        queries.push({
          provider: p,
          endpoint: '/api/v1/index/price/historical',
          symbol: inst.openbbSymbol,
          isSpot: true,
        });
      }
    }
  } else if (inst.assetClass === 'crypto') {
    for (const p of ['yfinance', 'fmp', 'polygon', 'tiingo'] as OpenBBProviderKey[]) {
      if (active.has(p)) {
        queries.push({
          provider: p,
          endpoint: '/api/v1/crypto/price/historical',
          symbol: inst.openbbSymbol,
          isSpot: true,
        });
      }
    }
  } else {
    for (const p of ['yfinance', 'cboe', 'fmp', 'polygon', 'tiingo', 'alpha_vantage'] as OpenBBProviderKey[]) {
      if (active.has(p)) {
        queries.push({
          provider: p,
          endpoint: '/api/v1/equity/price/historical',
          symbol: inst.openbbSymbol,
          isSpot: true,
        });
      }
    }
  }

  return queries;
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

async function fetchDirectYahooBars(yahooTicker: string, tf: string, range: BarRange): Promise<{ bars: OHLCV[]; latencyMs: number }> {
  const t0 = performance.now();
  const spec = mapTimeframe(tf);
  const hosts = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com'];
  const encodedSym = encodeURIComponent(yahooTicker);
  let queryParams = `interval=${spec.yahooInterval}&includePrePost=false`;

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
        timeoutMs: 8000,
      });
      if (data?.chart?.result?.[0]) break;
    } catch (err) {
      lastErr = err;
    }
  }

  const result = data?.chart?.result?.[0];
  if (!result || !result.timestamp || !result.indicators?.quote?.[0]) {
    if (lastErr) throw lastErr;
    return { bars: [], latencyMs: Math.round(performance.now() - t0) };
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
    rawBars.push({
      time: sec * 1000,
      open: o,
      high: h,
      low: l,
      close: c,
      volume: q.volume?.[i] ?? 0,
    });
  }

  const normalized = normalizeBarTimestamps(rawBars, spec.isDailyOrCoarser);
  return {
    bars: spec.aggregateMinutes ? aggregateBars(normalized, spec.aggregateMinutes) : normalized,
    latencyMs: Math.round(performance.now() - t0),
  };
}

async function fetchDirectTvQuote(tvTicker: string, tf: string): Promise<OpenBBSourceQuote | null> {
  const t0 = performance.now();
  try {
    const sfx = mapTimeframeToTvSuffix(tf);
    const columns = [`open${sfx}`, `high${sfx}`, `low${sfx}`, `close${sfx}`, `volume${sfx}`];
    const res = await fetchMarketJson<{ data?: Array<{ s: string; d: Array<number | null> }> }>({
      url: 'https://scanner.tradingview.com/global/scan',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbols: { tickers: [tvTicker] }, columns }),
      timeoutMs: 6000,
    });
    const d = res?.data?.[0]?.d;
    if (!d || d[3] == null || !Number.isFinite(Number(d[3]))) return null;
    const close = Number(d[3]);
    return {
      provider: 'tradingview',
      price: close,
      open: d[0] != null ? Number(d[0]) : close,
      high: d[1] != null ? Number(d[1]) : close,
      low: d[2] != null ? Number(d[2]) : close,
      volume: d[4] != null ? Number(d[4]) : undefined,
      latencyMs: Math.round(performance.now() - t0),
      via: 'direct',
      timestamp: Date.now(),
    };
  } catch {
    return null;
  }
}

async function fetchDirectBinanceQuote(symbol: string): Promise<OpenBBSourceQuote | null> {
  const t0 = performance.now();
  try {
    const res = await fetchMarketJson<{ price?: string }>({
      url: `https://data-api.binance.vision/api/v3/ticker/price?symbol=${encodeURIComponent(symbol)}`,
      timeoutMs: 4500,
    });
    const p = Number(res?.price);
    if (!Number.isFinite(p) || p <= 0) return null;
    return {
      provider: 'binance-vision',
      price: p,
      latencyMs: Math.round(performance.now() - t0),
      via: 'direct',
      timestamp: Date.now(),
    };
  } catch {
    return null;
  }
}

async function fetchDirectYahooQuote(yahooTicker: string): Promise<OpenBBSourceQuote | null> {
  const t0 = performance.now();
  try {
    const res = await fetchMarketJson<YahooChartResponse>({
      url: `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooTicker)}?interval=1m&range=1d`,
      timeoutMs: 5500,
    });
    const result = res?.chart?.result?.[0];
    const q = result?.indicators?.quote?.[0];
    if (!q?.close) return null;
    for (let i = q.close.length - 1; i >= 0; i--) {
      const c = q.close[i];
      if (c != null && Number.isFinite(c)) {
        return {
          provider: 'yahoo-direct',
          price: c,
          open: q.open?.[i] ?? c,
          high: q.high?.[i] ?? c,
          low: q.low?.[i] ?? c,
          volume: q.volume?.[i] ?? undefined,
          latencyMs: Math.round(performance.now() - t0),
          via: 'direct',
          timestamp: Date.now(),
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Fuse multiple simultaneous real-time price quotes using the configured consensus strategy.
 */
export function computeConsensusQuote(
  quotes: OpenBBSourceQuote[],
  mode: OpenBBConfig['consensusMode'],
): { price: number; open?: number; high?: number; low?: number; volume?: number; spreadPct: number } | null {
  const valid = quotes.filter((q) => Number.isFinite(q.price) && q.price > 0);
  if (valid.length === 0) return null;

  const prices = valid.map((q) => q.price).sort((a, b) => a - b);
  const minP = prices[0]!;
  const maxP = prices[prices.length - 1]!;
  const midP = prices[Math.floor(prices.length / 2)]!;
  const spreadPct = midP > 0 ? ((maxP - minP) / midP) * 100 : 0;

  let chosenPrice = midP;
  if (mode === 'median') {
    const len = prices.length;
    chosenPrice = len % 2 === 1 ? prices[Math.floor(len / 2)]! : (prices[len / 2 - 1]! + prices[len / 2]!) / 2;
  } else if (mode === 'freshest') {
    const fastest = [...valid].sort((a, b) => a.latencyMs - b.latencyMs)[0]!;
    chosenPrice = fastest.price;
  } else {
    // priority: prefer OpenBB-sourced quotes first in configured order
    const openbbFirst = valid.find((q) => q.via === 'openbb') ?? valid[0]!;
    chosenPrice = openbbFirst.price;
  }

  const richest = valid.find((q) => q.open != null && q.high != null && q.low != null) ?? valid[0]!;
  return {
    price: chosenPrice,
    open: richest.open,
    high: richest.high,
    low: richest.low,
    volume: richest.volume,
    spreadPct: Number(spreadPct.toFixed(4)),
  };
}

export class OpenBBMultiSourceProvider implements DataProvider {
  private config: OpenBBConfig = { ...DEFAULT_OPENBB_CONFIG };
  private openbbOnline = false;
  private lastProbeAt = 0;
  private telemetryListeners = new Set<(telemetry: OpenBBFeedTelemetry) => void>();
  private lastTelemetry: OpenBBFeedTelemetry = {
    ticker: 'XAUUSD',
    mode: 'direct-fallback',
    consensusPrice: null,
    activeSources: [],
    attemptedCount: 0,
    spreadPct: 0,
    updatedAt: 0,
    openbbOnline: false,
  };

  getConfig(): OpenBBConfig {
    return { ...this.config, providers: [...this.config.providers] };
  }

  updateConfig(patch: Partial<OpenBBConfig>): OpenBBConfig {
    this.config = {
      ...this.config,
      ...patch,
      baseUrl: (patch.baseUrl ?? this.config.baseUrl).trim().replace(/\/+$/, '') || 'http://127.0.0.1:6900',
      providers: patch.providers && patch.providers.length > 0 ? [...patch.providers] : this.config.providers,
    };
    this.lastProbeAt = 0; // Force fresh health probe on next request
    return this.getConfig();
  }

  getTelemetry(): OpenBBFeedTelemetry {
    return this.lastTelemetry;
  }

  onTelemetryChange(cb: (t: OpenBBFeedTelemetry) => void): () => void {
    this.telemetryListeners.add(cb);
    cb(this.lastTelemetry);
    return () => this.telemetryListeners.delete(cb);
  }

  private emitTelemetry(t: OpenBBFeedTelemetry): void {
    this.lastTelemetry = t;
    for (const cb of this.telemetryListeners) {
      try {
        cb(t);
      } catch {
        // Ignore subscriber error
      }
    }
  }

  async probeOpenBBHealth(force = false): Promise<boolean> {
    const now = Date.now();
    if (!force && now - this.lastProbeAt < 15_000) {
      return this.openbbOnline;
    }
    this.lastProbeAt = now;

    if (window.tradingVelaDesktop?.getOpenBBStatus) {
      try {
        const st = await window.tradingVelaDesktop.getOpenBBStatus(this.config.baseUrl);
        this.openbbOnline = st.running;
        return this.openbbOnline;
      } catch {
        // Fall through to direct fetch probe
      }
    }

    try {
      await fetchMarketJson({ url: `${this.config.baseUrl}/openapi.json`, timeoutMs: 1800 });
      this.openbbOnline = true;
    } catch {
      this.openbbOnline = false;
    }
    return this.openbbOnline;
  }

  info(): ProviderInfo {
    return {
      name: 'openbb',
      displayName: 'OpenBB Multi-Source Real-Time',
      supportedTimeframes: ['1', '3', '5', '15', '30', '60', '120', '240', 'D', 'W', 'M'],
      capabilities: {
        enumerate: true,
        stream: true,
        symbolInfo: true,
      },
    };
  }

  async listSymbols(): Promise<SymbolDescriptor[]> {
    return OPENBB_GLOBAL_INSTRUMENTS.map((item) => ({
      ticker: item.info.ticker,
      description: item.info.name,
      type: item.info.market,
      prefix: 'OPENBB',
    }));
  }

  private resolveInstrument(ticker: string): OpenBBInstrumentConfig {
    const clean = ticker.trim().toUpperCase().replace(/^(OPENBB|GLOBAL):/, '');
    const found = OPENBB_GLOBAL_INSTRUMENTS.find((s) => s.info.ticker === clean);
    if (found) return found;

    return {
      info: {
        ticker: clean,
        velaSymbol: `openbb:${clean}`,
        shortName: clean,
        name: clean,
        exchange: 'OPENBB',
        market: 'stocks',
        pricePrecision: 2,
      },
      assetClass: 'equity',
      openbbSymbol: clean,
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

  /**
   * Fetch OHLCV bars from a single OpenBB Platform REST API provider endpoint.
   */
  private async fetchOpenBBProviderBars(
    q: { provider: OpenBBProviderKey; endpoint: string; symbol: string; isSpot: boolean },
    tf: string,
    range: BarRange,
  ): Promise<{ provider: OpenBBProviderKey; isSpot: boolean; bars: OHLCV[]; latencyMs: number }> {
    const t0 = performance.now();
    const spec = mapTimeframe(tf);
    const now = Date.now();
    const startMs = range.from != null ? Math.max(0, range.from - 86_400_000 * 3) : now - spec.lookbackDays * 86_400_000;
    const endMs = range.to != null ? range.to + 86_400_000 : now + 86_400_000;

    const params = new URLSearchParams({
      provider: q.provider,
      symbol: q.symbol,
      start_date: toIsoDate(startMs),
      end_date: toIsoDate(endMs),
      interval: spec.openbbInterval,
    });

    const data = await fetchMarketJson<OpenBBEnvelope<OpenBBHistoricalRow>>({
      url: `${this.config.baseUrl}${q.endpoint}?${params.toString()}`,
      timeoutMs: 6500,
    });

    const rows = Array.isArray(data?.results) ? data.results : [];
    const parsed: OHLCV[] = [];
    for (const r of rows) {
      const t = parseOpenBBDate(r.date);
      if (t == null || r.open == null || r.high == null || r.low == null || r.close == null) continue;
      parsed.push({
        time: t,
        open: Number(r.open),
        high: Number(r.high),
        low: Number(r.low),
        close: Number(r.close),
        volume: r.volume != null ? Number(r.volume) : 0,
      });
    }

    const normalized = normalizeBarTimestamps(parsed, spec.isDailyOrCoarser);
    return {
      provider: q.provider,
      isSpot: q.isSpot,
      bars: spec.aggregateMinutes ? aggregateBars(normalized, spec.aggregateMinutes) : normalized,
      latencyMs: Math.round(performance.now() - t0),
    };
  }

  /**
   * Fetch live real-time quote from a single OpenBB provider endpoint (quote or latest 1m bar).
   */
  private async fetchOpenBBProviderQuote(
    inst: OpenBBInstrumentConfig,
    q: { provider: OpenBBProviderKey; endpoint: string; symbol: string; isSpot: boolean },
  ): Promise<OpenBBSourceQuote | null> {
    const t0 = performance.now();
    try {
      // Equities support dedicated /api/v1/equity/price/quote across yfinance, cboe, fmp, tradier, intrinio
      if (inst.assetClass === 'equity' && (q.provider === 'yfinance' || q.provider === 'cboe' || q.provider === 'fmp')) {
        const params = new URLSearchParams({ provider: q.provider, symbol: q.symbol });
        const res = await fetchMarketJson<OpenBBEnvelope<OpenBBQuoteRow>>({
          url: `${this.config.baseUrl}/api/v1/equity/price/quote?${params.toString()}`,
          timeoutMs: 4500,
        });
        const row = res?.results?.[0];
        const price = row?.last_price ?? row?.close ?? row?.price;
        if (price != null && Number.isFinite(Number(price)) && Number(price) > 0) {
          return {
            provider: `openbb:${q.provider}`,
            price: Number(price),
            open: row?.open != null ? Number(row.open) : undefined,
            high: row?.high != null ? Number(row.high) : undefined,
            low: row?.low != null ? Number(row.low) : undefined,
            volume: row?.volume != null ? Number(row.volume) : undefined,
            latencyMs: Math.round(performance.now() - t0),
            via: 'openbb',
            timestamp: Date.now(),
          };
        }
      }

      // Universal fallback: latest intraday 1m candle from OpenBB historical endpoint
      const today = toIsoDate(Date.now());
      const yesterday = toIsoDate(Date.now() - 86_400_000 * 3);
      const params = new URLSearchParams({
        provider: q.provider,
        symbol: q.symbol,
        start_date: yesterday,
        end_date: today,
        interval: '1m',
      });
      const res = await fetchMarketJson<OpenBBEnvelope<OpenBBHistoricalRow>>({
        url: `${this.config.baseUrl}${q.endpoint}?${params.toString()}`,
        timeoutMs: 4500,
      });
      const rows = Array.isArray(res?.results) ? res.results : [];
      const latest = rows[rows.length - 1];
      if (latest?.close != null && Number.isFinite(Number(latest.close)) && Number(latest.close) > 0) {
        return {
          provider: `openbb:${q.provider}`,
          price: Number(latest.close),
          open: latest.open != null ? Number(latest.open) : undefined,
          high: latest.high != null ? Number(latest.high) : undefined,
          low: latest.low != null ? Number(latest.low) : undefined,
          volume: latest.volume != null ? Number(latest.volume) : undefined,
          latencyMs: Math.round(performance.now() - t0),
          via: 'openbb',
          timestamp: Date.now(),
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Fetch multi-source real-time quotes simultaneously from ALL enabled OpenBB providers
   * (plus direct multi-source fallback when OpenBB server is offline or partial).
   */
  private async fetchSimultaneousQuotes(inst: OpenBBInstrumentConfig, timeframe: string): Promise<{
    quotes: OpenBBSourceQuote[];
    attempted: number;
    openbbCount: number;
  }> {
    const online = await this.probeOpenBBHealth();
    const openbbQueries = online ? buildOpenBBProviderQueries(inst, this.config.providers) : [];

    const tasks: Array<Promise<OpenBBSourceQuote | null>> = [];

    // 1. Fan-out simultaneously to ALL enabled OpenBB Platform providers
    for (const q of openbbQueries) {
      tasks.push(this.fetchOpenBBProviderQuote(inst, q));
    }

    // 2. If OpenBB is offline OR fallback is enabled for spot calibration, fan-out direct feeds concurrently
    const shouldIncludeDirect = this.config.enableDirectFallback && (!online || inst.calibrateToSpot);
    if (shouldIncludeDirect) {
      tasks.push(fetchDirectTvQuote(inst.tvTicker, timeframe));
      if (!online) {
        tasks.push(fetchDirectYahooQuote(inst.yahooTicker));
      }
      if (inst.binanceProxy) {
        tasks.push(fetchDirectBinanceQuote(inst.binanceProxy));
      }
    }

    const settled = await Promise.allSettled(tasks);
    const quotes: OpenBBSourceQuote[] = [];
    for (const r of settled) {
      if (r.status === 'fulfilled' && r.value && Number.isFinite(r.value.price) && r.value.price > 0) {
        quotes.push(r.value);
      }
    }

    const openbbCount = quotes.filter((q) => q.via === 'openbb').length;
    return { quotes, attempted: tasks.length, openbbCount };
  }

  async getBars(ticker: string, timeframe: string, range: BarRange): Promise<OHLCV[]> {
    const inst = this.resolveInstrument(ticker);
    const prec = inst.info.pricePrecision ?? 2;
    const round = (v: number) => Number(v.toFixed(prec));

    const online = await this.probeOpenBBHealth();
    const openbbQueries = online ? buildOpenBBProviderQueries(inst, this.config.providers) : [];

    // ── Step 1: Fire ALL OpenBB providers simultaneously via Promise.allSettled ──
    const openbbTasks = openbbQueries.map((q) => this.fetchOpenBBProviderBars(q, timeframe, range));
    const directQuoteTask = this.config.enableDirectFallback ? fetchDirectTvQuote(inst.tvTicker, timeframe) : Promise.resolve(null);

    const [openbbSettled, directTvQuote] = await Promise.all([
      Promise.allSettled(openbbTasks),
      directQuoteTask,
    ]);

    const openbbSuccesses: Array<{ provider: OpenBBProviderKey; isSpot: boolean; bars: OHLCV[]; latencyMs: number }> = [];
    const activeSources: OpenBBSourceQuote[] = [];

    for (const res of openbbSettled) {
      if (res.status === 'fulfilled' && res.value.bars.length > 0) {
        openbbSuccesses.push(res.value);
        const last = res.value.bars[res.value.bars.length - 1]!;
        activeSources.push({
          provider: `openbb:${res.value.provider}`,
          price: last.close,
          open: last.open,
          high: last.high,
          low: last.low,
          volume: last.volume,
          latencyMs: res.value.latencyMs,
          via: 'openbb',
          timestamp: Date.now(),
        });
      }
    }

    if (directTvQuote) {
      activeSources.push(directTvQuote);
    }

    // Choose best historical series from OpenBB (prefer spot series with highest bar count)
    let bars: OHLCV[] = [];
    let backboneIsSpot = false;
    if (openbbSuccesses.length > 0) {
      openbbSuccesses.sort((a, b) => {
        if (a.isSpot !== b.isSpot) return a.isSpot ? -1 : 1;
        return b.bars.length - a.bars.length;
      });
      bars = openbbSuccesses[0]!.bars;
      backboneIsSpot = openbbSuccesses[0]!.isSpot;
    }

    // ── Step 2: Direct Multi-Source Fallback if OpenBB server is offline or returned 0 bars ──
    if (bars.length === 0 && this.config.enableDirectFallback) {
      try {
        const yRes = await fetchDirectYahooBars(inst.yahooTicker, timeframe, range);
        if (yRes.bars.length > 0) {
          bars = yRes.bars;
          const last = bars[bars.length - 1]!;
          activeSources.push({
            provider: 'yahoo-direct',
            price: last.close,
            open: last.open,
            high: last.high,
            low: last.low,
            volume: last.volume,
            latencyMs: yRes.latencyMs,
            via: 'direct',
            timestamp: Date.now(),
          });
        }
      } catch {
        // Continue to Binance gold proxy fallback if available
      }

      if (bars.length === 0 && inst.binanceProxy) {
        try {
          const tfMap: Record<string, string> = {
            '1': '1m', '5': '5m', '15': '15m', '30': '30m',
            '60': '1h', '240': '4h', D: '1d', '1D': '1d', W: '1w', M: '1M',
          };
          const iv = tfMap[timeframe] ?? '1d';
          const t0 = performance.now();
          const raw = await fetchMarketJson<Array<Array<string | number>>>({
            url: `https://data-api.binance.vision/api/v3/klines?symbol=${inst.binanceProxy}&interval=${iv}&limit=${range.limit ?? 500}`,
          });
          bars = raw.map((k) => ({
            time: Number(k[0]),
            open: Number(k[1]),
            high: Number(k[2]),
            low: Number(k[3]),
            close: Number(k[4]),
            volume: Number(k[5]),
          }));
          if (bars.length > 0) {
            const last = bars[bars.length - 1]!;
            activeSources.push({
              provider: 'binance-vision',
              price: last.close,
              latencyMs: Math.round(performance.now() - t0),
              via: 'direct',
              timestamp: Date.now(),
            });
          }
        } catch {
          // Ignore fallback failure
        }
      }
    }

    if (bars.length === 0) return [];

    // ── Step 3: Fuse Multi-Source Consensus & Calibrate Spot Commodities ──
    const spotCandidates = inst.calibrateToSpot
      ? activeSources.filter((s) => s.provider !== 'openbb:yfinance' && s.provider !== 'yahoo-direct')
      : activeSources;
    const consensus = computeConsensusQuote(
      spotCandidates.length > 0 ? spotCandidates : activeSources,
      this.config.consensusMode,
    );

    if (consensus && consensus.price > 0) {
      const lastBar = bars[bars.length - 1]!;
      if (inst.calibrateToSpot && !backboneIsSpot && lastBar.close > 0) {
        const ratio = consensus.price / lastBar.close;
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

      const newest = bars[bars.length - 1]!;
      const isDaily = timeframe === 'D' || timeframe === '1D' || timeframe === '1d';
      const c = round(consensus.price);
      if (isDaily && inst.calibrateToSpot && consensus.open != null && consensus.high != null && consensus.low != null) {
        bars[bars.length - 1] = {
          ...newest,
          open: round(consensus.open),
          high: round(Math.max(consensus.open, consensus.high, c)),
          low: round(Math.min(consensus.open, consensus.low, c)),
          close: c,
          volume: consensus.volume ?? newest.volume,
        };
      } else {
        bars[bars.length - 1] = {
          ...newest,
          close: c,
          high: round(Math.max(newest.high, c)),
          low: round(Math.min(newest.low, c)),
        };
      }
    }

    const openbbCount = activeSources.filter((s) => s.via === 'openbb').length;
    this.emitTelemetry({
      ticker: inst.info.ticker,
      mode: openbbCount >= 2 ? 'openbb-multi' : openbbCount === 1 ? 'openbb-hybrid' : 'direct-fallback',
      consensusPrice: consensus?.price ?? bars[bars.length - 1]?.close ?? null,
      activeSources,
      attemptedCount: Math.max(openbbQueries.length, activeSources.length),
      spreadPct: consensus?.spreadPct ?? 0,
      updatedAt: Date.now(),
      openbbOnline: online,
    });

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

    const seed = async () => {
      try {
        const recent = await this.getBars(ticker, timeframe, { limit: 3 });
        if (recent.length > 0 && !disposed) {
          lastKnownBar = { ...recent[recent.length - 1]! };
          onBar(lastKnownBar);
        }
      } catch {
        // Ignore seed error
      }
    };

    void seed();

    const pollMultiSource = async () => {
      if (disposed || !lastKnownBar) return;
      const { quotes, attempted, openbbCount } = await this.fetchSimultaneousQuotes(inst, timeframe);
      if (disposed || !lastKnownBar || quotes.length === 0) return;

      const spotQuotes = inst.calibrateToSpot
        ? quotes.filter((q) => q.provider !== 'openbb:yfinance' && q.provider !== 'yahoo-direct')
        : quotes;
      const consensus = computeConsensusQuote(
        spotQuotes.length > 0 ? spotQuotes : quotes,
        this.config.consensusMode,
      );
      if (!consensus) return;

      const isDaily = timeframe === 'D' || timeframe === '1D' || timeframe === '1d';
      const now = Date.now();
      const todayUtc = Date.UTC(
        new Date(now).getUTCFullYear(),
        new Date(now).getUTCMonth(),
        new Date(now).getUTCDate(),
      );
      const c = round(consensus.price);

      if (isDaily && todayUtc > lastKnownBar.time && new Date(now).getUTCDay() !== 0 && new Date(now).getUTCDay() !== 6) {
        lastKnownBar = {
          time: todayUtc,
          open: round(consensus.open ?? c),
          high: round(Math.max(consensus.open ?? c, consensus.high ?? c, c)),
          low: round(Math.min(consensus.open ?? c, consensus.low ?? c, c)),
          close: c,
          volume: consensus.volume ?? 0,
        };
      } else {
        lastKnownBar = {
          ...lastKnownBar,
          close: c,
          high: round(Math.max(lastKnownBar.high, c)),
          low: round(Math.min(lastKnownBar.low, c)),
          volume: consensus.volume ?? lastKnownBar.volume,
        };
      }

      this.emitTelemetry({
        ticker: inst.info.ticker,
        mode: openbbCount >= 2 ? 'openbb-multi' : openbbCount === 1 ? 'openbb-hybrid' : 'direct-fallback',
        consensusPrice: c,
        activeSources: quotes,
        attemptedCount: attempted,
        spreadPct: consensus.spreadPct,
        updatedAt: Date.now(),
        openbbOnline: this.openbbOnline,
      });

      onBar(lastKnownBar);
    };

    const intervalMs = Math.max(1200, this.config.pollIntervalMs || 2500);
    const timer = setInterval(() => void pollMultiSource(), intervalMs);

    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }
}
