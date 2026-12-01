import { Component, For, Show, createSignal } from 'solid-js';
import type {
  ActiveDrawingItem,
  ActiveIndicatorItem,
  AlertItem,
  OpenBBFeedTelemetry,
  StatusBarReadout,
  SymbolInfo,
} from '../types';

export type RightSidebarTab = 'watchlist' | 'alerts' | 'objects' | 'data' | null;

export interface WatchlistQuote {
  price?: number;
  changePercent?: number;
}

export interface RightSidebarProps {
  activeTab: RightSidebarTab;
  activeSymbol: SymbolInfo;
  watchlist: SymbolInfo[];
  watchlistQuotes: Record<string, WatchlistQuote>;
  alerts: AlertItem[];
  indicators: ActiveIndicatorItem[];
  drawings: ActiveDrawingItem[];
  statusReadout: StatusBarReadout;
  telemetry: OpenBBFeedTelemetry;
  onSelectTab: (tab: RightSidebarTab) => void;
  onSelectSymbol: (sym: SymbolInfo) => void;
  onAddSymbolClick: () => void;
  onOpenAlertModal: () => void;
  onDeleteAlert: (id: string) => void;
  onToggleIndicatorVisibility: (id: string) => void;
  onOpenIndicatorSettings: (item: ActiveIndicatorItem) => void;
  onRemoveIndicator: (id: string) => void;
  onOpenIndicatorModal: () => void;
  onRemoveDrawing: (id: string) => void;
  onClearAllDrawings: () => void;
  onOpenDataHub: () => void;
}

const fmtNum = (val: number | null | undefined, prec = 2): string => {
  if (val == null || !Number.isFinite(val)) return '—';
  return val.toLocaleString(undefined, {
    minimumFractionDigits: prec,
    maximumFractionDigits: prec,
  });
};

const RightSidebar: Component<RightSidebarProps> = (props) => {
  const [wlFilter, setWlFilter] = createSignal<'all' | 'stocks' | 'forex' | 'commodity' | 'crypto'>('all');

  const toggleTab = (tab: Exclude<RightSidebarTab, null>) => {
    props.onSelectTab(props.activeTab === tab ? null : tab);
  };

  const filteredWatchlist = () => {
    const f = wlFilter();
    if (f === 'all') return props.watchlist;
    return props.watchlist.filter((s) => s.market === f || (f === 'crypto' && s.market === 'perp'));
  };

  const activeAlertCount = () => props.alerts.filter((a) => !a.triggered).length;

  return (
    <aside class="tv-right-sidebar">
      {/* Collapsible Drawer Panel (264px, TradingView / OpenCharts style) */}
      <Show when={props.activeTab !== null}>
        <div class="tv-rs-drawer">
          {/* ── 1. WATCHLIST PANEL ── */}
          <Show when={props.activeTab === 'watchlist'}>
            <div class="tv-rs-header">
              <span class="tv-rs-title">Watchlist</span>
              <div class="tv-rs-actions">
                <button
                  type="button"
                  class="tv-rs-icon-btn"
                  title="Add / Search Symbol"
                  onClick={props.onAddSymbolClick}
                >
                  <svg viewBox="0 0 16 16" fill="currentColor">
                    <path d="M7.3 2.5h1.4v4.8h4.8v1.4H8.7v4.8H7.3V8.7H2.5V7.3h4.8V2.5Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="tv-rs-icon-btn"
                  title="Collapse Panel"
                  onClick={() => props.onSelectTab(null)}
                >
                  <svg viewBox="0 0 16 16" fill="currentColor">
                    <path d="M4.2 3.5 8.7 8l-4.5 4.5 1 1L10.7 8 5.2 2.5l-1 1Z" />
                  </svg>
                </button>
              </div>
            </div>

            <div class="tv-rs-filter-row">
              {(['all', 'stocks', 'forex', 'commodity', 'crypto'] as const).map((k) => (
                <button
                  type="button"
                  class={`tv-rs-chip ${wlFilter() === k ? 'active' : ''}`}
                  onClick={() => setWlFilter(k)}
                >
                  {k === 'all' ? 'All' : k === 'commodity' ? 'Metals' : k.charAt(0).toUpperCase() + k.slice(1)}
                </button>
              ))}
            </div>

            <div class="tv-rs-col-head">
              <span>Symbol</span>
              <span>Last</span>
              <span>Chg%</span>
            </div>

            <div class="tv-rs-list">
              <For each={filteredWatchlist()}>
                {(sym) => {
                  const q = () => props.watchlistQuotes[sym.ticker];
                  const isSelected = () => props.activeSymbol.ticker === sym.ticker;
                  const chg = () => q()?.changePercent;
                  const isUp = () => (chg() ?? 0) >= 0;
                  return (
                    <button
                      type="button"
                      class={`tv-wl-row ${isSelected() ? 'active' : ''}`}
                      onClick={() => props.onSelectSymbol(sym)}
                    >
                      <div class="wl-sym">
                        <span class="wl-ticker">{sym.shortName ?? sym.ticker}</span>
                        <span class="wl-exch">{sym.exchange ?? 'LIVE · WS'}</span>
                      </div>
                      <span class="wl-last">
                        {q()?.price != null ? fmtNum(q()?.price, sym.pricePrecision ?? 2) : '—'}
                      </span>
                      <span class={`wl-chg ${chg() == null ? 'flat' : isUp() ? 'up' : 'down'}`}>
                        {chg() != null ? `${isUp() ? '+' : ''}${chg()!.toFixed(2)}%` : 'Live'}
                      </span>
                    </button>
                  );
                }}
              </For>
            </div>
          </Show>

          {/* ── 2. ALERTS PANEL ── */}
          <Show when={props.activeTab === 'alerts'}>
            <div class="tv-rs-header">
              <span class="tv-rs-title">Alerts ({props.alerts.length})</span>
              <div class="tv-rs-actions">
                <button type="button" class="tv-rs-icon-btn" title="Create Price Alert" onClick={props.onOpenAlertModal}>
                  <svg viewBox="0 0 16 16" fill="currentColor">
                    <path d="M7.3 2.5h1.4v4.8h4.8v1.4H8.7v4.8H7.3V8.7H2.5V7.3h4.8V2.5Z" />
                  </svg>
                </button>
                <button type="button" class="tv-rs-icon-btn" title="Collapse Panel" onClick={() => props.onSelectTab(null)}>
                  <svg viewBox="0 0 16 16" fill="currentColor">
                    <path d="M4.2 3.5 8.7 8l-4.5 4.5 1 1L10.7 8 5.2 2.5l-1 1Z" />
                  </svg>
                </button>
              </div>
            </div>

            <div class="tv-rs-list">
              <Show
                when={props.alerts.length > 0}
                fallback={
                  <div class="tv-rs-empty">
                    <p>No active price alerts.</p>
                    <button type="button" class="tv-rs-cta" onClick={props.onOpenAlertModal}>
                      + Create Alert
                    </button>
                  </div>
                }
              >
                <For each={props.alerts}>
                  {(al) => (
                    <div class={`tv-rs-card ${al.triggered ? 'triggered' : ''}`}>
                      <div class="card-top">
                        <strong>{al.symbol}</strong>
                        <span class={`status-pill ${al.triggered ? 'done' : 'active'}`}>
                          {al.triggered ? 'Triggered' : 'Active'}
                        </span>
                      </div>
                      <div class="card-sub">
                        {al.condition === 'crossing_up' ? 'Crossing Up' : 'Crossing Down'} {al.price}
                      </div>
                      <Show when={al.note}>
                        <div class="card-note">{al.note}</div>
                      </Show>
                      <button
                        type="button"
                        class="card-del"
                        title="Delete Alert"
                        onClick={() => props.onDeleteAlert(al.id)}
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </For>
              </Show>
            </div>
          </Show>

          {/* ── 3. OBJECT TREE & INDICATORS PANEL ── */}
          <Show when={props.activeTab === 'objects'}>
            <div class="tv-rs-header">
              <span class="tv-rs-title">Object Tree</span>
              <div class="tv-rs-actions">
                <button type="button" class="tv-rs-icon-btn" title="Add Indicator / Pine Script" onClick={props.onOpenIndicatorModal}>
                  <svg viewBox="0 0 16 16" fill="currentColor">
                    <path d="M7.3 2.5h1.4v4.8h4.8v1.4H8.7v4.8H7.3V8.7H2.5V7.3h4.8V2.5Z" />
                  </svg>
                </button>
                <button type="button" class="tv-rs-icon-btn" title="Collapse Panel" onClick={() => props.onSelectTab(null)}>
                  <svg viewBox="0 0 16 16" fill="currentColor">
                    <path d="M4.2 3.5 8.7 8l-4.5 4.5 1 1L10.7 8 5.2 2.5l-1 1Z" />
                  </svg>
                </button>
              </div>
            </div>

            <div class="tv-rs-list">
              <div class="tv-rs-section-lbl">Indicators & Pine Scripts ({props.indicators.length})</div>
              <Show
                when={props.indicators.length > 0}
                fallback={<div class="tv-rs-empty-inline">No indicators on chart</div>}
              >
                <For each={props.indicators}>
                  {(ind) => (
                    <div class="tv-obj-row">
                      <div class="obj-info">
                        <span class={`obj-tag ${ind.kind}`}>{ind.kind === 'pine' ? 'PINE' : 'IND'}</span>
                        <span class="obj-name" title={ind.title}>
                          {ind.title}
                        </span>
                      </div>
                      <div class="obj-btns">
                        <button
                          type="button"
                          class={`obj-btn ${!ind.visible ? 'muted' : ''}`}
                          title={ind.visible ? 'Hide' : 'Show'}
                          onClick={() => props.onToggleIndicatorVisibility(ind.id)}
                        >
                          {ind.visible ? '👁' : '◌'}
                        </button>
                        <Show when={ind.hasInputs}>
                          <button
                            type="button"
                            class="obj-btn"
                            title="Indicator Settings"
                            onClick={() => props.onOpenIndicatorSettings(ind)}
                          >
                            ⚙
                          </button>
                        </Show>
                        <button
                          type="button"
                          class="obj-btn danger"
                          title="Remove"
                          onClick={() => props.onRemoveIndicator(ind.id)}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )}
                </For>
              </Show>

              <div class="tv-rs-section-lbl" style={{ 'margin-top': '10px', display: 'flex', 'justify-content': 'space-between' }}>
                <span>Drawings ({props.drawings.length})</span>
                <Show when={props.drawings.length > 0}>
                  <button type="button" class="tv-rs-link-btn" onClick={props.onClearAllDrawings}>
                    Clear All
                  </button>
                </Show>
              </div>
              <Show
                when={props.drawings.length > 0}
                fallback={<div class="tv-rs-empty-inline">No drawings on chart</div>}
              >
                <For each={props.drawings}>
                  {(drw, idx) => (
                    <div class="tv-obj-row">
                      <div class="obj-info">
                        <span class="obj-tag draw">DRW</span>
                        <span class="obj-name">
                          {drw.type} #{idx() + 1}
                        </span>
                      </div>
                      <div class="obj-btns">
                        <button
                          type="button"
                          class="obj-btn danger"
                          title="Remove Drawing"
                          onClick={() => props.onRemoveDrawing(drw.id)}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )}
                </For>
              </Show>
            </div>
          </Show>

          {/* ── 4. DATA WINDOW & LIVE WS TELEMETRY PANEL ── */}
          <Show when={props.activeTab === 'data'}>
            <div class="tv-rs-header">
              <span class="tv-rs-title">Data Window</span>
              <div class="tv-rs-actions">
                <button type="button" class="tv-rs-icon-btn" title="Collapse Panel" onClick={() => props.onSelectTab(null)}>
                  <svg viewBox="0 0 16 16" fill="currentColor">
                    <path d="M4.2 3.5 8.7 8l-4.5 4.5 1 1L10.7 8 5.2 2.5l-1 1Z" />
                  </svg>
                </button>
              </div>
            </div>

            <div class="tv-rs-list tv-data-window">
              <div class="tv-rs-section-lbl">
                {props.activeSymbol.shortName ?? props.activeSymbol.ticker} · {props.activeSymbol.exchange ?? 'LIVE · WS'}
              </div>
              <div class="dw-row">
                <span>Open</span>
                <span>{fmtNum(props.statusReadout.open, props.activeSymbol.pricePrecision ?? 2)}</span>
              </div>
              <div class="dw-row">
                <span>High</span>
                <span>{fmtNum(props.statusReadout.high, props.activeSymbol.pricePrecision ?? 2)}</span>
              </div>
              <div class="dw-row">
                <span>Low</span>
                <span>{fmtNum(props.statusReadout.low, props.activeSymbol.pricePrecision ?? 2)}</span>
              </div>
              <div class="dw-row">
                <span>Close</span>
                <span class={props.statusReadout.isUp ? 'up' : 'down'}>
                  {fmtNum(props.statusReadout.close, props.activeSymbol.pricePrecision ?? 2)}
                </span>
              </div>
              <div class="dw-row">
                <span>Change</span>
                <span class={props.statusReadout.isUp ? 'up' : 'down'}>
                  {props.statusReadout.change != null
                    ? `${props.statusReadout.change >= 0 ? '+' : ''}${fmtNum(props.statusReadout.change, props.activeSymbol.pricePrecision ?? 2)} (${(props.statusReadout.changePercent ?? 0).toFixed(2)}%)`
                    : '—'}
                </span>
              </div>
              <div class="dw-row">
                <span>Volume</span>
                <span>{props.statusReadout.volume != null ? props.statusReadout.volume.toLocaleString() : '—'}</span>
              </div>

              <div class="tv-rs-section-lbl" style={{ 'margin-top': '12px' }}>
                Live WS / Real-Time Hub
              </div>
              <div class="dw-row">
                <span>Transport</span>
                <span class={props.telemetry.wsStatus === 'connected' ? 'up' : ''}>
                  {props.telemetry.wsStatus === 'connected'
                    ? 'Live WS (0ms)'
                    : props.telemetry.wsStatus === 'reconnecting'
                      ? 'Reconnecting…'
                      : 'HTTP Fallback'}
                </span>
              </div>
              <div class="dw-row">
                <span>WS Streams</span>
                <span>{props.telemetry.wsProviders.join(', ') || 'None'}</span>
              </div>
              <div class="dw-row">
                <span>WS Ticks</span>
                <span>{props.telemetry.wsTickCount.toLocaleString()}</span>
              </div>
              <div class="dw-row">
                <span>Spread</span>
                <span>{props.telemetry.spreadPct.toFixed(3)}%</span>
              </div>
              <button type="button" class="tv-rs-cta" style={{ 'margin-top': '10px', width: '100%' }} onClick={props.onOpenDataHub}>
                Open Real-Time Hub Settings
              </button>
            </div>
          </Show>
        </div>
      </Show>

      {/* Fixed 44px TradingView Right Icon Rail */}
      <div class="tv-rs-rail">
        <button
          type="button"
          class={`tv-rs-rail-btn ${props.activeTab === 'watchlist' ? 'active' : ''}`}
          title="Watchlist, Details & Live Prices"
          onClick={() => toggleTab('watchlist')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <path d="M8 9h8M8 13h8M8 17h5" stroke-linecap="round" />
          </svg>
        </button>

        <button
          type="button"
          class={`tv-rs-rail-btn ${props.activeTab === 'alerts' ? 'active' : ''}`}
          title="Alerts"
          onClick={() => toggleTab('alerts')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <circle cx="12" cy="13" r="7" />
            <path d="M12 9.5V13l2.5 1.5M5 5.5 7.5 4M19 5.5 16.5 4" stroke-linecap="round" />
          </svg>
          <Show when={activeAlertCount() > 0}>
            <span class="rail-badge">{activeAlertCount()}</span>
          </Show>
        </button>

        <button
          type="button"
          class={`tv-rs-rail-btn ${props.activeTab === 'objects' ? 'active' : ''}`}
          title="Object Tree & Pine Indicators"
          onClick={() => toggleTab('objects')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <path d="M12 4 4 8.5 12 13l8-4.5L12 4Z" stroke-linejoin="round" />
            <path d="m4 12.5 8 4.5 8-4.5M4 16.5l8 4.5 8-4.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <Show when={props.indicators.length > 0}>
            <span class="rail-badge">{props.indicators.length}</span>
          </Show>
        </button>

        <button
          type="button"
          class={`tv-rs-rail-btn ${props.activeTab === 'data' ? 'active' : ''}`}
          title="Data Window & Live WS Telemetry"
          onClick={() => toggleTab('data')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <rect x="4" y="5" width="16" height="14" rx="2" />
            <path d="M8 10h3M14 10h2M8 14h4M14 14h2" stroke-linecap="round" />
          </svg>
        </button>

        <div class="tv-rs-rail-spacer" />

        <button
          type="button"
          class={`tv-rs-rail-btn ws-indicator ${props.telemetry.wsStatus === 'connected' ? 'live' : ''}`}
          title="Live WS / Real-Time Data Hub"
          onClick={props.onOpenDataHub}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <path d="M4.5 16.5a10.5 10.5 0 0 1 15 0M7.8 19.2a6 6 0 0 1 8.4 0" stroke-linecap="round" />
            <circle cx="12" cy="19.5" r="1.2" fill="currentColor" />
            <path d="M2.5 12.5a14 14 0 0 1 19 0" stroke-linecap="round" opacity="0.6" />
          </svg>
        </button>
      </div>
    </aside>
  );
};

export default RightSidebar;
