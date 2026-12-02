import { Component, For, Show, createEffect, createSignal, onCleanup, onMount } from 'solid-js';
import type { VisibleRangePreset } from '@luxalgo/vela';
import { PINE_TEMPLATES } from '../engine/pineTemplates';
import type { DnsStatusInfo } from '../desktop';
import type { OpenBBFeedTelemetry, StrategyReport } from '../types';

export type BottomTabType = 'pine' | 'strategy';

export interface ConsoleLogLine {
  time: string;
  kind: 'ok' | 'err' | 'info';
  text: string;
}

export interface BottomDockPanelProps {
  open: boolean;
  activeTab: BottomTabType;
  pineCode: string;
  consoleLogs: ConsoleLogLine[];
  strategyReport: StrategyReport | null;
  timezone: string;
  dnsStatus: DnsStatusInfo | null;
  openbbTelemetry: OpenBBFeedTelemetry;
  scaleState: {
    logScale: boolean;
    scaleMode: 'price' | 'percent';
    autoScale: boolean;
  };
  onSetOpen: (open: boolean) => void;
  onSetActiveTab: (tab: BottomTabType) => void;
  onPineCodeChange: (code: string) => void;
  onRunPineNew: () => void;
  onUpdatePineActive: () => void;
  onOpenPineFile: () => void;
  onSavePineFile: () => void;
  onRangePreset: (preset: VisibleRangePreset) => void;
  onOpenBBBadgeClick: () => void;
  onTimezoneClick: () => void;
  onScaleToggle: (key: 'log' | 'percent' | 'auto') => void;
}

const RANGE_PRESETS: Array<{ label: string; preset: VisibleRangePreset }> = [
  { label: '1D', preset: '1D' },
  { label: '5D', preset: '1W' },
  { label: '1M', preset: '1M' },
  { label: '3M', preset: '3M' },
  { label: '6M', preset: '6M' },
  { label: 'YTD', preset: 'YTD' },
  { label: '1Y', preset: '1Y' },
  { label: '5Y', preset: '5Y' },
  { label: 'All', preset: 'ALL' },
];

const BottomDockPanel: Component<BottomDockPanelProps> = (props) => {
  const [clockText, setClockText] = createSignal('');
  const [selectedRange, setSelectedRange] = createSignal<string>('');

  const updateClock = () => {
    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: props.timezone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZoneName: 'shortOffset',
        hour12: false,
      }).formatToParts(now);
      const hh = parts.find((p) => p.type === 'hour')?.value ?? '00';
      const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
      const ss = parts.find((p) => p.type === 'second')?.value ?? '00';
      const tzShort = (parts.find((p) => p.type === 'timeZoneName')?.value ?? 'UTC').replace('GMT', 'UTC');
      setClockText(`${hh}:${mm}:${ss} (${tzShort})`);
    } catch {
      setClockText(new Date().toISOString().slice(11, 19) + ' (UTC)');
    }
  };

  createEffect(() => {
    void props.timezone;
    updateClock();
  });

  onMount(() => {
    updateClock();
    const timer = setInterval(updateClock, 1000);
    onCleanup(() => clearInterval(timer));
  });

  const openbbBadgeClass = () => {
    const t = props.openbbTelemetry;
    if (t.wsStatus === 'connected') return 'openbb-badge ws-live online';
    if (t.wsStatus === 'reconnecting') return 'openbb-badge reconnecting';
    return `openbb-badge ${t.openbbOnline ? 'online' : 'fallback'}`;
  };

  const openbbBadgeLabel = () => {
    const t = props.openbbTelemetry;
    if (t.wsStatus === 'connected') return 'Live WS';
    if (t.wsStatus === 'reconnecting') return 'Live WS…';
    const count = t.activeSources.length;
    if (t.mode === 'openbb-multi') return `OpenBB (${count} src)`;
    if (t.mode === 'openbb-hybrid') return `OpenBB Hybrid (${count})`;
    return count > 0 ? `HTTP Fallback (${count})` : 'HTTP Fallback';
  };

  const openbbTooltip = () => {
    const t = props.openbbTelemetry;
    const wsNames = t.wsProviders.length > 0 ? t.wsProviders.join(' + ') : 'Public WS';
    const names = t.activeSources.map((s) => `${s.provider} (${s.latencyMs}ms)`).join(', ');
    if (t.wsStatus === 'connected') {
      return `Live WS • 0ms Push (No Key Required) · Stream: ${wsNames}${names ? ` · Consensus: ${names}` : ''} — Click to open Real-Time Hub`;
    }
    if (t.wsStatus === 'reconnecting') {
      return `Reconnecting Public WebSocket (HTTP 2500ms Fallback Active)${names ? ` · Sources: ${names}` : ''} — Click to open Real-Time Hub`;
    }
    return `Fallback HTTP Polling (2500ms) · ${t.openbbOnline ? 'OpenBB API Online' : 'Direct Multi-Source'}${names ? ` · Sources: ${names}` : ''} — Click to open Real-Time Hub`;
  };

  return (
    <>
      {/* 1. TradingView Date-Range, OpenBB Multi-Source Status, DNS 1.1.1.1, Clock & Scale Mode Bar */}
      <div class="tv-bottom-range-bar">
        <div class="range-left">
          <For each={RANGE_PRESETS}>
            {(item) => (
              <button
                type="button"
                class={`range-btn ${selectedRange() === item.label ? 'active' : ''}`}
                onClick={() => {
                  setSelectedRange(item.label);
                  props.onRangePreset(item.preset);
                }}
              >
                {item.label}
              </button>
            )}
          </For>
        </div>

        <div class="range-right">
          <button
            type="button"
            class={openbbBadgeClass()}
            title={openbbTooltip()}
            onClick={props.onOpenBBBadgeClick}
          >
            <span class="openbb-dot" />
            {openbbBadgeLabel()}
          </button>
          <span
            class="dns-badge"
            title={`Embedded Cloudflare 1.1.1.1 DNS-over-HTTPS (${props.dnsStatus?.mode ?? 'secure'}${props.dnsStatus?.colo ? ` · ${props.dnsStatus.colo}` : ''})`}
          >
            <span class="dns-dot" />
            DNS 1.1.1.1
          </span>
          <span class="bar-sep" />
          <a
            class="vela-credit"
            href="https://velacharts.dev"
            onClick={(e) => {
              e.preventDefault();
              if (window.tradingVelaDesktop) {
                void window.tradingVelaDesktop.openExternal('https://velacharts.dev');
              } else {
                window.open('https://velacharts.dev', '_blank', 'noopener');
              }
            }}
            title="Powered by Vela™ WebGL2 & PineTS Engine by LuxAlgo"
          >
            Vela™ + PineTS
          </a>
          <span class="bar-sep" />
          <button type="button" class="range-btn" title="Change Timezone" onClick={props.onTimezoneClick}>
            {clockText()}
          </button>
          <span class="bar-sep" />
          <button
            type="button"
            class={`range-btn ${props.scaleState.scaleMode === 'percent' ? 'active' : ''}`}
            title="Percentage Price Scale"
            onClick={() => props.onScaleToggle('percent')}
          >
            %
          </button>
          <button
            type="button"
            class={`range-btn ${props.scaleState.logScale ? 'active' : ''}`}
            title="Logarithmic Price Scale"
            onClick={() => props.onScaleToggle('log')}
          >
            log
          </button>
          <button
            type="button"
            class={`range-btn ${props.scaleState.autoScale ? 'active' : ''}`}
            title="Auto-Fit Data to Screen"
            onClick={() => props.onScaleToggle('auto')}
          >
            auto
          </button>
        </div>
      </div>

      {/* 2. Collapsible Pine Script® Editor & Strategy Tester Dock */}
      <section class="tv-bottom-dock">
        <div class="tv-bottom-tabs">
          <div class="tabs-left">
            <button
              type="button"
              class={`dock-tab ${props.open && props.activeTab === 'pine' ? 'active' : ''}`}
              onClick={() => {
                if (props.open && props.activeTab === 'pine') {
                  props.onSetOpen(false);
                } else {
                  props.onSetActiveTab('pine');
                  props.onSetOpen(true);
                }
              }}
            >
              <span>Pine Editor (v5 / v6)</span>
            </button>

            <button
              type="button"
              class={`dock-tab ${props.open && props.activeTab === 'strategy' ? 'active' : ''}`}
              onClick={() => {
                if (props.open && props.activeTab === 'strategy') {
                  props.onSetOpen(false);
                } else {
                  props.onSetActiveTab('strategy');
                  props.onSetOpen(true);
                }
              }}
            >
              <span>Strategy Tester</span>
              <Show when={props.strategyReport}>
                <span class="tv-badge-count" style={{ 'font-size': '10px', padding: '0 5px', 'border-radius': '8px', background: 'var(--tv-active-bg)', color: 'var(--tv-active-fg)' }}>
                  {props.strategyReport!.totalTrades} trades
                </span>
              </Show>
            </button>
          </div>

          <div class="tabs-right">
            <button
              type="button"
              class="dock-tab"
              title={props.open ? 'Minimize Bottom Panel' : 'Expand Bottom Panel'}
              onClick={() => props.onSetOpen(!props.open)}
            >
              {props.open ? '▼ Hide Panel' : '▲ Open Panel'}
            </button>
          </div>
        </div>

        <Show when={props.open}>
          <div class="tv-bottom-panel-content">
            {/* TAB 1: PINE SCRIPT EDITOR */}
            <Show when={props.activeTab === 'pine'}>
              <div class="tv-pine-editor">
                <div class="pine-toolbar">
                  <div class="pine-toolbar-left">
                    <select
                      class="pine-template-select"
                      onChange={(e) => {
                        const tpl = PINE_TEMPLATES.find((t) => t.id === e.currentTarget.value);
                        if (tpl) props.onPineCodeChange(tpl.code);
                      }}
                    >
                      <option value="">Load Preset Pine Script® Template…</option>
                      <For each={PINE_TEMPLATES}>
                        {(tpl) => (
                          <option value={tpl.id}>
                            [{tpl.category.toUpperCase()}] {tpl.name}
                          </option>
                        )}
                      </For>
                    </select>

                    <button type="button" class="pine-btn" onClick={props.onOpenPineFile}>
                      Open .pine
                    </button>
                    <button type="button" class="pine-btn" onClick={props.onSavePineFile}>
                      Save .pine
                    </button>
                  </div>

                  <div class="pine-toolbar-right">
                    <button
                      type="button"
                      class="pine-btn"
                      title="Replace most recently added Pine indicator in-place (Ctrl+Enter)"
                      onClick={props.onUpdatePineActive}
                    >
                      Update on Chart
                    </button>
                    <button
                      type="button"
                      class="pine-btn run"
                      title="Compile & inject as a new indicator/strategy on active Vela chart"
                      onClick={props.onRunPineNew}
                    >
                      ▶ Add to Chart
                    </button>
                  </div>
                </div>

                <div class="pine-body">
                  <div class="pine-code-wrap">
                    <textarea
                      class="pine-textarea"
                      spellcheck={false}
                      value={props.pineCode}
                      onInput={(e) => props.onPineCodeChange(e.currentTarget.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                          e.preventDefault();
                          props.onUpdatePineActive();
                        } else if (e.key === 'Tab') {
                          e.preventDefault();
                          const ta = e.currentTarget;
                          const start = ta.selectionStart;
                          const end = ta.selectionEnd;
                          const next = ta.value.slice(0, start) + '    ' + ta.value.slice(end);
                          props.onPineCodeChange(next);
                          requestAnimationFrame(() => {
                            ta.selectionStart = ta.selectionEnd = start + 4;
                          });
                        }
                      }}
                    />
                  </div>

                  <div class="pine-console">
                    <div class="console-title">PineTS Runtime Console</div>
                    <For each={props.consoleLogs}>
                      {(line) => (
                        <div class={`console-line ${line.kind}`}>
                          [{line.time}] {line.text}
                        </div>
                      )}
                    </For>
                  </div>
                </div>
              </div>
            </Show>

            {/* TAB 2: STRATEGY TESTER */}
            <Show when={props.activeTab === 'strategy'}>
              <div class="tv-strategy-tester">
                <Show
                  when={props.strategyReport}
                  fallback={
                    <div style={{ padding: '28px', 'text-align': 'center', color: 'var(--tv-text-muted)' }}>
                      No active Pine Script® <code>strategy()</code> on this chart yet. Open the <b>Pine Editor</b> tab, choose <b>[STRATEGY] EMA Golden Cross Strategy</b>, and click <b>Add to Chart</b> to run a live backtest on PineTS.
                    </div>
                  }
                >
                  {(rep) => (
                    <>
                      <div class="st-metrics-row">
                        <div class="st-card">
                          <div class="st-label">Strategy</div>
                          <div class="st-val">{rep().title}</div>
                        </div>
                        <div class="st-card">
                          <div class="st-label">Net Profit</div>
                          <div class={`st-val ${rep().netPnl >= 0 ? 'pos' : 'neg'}`}>
                            {rep().netPnl >= 0 ? '+' : ''}
                            {rep().netPnl.toFixed(2)} USD
                          </div>
                        </div>
                        <div class="st-card">
                          <div class="st-label">Total Closed Trades</div>
                          <div class="st-val">{rep().totalTrades}</div>
                        </div>
                        <div class="st-card">
                          <div class="st-label">Percent Profitable</div>
                          <div class="st-val">{rep().winRate.toFixed(1)}%</div>
                        </div>
                        <div class="st-card">
                          <div class="st-label">Account Equity</div>
                          <div class="st-val">{rep().equity.toFixed(2)} USD</div>
                        </div>
                      </div>

                      <div class="st-trades-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Trade #</th>
                              <th>Side</th>
                              <th>Entry Time</th>
                              <th>Entry Price</th>
                              <th>Exit Price</th>
                              <th>Qty</th>
                              <th>Net P&L</th>
                            </tr>
                          </thead>
                          <tbody>
                            <For each={rep().trades.slice(0, 80)}>
                              {(tr, idx) => (
                                <tr>
                                  <td>#{rep().trades.length - idx()}</td>
                                  <td style={{ color: tr.side === 'long' ? 'var(--tv-up)' : 'var(--tv-down)', 'font-weight': '700' }}>
                                    {tr.side.toUpperCase()}
                                  </td>
                                  <td>{new Date(tr.entry.time).toISOString().slice(0, 16).replace('T', ' ')}</td>
                                  <td>{tr.entry.price.toFixed(2)}</td>
                                  <td>{tr.exit ? tr.exit.price.toFixed(2) : 'OPEN'}</td>
                                  <td>{tr.qty}</td>
                                  <td style={{ color: (tr.pnl ?? 0) >= 0 ? 'var(--tv-up)' : 'var(--tv-down)', 'font-weight': '600' }}>
                                    {tr.pnl != null ? `${tr.pnl >= 0 ? '+' : ''}${tr.pnl.toFixed(2)}` : 'Open'}
                                  </td>
                                </tr>
                              )}
                            </For>
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </Show>
              </div>
            </Show>
          </div>
        </Show>
      </section>
    </>
  );
};

export default BottomDockPanel;
