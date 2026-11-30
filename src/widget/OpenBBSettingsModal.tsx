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
  const [pollIntervalMs, setPollIntervalMs] = createSignal<number>(props.config.pollIntervalMs);
  const [autoStartLocal, setAutoStartLocal] = createSignal<boolean>(props.config.autoStartLocal);
  const [enableDirectFallback, setEnableDirectFallback] = createSignal<boolean>(props.config.enableDirectFallback);
  const [statusMsg, setStatusMsg] = createSignal<string>(
    props.telemetry.openbbOnline ? 'OpenBB Platform API is online' : 'OpenBB local API not detected — Direct Multi-Source fallback active',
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
    });
    props.onClose();
  };

  return (
    <Modal
      title="OpenBB Multi-Source Real-Time Data"
      width={620}
      onClose={props.onClose}
      buttons={[
        { type: 'cancel', children: 'Cancel', onClick: props.onClose },
        { type: 'confirm', children: 'Apply & Reload Feed', onClick: handleApply },
      ]}
    >
      <div class="tv-openbb-modal">
        <div class="openbb-status-banner" classList={{ online: props.telemetry.openbbOnline }}>
          <span class="openbb-dot" />
          <div class="openbb-status-text">
            <strong>
              {props.telemetry.mode === 'openbb-multi'
                ? `OpenBB Multi-Source Active (${props.telemetry.activeSources.length} sources)`
                : props.telemetry.mode === 'openbb-hybrid'
                  ? `OpenBB Hybrid Feed (${props.telemetry.activeSources.length} sources)`
                  : `Direct Multi-Source Fallback (${props.telemetry.activeSources.length} sources)`}
            </strong>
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
          <label>OpenBB Platform API URL</label>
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
            <label>Live Refresh Interval</label>
            <select
              class="openbb-select"
              value={String(pollIntervalMs())}
              onChange={(e) => setPollIntervalMs(Number(e.currentTarget.value))}
            >
              <option value="1500">1.5 seconds (Fast)</option>
              <option value="2500">2.5 seconds (Balanced)</option>
              <option value="5000">5.0 seconds (Low Bandwidth)</option>
            </select>
          </div>
        </div>

        <div class="openbb-section-title">Simultaneous OpenBB Providers</div>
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
            <span>Enable Direct Multi-Source fallback if OpenBB server is offline</span>
          </label>
        </div>

        <Show when={props.telemetry.activeSources.length > 0}>
          <div class="openbb-section-title">
            Live Telemetry · {props.telemetry.ticker}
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
                  <span class="tel-via">{src.via === 'openbb' ? 'OpenBB API' : 'Direct'}</span>
                  <span class="tel-price">{src.price.toLocaleString(undefined, { maximumFractionDigits: 5 })}</span>
                  <span class="tel-lat">{src.latencyMs} ms</span>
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
