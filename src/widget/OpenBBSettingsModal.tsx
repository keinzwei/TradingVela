import { Component, For, Show, createSignal } from 'solid-js';
import { Modal } from '../component';
import type { OpenBBConsensusMode, OpenBBConfig, OpenBBFeedTelemetry, OpenBBProviderKey } from '../types';

export interface OpenBBSettingsModalProps {
  config: OpenBBConfig;
  telemetry: OpenBBFeedTelemetry;
  onSaveConfig: (next: OpenBBConfig) => void;
  onTestConnection: (baseUrl: string) => Promise<{ running: boolean; message: string }>;
  onStartLocalServer: (baseUrl: string) => Promise<{ running: boolean; message: string }>;
  onClose: () => void;
}

const ALL_PROVIDERS: Array<{ key: OpenBBProviderKey; label: string; note: string }> = [
  { key: 'yfinance', label: 'Yahoo Finance (yfinance)', note: 'Free · Equities, Forex, Futures, Indices, Crypto' },
  { key: 'cboe', label: 'Cboe Global Markets (cboe)', note: 'Free · US Equities & Indices' },
  { key: 'fmp', label: 'Financial Modeling Prep (fmp)', note: 'API Key in OpenBB · Spot XAUUSD, Forex, Stocks' },
  { key: 'polygon', label: 'Polygon.io (polygon)', note: 'API Key in OpenBB · Real-time Forex, Metals, US Stocks' },
  { key: 'tiingo', label: 'Tiingo (tiingo)', note: 'API Key in OpenBB · Forex, Crypto, Equities' },
  { key: 'alpha_vantage', label: 'Alpha Vantage (alpha_vantage)', note: 'API Key in OpenBB · Equities & FX' },
];

const OpenBBSettingsModal: Component<OpenBBSettingsModalProps> = (props) => {
  const [baseUrl, setBaseUrl] = createSignal(props.config.baseUrl);
  const [providers, setProviders] = createSignal<OpenBBProviderKey[]>([...props.config.providers]);
  const [consensusMode, setConsensusMode] = createSignal<OpenBBConsensusMode>(props.config.consensusMode);
  const [pollIntervalMs, setPollIntervalMs] = createSignal<number>(props.config.pollIntervalMs || 5000);
  const [autoStartLocal, setAutoStartLocal] = createSignal<boolean>(props.config.autoStartLocal);
  const [enableDirectFallback, setEnableDirectFallback] = createSignal<boolean>(props.config.enableDirectFallback);
  const [enablePublicWebSocket, setEnablePublicWebSocket] = createSignal<boolean>(
    props.config.enablePublicWebSocket !== false,
  );
  const [statusMsg, setStatusMsg] = createSignal<string>(
    props.telemetry.wsStatus === 'connected'
      ? `Live WS • 0ms Push (No Key Required) · Active: ${props.telemetry.wsProviders.join(' + ') || 'Public WS'}`
      : props.telemetry.openbbOnline
        ? 'OpenBB Platform API is online (Layer 2 Consensus Active)'
        : 'Fallback HTTP Polling (2500ms) active · Public WS reconnecting automatically',
  );
  const [busy, setBusy] = createSignal(false);

  const toggleProvider = (key: OpenBBProviderKey) => {
    setProviders((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((p) => p !== key) : prev;
      }
      return [...prev, key];
    });
  };

  const handleTest = async () => {
    setBusy(true);
    setStatusMsg('Checking OpenBB Platform API…');
    try {
      const res = await props.onTestConnection(baseUrl().trim() || 'http://127.0.0.1:6900');
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStartLocal = async () => {
    setBusy(true);
    setStatusMsg('Starting local OpenBB Platform API (127.0.0.1:6900)…');
    try {
      const res = await props.onStartLocalServer(baseUrl().trim() || 'http://127.0.0.1:6900');
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApply = () => {
    props.onSaveConfig({
      baseUrl: baseUrl().trim().replace(/\/+$/, '') || 'http://127.0.0.1:6900',
      providers: providers(),
      consensusMode: consensusMode(),
      pollIntervalMs: pollIntervalMs(),
      autoStartLocal: autoStartLocal(),
      enableDirectFallback: enableDirectFallback(),
      enablePublicWebSocket: enablePublicWebSocket(),
    });
    props.onClose();
  };

  const bannerHeadline = () => {
    const t = props.telemetry;
    if (t.wsStatus === 'connected') {
      const wsCount = t.wsProviders.length;
      return `Live WS Active · 0ms Push (${wsCount} WS + ${t.activeSources.length} total sources)`;
    }
    if (t.wsStatus === 'reconnecting') {
      return `Reconnecting Live WS (HTTP 2500ms Fallback Active)`;
    }
    if (t.mode === 'openbb-multi') {
      return `OpenBB Multi-Source Active (${t.activeSources.length} sources)`;
    }
    if (t.mode === 'openbb-hybrid') {
      return `OpenBB Hybrid Feed (${t.activeSources.length} sources)`;
    }
    return `Direct Multi-Source HTTP Fallback (${t.activeSources.length} sources)`;
  };

  return (
    <Modal
      title="Live WS / Real-Time Data Hub (v1.3)"
      width={620}
      onClose={props.onClose}
      buttons={[
        { type: 'cancel', children: 'Cancel', onClick: props.onClose },
        { type: 'confirm', children: 'Apply & Reload Feed', onClick: handleApply },
      ]}
    >
      <div class="tv-openbb-modal">
        <div
          class="openbb-status-banner"
          classList={{ online: props.telemetry.wsStatus === 'connected' || props.telemetry.openbbOnline }}
        >
          <span class="openbb-dot" />
          <div class="openbb-status-text">
            <strong>{bannerHeadline()}</strong>
            <span>{statusMsg()}</span>
          </div>
          <div class="openbb-status-actions">
            <button type="button" class="openbb-btn" disabled={busy()} onClick={() => void handleTest()}>
              Test API
            </button>
            <button type="button" class="openbb-btn primary" disabled={busy()} onClick={() => void handleStartLocal()}>
              Start Local OpenBB
            </button>
          </div>
        </div>

        <div class="openbb-field-row">
          <label>OpenBB Platform API URL (Optional Layer 2 Consensus)</label>
          <input
            type="text"
            class="openbb-input"
            value={baseUrl()}
            onInput={(e) => setBaseUrl(e.currentTarget.value)}
            placeholder="http://127.0.0.1:6900"
          />
        </div>

        <div class="openbb-two-col">
          <div class="openbb-field-row">
            <label>Multi-Source Consensus Mode</label>
            <select
              class="openbb-select"
              value={consensusMode()}
              onChange={(e) => setConsensusMode(e.currentTarget.value as OpenBBConsensusMode)}
            >
              <option value="median">Median Consensus (Anti-Spike)</option>
              <option value="freshest">Lowest Latency Source</option>
              <option value="priority">OpenBB Priority Order</option>
            </select>
          </div>

          <div class="openbb-field-row">
            <label>Layer 2 Background Calibration Interval</label>
            <select
              class="openbb-select"
              value={String(pollIntervalMs())}
              onChange={(e) => setPollIntervalMs(Number(e.currentTarget.value))}
            >
              <option value="5000">5.0 seconds (Recommended with Live WS)</option>
              <option value="2500">2.5 seconds (Fast Calibration)</option>
              <option value="10000">10.0 seconds (Low Bandwidth)</option>
            </select>
          </div>
        </div>

        <div class="openbb-section-title">Simultaneous OpenBB Providers (Layer 2)</div>
        <div class="openbb-provider-grid">
          <For each={ALL_PROVIDERS}>
            {(item) => {
              const checked = () => providers().includes(item.key);
              return (
                <label class="openbb-provider-card" classList={{ active: checked() }}>
                  <input
                    type="checkbox"
                    checked={checked()}
                    onChange={() => toggleProvider(item.key)}
                  />
                  <div>
                    <div class="prov-name">{item.label}</div>
                    <div class="prov-note">{item.note}</div>
                  </div>
                </label>
              );
            }}
          </For>
        </div>

        <div class="openbb-toggles-row">
          <label class="openbb-check">
            <input
              type="checkbox"
              checked={enablePublicWebSocket()}
              onChange={(e) => setEnablePublicWebSocket(e.currentTarget.checked)}
            />
            <span>Layer 1: Enable 0ms Public WebSocket Push (TradingView + Yahoo Finance, No API Key)</span>
          </label>
          <label class="openbb-check">
            <input
              type="checkbox"
              checked={autoStartLocal()}
              onChange={(e) => setAutoStartLocal(e.currentTarget.checked)}
            />
            <span>Auto-detect / start local OpenBB API on launch</span>
          </label>
          <label class="openbb-check">
            <input
              type="checkbox"
              checked={enableDirectFallback()}
              onChange={(e) => setEnableDirectFallback(e.currentTarget.checked)}
            />
            <span>Enable Direct Multi-Source HTTP fallback (2500ms) if WebSocket or OpenBB is unavailable</span>
          </label>
        </div>

        <Show when={props.telemetry.activeSources.length > 0}>
          <div class="openbb-section-title">
            Live Telemetry · {props.telemetry.ticker}
            <Show when={props.telemetry.wsTickCount > 0}>
              <span style={{ 'margin-left': '8px', 'font-weight': '500', opacity: '0.85' }}>
                WS Ticks: {props.telemetry.wsTickCount.toLocaleString()}
              </span>
            </Show>
            <Show when={props.telemetry.spreadPct > 0}>
              <span style={{ 'margin-left': '8px', 'font-weight': '500', opacity: '0.8' }}>
                Spread: {props.telemetry.spreadPct.toFixed(3)}%
              </span>
            </Show>
          </div>
          <div class="openbb-telemetry-list">
            <For each={props.telemetry.activeSources}>
              {(src) => (
                <div class="openbb-telemetry-row">
                  <span class="tel-prov">{src.provider}</span>
                  <span class="tel-via">
                    {src.via === 'ws' ? 'Live WS' : src.via === 'openbb' ? 'OpenBB API' : 'Direct HTTP'}
                  </span>
                  <span class="tel-price">{src.price.toLocaleString(undefined, { maximumFractionDigits: 5 })}</span>
                  <span class="tel-lat">{src.via === 'ws' ? '0 ms' : `${src.latencyMs} ms`}</span>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>
    </Modal>
  );
};

export default OpenBBSettingsModal;
