import { Component, For, Show, createEffect, createMemo, createSignal, onCleanup } from 'solid-js';
import { Input, Modal } from '../component';
import { ALL_CURATED_SYMBOLS } from '../engine/VelaChartController';
import { searchLiveSymbols } from '../engine/providers/OpenBBMultiSourceProvider';
import type { SymbolInfo } from '../types';

export interface SymbolSearchModalProps {
  mode?: 'switch' | 'compare';
  onSymbolSelected: (symbol: SymbolInfo) => void;
  onClose: () => void;
}

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'crypto', label: 'Crypto Spot' },
  { key: 'perp', label: 'Perpetuals' },
  { key: 'commodity', label: 'Metals / Gold' },
  { key: 'forex', label: 'Forex' },
  { key: 'stocks', label: 'Stocks (US & IDX)' },
  { key: 'index', label: 'Indices' },
];

const FX_CODES = new Set(['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF', 'SGD', 'IDR', 'XAU', 'XAG']);

function buildCustomFallbackCandidates(rawQuery: string): SymbolInfo[] {
  const upper = rawQuery.trim().toUpperCase();
  if (upper.length < 2) return [];

  const candidates: SymbolInfo[] = [];

  // Explicit provider prefix (e.g. binance:PEPEUSDT, hyperliquid:HYPE, openbb:NVDA)
  if (upper.includes(':')) {
    const [prefix, rest] = upper.split(':');
    const sym = rest || upper;
    const isNativeProvider = prefix === 'BINANCE' || prefix === 'HYPERLIQUID' || prefix === 'OPENBB';
    candidates.push({
      ticker: sym,
      velaSymbol: isNativeProvider ? `${prefix!.toLowerCase()}:${sym}` : `openbb:${upper}`,
      shortName: sym,
      name: `${upper} Live Stream`,
      exchange: isNativeProvider ? prefix! : `${prefix!} · WS`,
      market: prefix === 'BINANCE' ? 'crypto' : prefix === 'HYPERLIQUID' ? 'perp' : 'stocks',
      pricePrecision: prefix === 'BINANCE' ? 4 : 2,
    });
    return candidates;
  }

  // Crypto pair heuristic (ends with USDT / USDC / BTC / ETH)
  if (/(USDT|USDC|BUSD|FDUSD)$/.test(upper)) {
    candidates.push({
      ticker: upper,
      velaSymbol: `binance:${upper}`,
      shortName: upper,
      name: `${upper} Crypto Spot`,
      exchange: 'BINANCE',
      market: 'crypto',
      pricePrecision: 4,
    });
    return candidates;
  }

  // 6-letter Forex pair heuristic (e.g. USDCHF, EURCAD)
  if (upper.length === 6 && FX_CODES.has(upper.slice(0, 3)) && FX_CODES.has(upper.slice(3, 6))) {
    candidates.push({
      ticker: upper,
      velaSymbol: `openbb:${upper}`,
      shortName: upper,
      name: `${upper.slice(0, 3)} / ${upper.slice(3)} Live Forex`,
      exchange: 'OANDA · WS',
      market: 'forex',
      pricePrecision: upper.endsWith('JPY') ? 3 : 5,
    });
    return candidates;
  }

  // IDX stock heuristic (ends with .JK)
  if (upper.endsWith('.JK')) {
    const code = upper.replace(/\.JK$/, '');
    candidates.push({
      ticker: upper,
      velaSymbol: `openbb:${upper}`,
      shortName: code,
      name: `${code} · Indonesia Stock Exchange`,
      exchange: 'IDX · WS',
      market: 'stocks',
      pricePrecision: 0,
      priceCurrency: 'IDR',
    });
    return candidates;
  }

  // Universal Live WS ticker (US Stock / Global Ticker)
  candidates.push({
    ticker: upper,
    velaSymbol: `openbb:${upper}`,
    shortName: upper,
    name: `${upper} · Direct Live WS Ticker`,
    exchange: 'LIVE · WS',
    market: 'stocks',
    pricePrecision: 2,
  });

  // Also offer IDX option for 4-letter alphabetic tickers (common Indonesian stock codes like BBNI, UNVR)
  if (/^[A-Z]{4}$/.test(upper)) {
    candidates.push({
      ticker: `${upper}.JK`,
      velaSymbol: `openbb:${upper}.JK`,
      shortName: upper,
      name: `${upper} · Indonesia Stock Exchange (IDX)`,
      exchange: 'IDX · WS',
      market: 'stocks',
      pricePrecision: 0,
      priceCurrency: 'IDR',
    });
  }

  return candidates;
}

const SymbolSearchModal: Component<SymbolSearchModalProps> = (props) => {
  const [query, setQuery] = createSignal('');
  const [category, setCategory] = createSignal('all');
  const [liveResults, setLiveResults] = createSignal<SymbolInfo[]>([]);
  const [searchingLive, setSearchingLive] = createSignal(false);

  let reqSeq = 0;

  createEffect(() => {
    const q = query().trim();
    if (q.length < 2) {
      setLiveResults([]);
      setSearchingLive(false);
      return;
    }

    const mySeq = ++reqSeq;
    setSearchingLive(true);
    const timer = setTimeout(() => {
      void searchLiveSymbols(q).then((items) => {
        if (mySeq !== reqSeq) return;
        setLiveResults(items);
        setSearchingLive(false);
      });
    }, 260);

    onCleanup(() => clearTimeout(timer));
  });

  const filtered = createMemo(() => {
    const q = query().trim().toLowerCase();
    const cat = category();

    const localMatches = ALL_CURATED_SYMBOLS.filter((s) => {
      if (cat !== 'all' && s.market !== cat) return false;
      if (!q) return true;
      return (
        s.ticker.toLowerCase().includes(q) ||
        (s.shortName ?? '').toLowerCase().includes(q) ||
        (s.name ?? '').toLowerCase().includes(q) ||
        (s.exchange ?? '').toLowerCase().includes(q)
      );
    });

    const seen = new Set(localMatches.map((s) => `${(s.shortName ?? s.ticker).toUpperCase()}|${s.market ?? ''}`));

    const merged: SymbolInfo[] = [...localMatches];
    if (q.length >= 2) {
      for (const item of liveResults()) {
        if (cat !== 'all' && item.market !== cat) continue;
        const key = `${(item.shortName ?? item.ticker).toUpperCase()}|${item.market ?? ''}`;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }
    }

    // If user typed a ticker not yet in curated or live results, provide direct Live WS / IDX / Binance options
    if (q.length >= 2 && merged.length === 0) {
      return buildCustomFallbackCandidates(q);
    }

    return merged;
  });

  return (
    <Modal
      title={props.mode === 'compare' ? 'Compare Symbol' : 'Symbol Search'}
      width={600}
      onClose={props.onClose}
    >
      <Input
        autofocus
        value={query()}
        placeholder="Search any ticker or company (e.g. XAUUSD, GOOGL, META, USDCHF, BBNI, BTCUSDT)..."
        onChange={(v) => setQuery(String(v))}
        suffix={
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path d="M8.5 3a5.5 5.5 0 1 0 3.53 9.72l3.62 3.63 1.06-1.06-3.63-3.62A5.5 5.5 0 0 0 8.5 3Zm0 1.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z" />
          </svg>
        }
      />

      <div class="tv-modal-filter-tabs">
        <For each={CATEGORIES}>
          {(cat) => (
            <button
              class={`filter-pill ${category() === cat.key ? 'active' : ''}`}
              onClick={() => setCategory(cat.key)}
            >
              {cat.label}
            </button>
          )}
        </For>
        <Show when={searchingLive()}>
          <span style={{ 'margin-left': 'auto', 'font-size': '11px', color: 'var(--tv-text-muted)', 'align-self': 'center' }}>
            Searching live…
          </span>
        </Show>
      </div>

      <div class="tv-modal-scroll-list">
        <For each={filtered()}>
          {(sym) => (
            <div
              class="tv-sym-row"
              onClick={() => {
                props.onSymbolSelected(sym);
                props.onClose();
              }}
            >
              <div class="row-main">
                <span class="sym-badge">{(sym.shortName ?? sym.ticker).slice(0, 2)}</span>
                <div>
                  <div class="sym-ticker">{sym.shortName ?? sym.ticker}</div>
                  <div class="sym-desc">{sym.name ?? sym.ticker}</div>
                </div>
              </div>
              <div class="row-right">
                <span>{sym.market?.toUpperCase() ?? 'CRYPTO'}</span>
                <span class="venue-tag">{sym.exchange ?? 'BINANCE'}</span>
              </div>
            </div>
          )}
        </For>
      </div>
    </Modal>
  );
};

export default SymbolSearchModal;
