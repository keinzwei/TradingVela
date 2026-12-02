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

/**
 * Resilient Binance Market Data Provider routed over Cloudflare 1.1.1.1 DoH
 * (`data-api.binance.vision` + `api.binance.com`) with WebSocket + live REST polling fallback.
 */
const REST_ENDPOINTS = [
  'https://data-api.binance.vision/api/v3',
  'https://api.binance.com/api/v3',
];

const WS_ENDPOINTS = [
  'wss://data-stream.binance.vision/ws',
  'wss://stream.binance.com:9443/ws',
];

const TF_TO_INTERVAL: Record<string, string> = {
  '1': '1m',
  '1m': '1m',
  '3': '3m',
  '3m': '3m',
  '5': '5m',
  '5m': '5m',
  '15': '15m',
  '15m': '15m',
  '30': '30m',
  '30m': '30m',
  '60': '1h',
  '1h': '1h',
  '120': '2h',
  '2h': '2h',
  '240': '4h',
  '4h': '4h',
  '360': '6h',
  '6h': '6h',
  '720': '12h',
  '12h': '12h',
  D: '1d',
  '1D': '1d',
  '1d': '1d',
  W: '1w',
  '1W': '1w',
  '1w': '1w',
  M: '1M',
  '1M': '1M',
};

export const BINANCE_CURATED_SYMBOLS: SymbolInfo[] = [
  { ticker: 'BTCUSDT', velaSymbol: 'binance:BTCUSDT', shortName: 'BTCUSDT', name: 'Bitcoin / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 2, volumePrecision: 3, priceCurrency: 'USDT' },
  { ticker: 'ETHUSDT', velaSymbol: 'binance:ETHUSDT', shortName: 'ETHUSDT', name: 'Ethereum / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 2, volumePrecision: 3, priceCurrency: 'USDT' },
  { ticker: 'PAXGUSDT', velaSymbol: 'binance:PAXGUSDT', shortName: 'PAXGUSDT', name: 'PAX Gold / TetherUS (24/7 Gold)', exchange: 'BINANCE', market: 'crypto', pricePrecision: 2, volumePrecision: 3, priceCurrency: 'USDT' },
  { ticker: 'SOLUSDT', velaSymbol: 'binance:SOLUSDT', shortName: 'SOLUSDT', name: 'Solana / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 2, volumePrecision: 2, priceCurrency: 'USDT' },
  { ticker: 'BNBUSDT', velaSymbol: 'binance:BNBUSDT', shortName: 'BNBUSDT', name: 'BNB / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 2, volumePrecision: 2, priceCurrency: 'USDT' },
  { ticker: 'XRPUSDT', velaSymbol: 'binance:XRPUSDT', shortName: 'XRPUSDT', name: 'XRP / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 4, volumePrecision: 0, priceCurrency: 'USDT' },
  { ticker: 'DOGEUSDT', velaSymbol: 'binance:DOGEUSDT', shortName: 'DOGEUSDT', name: 'Dogecoin / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 5, volumePrecision: 0, priceCurrency: 'USDT' },
  { ticker: 'SUIUSDT', velaSymbol: 'binance:SUIUSDT', shortName: 'SUIUSDT', name: 'Sui / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 4, volumePrecision: 1, priceCurrency: 'USDT' },
  { ticker: 'ADAUSDT', velaSymbol: 'binance:ADAUSDT', shortName: 'ADAUSDT', name: 'Cardano / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 4, volumePrecision: 0, priceCurrency: 'USDT' },
  { ticker: 'AVAXUSDT', velaSymbol: 'binance:AVAXUSDT', shortName: 'AVAXUSDT', name: 'Avalanche / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 2, volumePrecision: 2, priceCurrency: 'USDT' },
  { ticker: 'LINKUSDT', velaSymbol: 'binance:LINKUSDT', shortName: 'LINKUSDT', name: 'Chainlink / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 3, volumePrecision: 2, priceCurrency: 'USDT' },
  { ticker: 'DOTUSDT', velaSymbol: 'binance:DOTUSDT', shortName: 'DOTUSDT', name: 'Polkadot / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 3, volumePrecision: 2, priceCurrency: 'USDT' },
  { ticker: 'NEARUSDT', velaSymbol: 'binance:NEARUSDT', shortName: 'NEARUSDT', name: 'NEAR Protocol / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 3, volumePrecision: 1, priceCurrency: 'USDT' },
  { ticker: 'TONUSDT', velaSymbol: 'binance:TONUSDT', shortName: 'TONUSDT', name: 'Toncoin / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 3, volumePrecision: 1, priceCurrency: 'USDT' },
  { ticker: 'PEPEUSDT', velaSymbol: 'binance:PEPEUSDT', shortName: 'PEPEUSDT', name: 'Pepe / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 8, volumePrecision: 0, priceCurrency: 'USDT' },
  { ticker: 'ARBUSDT', velaSymbol: 'binance:ARBUSDT', shortName: 'ARBUSDT', name: 'Arbitrum / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 4, volumePrecision: 1, priceCurrency: 'USDT' },
  { ticker: 'RENDERUSDT', velaSymbol: 'binance:RENDERUSDT', shortName: 'RENDERUSDT', name: 'Render / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 3, volumePrecision: 1, priceCurrency: 'USDT' },
  { ticker: 'LTCUSDT', velaSymbol: 'binance:LTCUSDT', shortName: 'LTCUSDT', name: 'Litecoin / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 2, volumePrecision: 3, priceCurrency: 'USDT' },
  { ticker: 'TRXUSDT', velaSymbol: 'binance:TRXUSDT', shortName: 'TRXUSDT', name: 'TRON / TetherUS', exchange: 'BINANCE', market: 'crypto', pricePrecision: 4, volumePrecision: 0, priceCurrency: 'USDT' },
];

async function fetchJsonWithFallback<T>(pathAndQuery: string): Promise<T> {
  let lastError: unknown;
  for (const base of REST_ENDPOINTS) {
    try {
      return await fetchMarketJson<T>({
        url: `${base}${pathAndQuery}`,
        timeoutMs: 8000,
      });
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('Binance API unreachable');
}

export class BinanceVisionProvider implements DataProvider {
  private cachedSymbols: SymbolDescriptor[] | null = null;

  info(): ProviderInfo {
    return {
      name: 'binance',
      displayName: 'Binance',
      supportedTimeframes: ['1', '3', '5', '15', '30', '60', '120', '240', 'D', 'W', 'M'],
      capabilities: {
        enumerate: true,
        stream: true,
        symbolInfo: true,
      },
    };
  }

  async listSymbols(): Promise<SymbolDescriptor[]> {
    if (this.cachedSymbols) return this.cachedSymbols;
    const baseList: SymbolDescriptor[] = BINANCE_CURATED_SYMBOLS.map((s) => ({
      ticker: s.ticker,
      description: s.name,
      type: 'crypto',
      prefix: 'BINANCE',
    }));

    try {
      const info = await fetchJsonWithFallback<{
        symbols?: Array<{ symbol: string; status: string; baseAsset: string; quoteAsset: string }>;
      }>('/exchangeInfo?permissions=SPOT');
      if (info.symbols && info.symbols.length > 0) {
        const seen = new Set(baseList.map((s) => s.ticker));
        for (const item of info.symbols) {
          if (item.status === 'TRADING' && item.quoteAsset === 'USDT' && !seen.has(item.symbol)) {
            seen.add(item.symbol);
            baseList.push({
              ticker: item.symbol,
              description: `${item.baseAsset} / ${item.quoteAsset}`,
              type: 'crypto',
              prefix: 'BINANCE',
            });
          }
        }
      }
    } catch {
      // Keep curated symbols if exchangeInfo fails
    }

    this.cachedSymbols = baseList;
    return baseList;
  }

  async getSymbolInfo(ticker: string): Promise<VelaSymbolInfo | undefined> {
    const clean = ticker.trim().toUpperCase();
    const curated = BINANCE_CURATED_SYMBOLS.find((s) => s.ticker === clean);
    const mintick = curated ? Number((10 ** -(curated.pricePrecision ?? 2)).toFixed(8)) : 0.01;
    return {
      ticker: clean,
      description: curated?.name ?? `${clean} Spot`,
      type: 'crypto',
      currency: 'USDT',
      timezone: 'Etc/UTC',
      session: '24x7',
      mintick,
      timeframes: { finest: '1', default: '1D' },
    };
  }

  async getBars(ticker: string, timeframe: string, range: BarRange): Promise<OHLCV[]> {
    const clean = ticker.trim().toUpperCase().replace(/\.P$/, '');
    const interval = TF_TO_INTERVAL[timeframe] ?? TF_TO_INTERVAL[timeframe.toLowerCase()] ?? '1d';
    const limit = Math.min(1000, Math.max(10, range.limit ?? 500));

    const params = new URLSearchParams({
      symbol: clean,
      interval,
      limit: String(limit),
    });
    if (range.from != null) params.set('startTime', String(Math.floor(range.from)));
    if (range.to != null) params.set('endTime', String(Math.floor(range.to)));

    const raw = await fetchJsonWithFallback<Array<Array<string | number>>>(`/klines?${params.toString()}`);
    const bars: OHLCV[] = raw.map((k) => ({
      time: Number(k[0]),
      open: Number(k[1]),
      high: Number(k[2]),
      low: Number(k[3]),
      close: Number(k[4]),
      volume: Number(k[5]),
    }));

    bars.sort((a, b) => a.time - b.time);
    return bars.filter((b, i) => i === 0 || b.time !== bars[i - 1]!.time);
  }

  subscribe(ticker: string, timeframe: string, onBar: (bar: OHLCV) => void): () => void {
    const clean = ticker.trim().toUpperCase().replace(/\.P$/, '');
    const interval = TF_TO_INTERVAL[timeframe] ?? TF_TO_INTERVAL[timeframe.toLowerCase()] ?? '1d';
    let disposed = false;
    let ws: WebSocket | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let wsEndpointIdx = 0;

    const startPollingFallback = () => {
      if (disposed || pollTimer) return;
      const poll = async () => {
        if (disposed) return;
        try {
          const latest = await this.getBars(clean, timeframe, { limit: 2 });
          for (const bar of latest) {
            if (!disposed) onBar(bar);
          }
        } catch {
          // Ignore transient poll errors
        }
      };
      void poll();
      pollTimer = setInterval(() => void poll(), 2500);
    };

    const connectWs = () => {
      if (disposed) return;
      const base = WS_ENDPOINTS[wsEndpointIdx];
      if (!base) {
        startPollingFallback();
        return;
      }

      try {
        ws = new WebSocket(`${base}/${clean.toLowerCase()}@kline_${interval}`);
        let gotMessage = false;
        const stallGuard = setTimeout(() => {
          if (!gotMessage && !disposed) {
            ws?.close();
            startPollingFallback();
          }
        }, 5000);

        ws.onmessage = (ev) => {
          gotMessage = true;
          clearTimeout(stallGuard);
          try {
            const msg = JSON.parse(String(ev.data));
            const k = msg?.k;
            if (k && k.t != null) {
              onBar({
                time: Number(k.t),
                open: Number(k.o),
                high: Number(k.h),
                low: Number(k.l),
                close: Number(k.c),
                volume: Number(k.v),
              });
            }
          } catch {
            // Ignore malformed WS frame
          }
        };

        ws.onerror = () => {
          clearTimeout(stallGuard);
          if (!disposed) {
            wsEndpointIdx++;
            connectWs();
          }
        };

        ws.onclose = () => {
          clearTimeout(stallGuard);
          if (!disposed && !gotMessage) {
            startPollingFallback();
          }
        };
      } catch {
        startPollingFallback();
      }
    };

    connectWs();

    return () => {
      disposed = true;
      if (pollTimer) clearInterval(pollTimer);
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close();
      }
    };
  }
}
