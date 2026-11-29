import { Component, For, createMemo, createSignal } from 'solid-js';
import { Input, Modal } from '../component';
import { ALL_CURATED_SYMBOLS } from '../engine/VelaChartController';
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

const SymbolSearchModal: Component<SymbolSearchModalProps> = (props) => {
  const [query, setQuery] = createSignal('');
  const [category, setCategory] = createSignal('all');

  const filtered = createMemo(() => {
    const q = query().trim().toLowerCase();
    const cat = category();
    const list = ALL_CURATED_SYMBOLS.filter((s) => {
      if (cat !== 'all' && s.market !== cat) return false;
      if (!q) return true;
      return (
        s.ticker.toLowerCase().includes(q) ||
        (s.shortName ?? '').toLowerCase().includes(q) ||
        (s.name ?? '').toLowerCase().includes(q) ||
        (s.exchange ?? '').toLowerCase().includes(q)
      );
    });

    // Allow custom arbitrary Binance / Hyperliquid ticker entry when user types e.g. SHIBUSDT
    if (q.length >= 3 && list.length === 0) {
      const upper = q.toUpperCase();
      return [
        {
          ticker: upper,
          velaSymbol: upper.includes(':') ? upper : `binance:${upper}`,
          shortName: upper,
          name: `${upper} Custom Market`,
          exchange: upper.includes(':') ? upper.split(':')[0]!.toUpperCase() : 'BINANCE',
          market: 'crypto' as const,
          pricePrecision: 4,
        },
      ];
    }
    return list;
  });

  return (
    <Modal
      title={props.mode === 'compare' ? 'Compare Symbol' : 'Symbol Search'}
      width={580}
      onClose={props.onClose}
    >
      <Input
        autofocus
        value={query()}
        placeholder="Search ticker or company (e.g. BTCUSDT, HYPE, XAUUSD, NVDA, BBCA)..."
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
