import { Component, For, Show, createSignal, onCleanup, onMount } from 'solid-js';
import type { ChartStyleType, MultiLayoutMode, Period, SymbolInfo } from '../types';

export interface PeriodBarProps {
  symbol: SymbolInfo;
  period: Period;
  periods: Period[];
  chartStyle: ChartStyleType;
  layoutMode: MultiLayoutMode;
  syncCrosshair: boolean;
  syncSymbol: boolean;
  syncTimeframe: boolean;
  activeIndicatorCount: number;
  alertCount: number;
  replayActive: boolean;
  drawingBarVisible: boolean;
  layoutSavedFlash: boolean;
  theme: 'dark' | 'light';
  onToggleDrawingBar: () => void;
  onSymbolClick: () => void;
  onCompareClick: () => void;
  onPeriodChange: (p: Period) => void;
  onChartStyleChange: (style: ChartStyleType) => void;
  onIndicatorClick: () => void;
  onApplyTemplate: (templateId: string) => void;
  onAlertClick: () => void;
  onReplayClick: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onLayoutChange: (mode: MultiLayoutMode) => void;
  onToggleSync: (kind: 'crosshair' | 'symbol' | 'timeframe') => void;
  onManualSaveLayout: () => void;
  onSettingClick: () => void;
  onScreenshotClick: () => void;
  onFullscreenClick: () => void;
  onOpenPineEditor: () => void;
}

export const CHART_STYLES: Array<{ key: ChartStyleType; label: string }> = [
  { key: 'candles', label: 'Candles' },
  { key: 'hollow_candles', label: 'Hollow Candles' },
  { key: 'bars', label: 'Bars (OHLC)' },
  { key: 'heikinashi', label: 'Heikin Ashi' },
  { key: 'line', label: 'Line' },
  { key: 'linemarkers', label: 'Line with Markers' },
  { key: 'stepline', label: 'Step Line' },
  { key: 'area', label: 'Area' },
  { key: 'baseline', label: 'Baseline' },
  { key: 'columns', label: 'Columns' },
];

const LAYOUT_MODES: Array<{ key: MultiLayoutMode; label: string }> = [
  { key: '1', label: 'Single Chart (1×1)' },
  { key: '2v', label: '2 Charts Vertical Split' },
  { key: '2h', label: '2 Charts Horizontal Split' },
  { key: '3r', label: '3 Charts (1 Main + 2 Right)' },
  { key: '4', label: '4 Charts Grid (2×2)' },
];

type DropdownMenuKey = 'tf' | 'style' | 'tpl' | 'layout' | null;

const PeriodBar: Component<PeriodBarProps> = (props) => {
  const [openMenu, setOpenMenu] = createSignal<DropdownMenuKey>(null);
  const [menuPos, setMenuPos] = createSignal<{ top: number; left: number }>({ top: 74, left: 100 });

  let tfBtnRef: HTMLButtonElement | undefined;
  let styleBtnRef: HTMLButtonElement | undefined;
  let tplBtnRef: HTMLButtonElement | undefined;
  let layoutBtnRef: HTMLButtonElement | undefined;

  onMount(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest?.('[data-topbar-dropdown]')) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    onCleanup(() => document.removeEventListener('pointerdown', onPointerDown));
  });

  const toggleDropdown = (key: Exclude<DropdownMenuKey, null>, btn: HTMLButtonElement | undefined, menuWidth = 220) => {
    if (openMenu() === key) {
      setOpenMenu(null);
      return;
    }
    if (btn) {
      const rect = btn.getBoundingClientRect();
      const clampedLeft = Math.max(6, Math.min(window.innerWidth - menuWidth - 8, rect.left));
      setMenuPos({ top: Math.round(rect.bottom + 4), left: Math.round(clampedLeft) });
    }
    setOpenMenu(key);
  };

  const favoritePeriods = () => props.periods.filter((p) => p.favorite);

  return (
    <div class="klinecharts-pro-period-bar">
      <div class="tv-topbar-left">
        {/* Toggle Left Drawing Toolbar */}
        <button
          type="button"
          class={`tv-tb-btn icon-only ${props.drawingBarVisible ? 'active' : ''}`}
          title="Toggle Drawing Toolbar"
          onClick={props.onToggleDrawingBar}
        >
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path d="M3 4h14v1.5H3V4Zm0 5.25h9v1.5H3v-1.5Zm0 5.25h14V16H3v-1.5Z" />
          </svg>
        </button>

        {/* TradingView Pill Symbol Search Trigger */}
        <button type="button" class="tv-tb-btn symbol-btn tv-symbol-pill" title="Symbol Search" onClick={props.onSymbolClick}>
          <span class="tv-pill-ticker">{props.symbol.shortName ?? props.symbol.ticker}</span>
          <svg class="tv-pill-icon" viewBox="0 0 18 18" fill="currentColor">
            <path d="M5 3h1.3v2.5H7.5v6H6.3V15H5v-3.5H3.8v-6H5V3Zm6.5 2h1.3v3H14v5h-1.2v2h-1.3v-2h-1.2V8h1.2V5Z" />
          </svg>
        </button>

        {/* Compare Symbol (+) */}
        <button type="button" class="tv-tb-btn icon-only" title="Compare or Add Symbol" onClick={props.onCompareClick}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="10" cy="10" r="7.2" />
            <path d="M10 6.5v7M6.5 10h7" stroke-linecap="round" />
          </svg>
        </button>

        <span class="tv-divider" />

        {/* Favorite Timeframe Chips */}
        <For each={favoritePeriods()}>
          {(p) => (
            <button
              type="button"
              class={`tv-tb-btn period-chip ${p.velaTimeframe === props.period.velaTimeframe ? 'selected' : ''}`}
              data-tf={p.text}
              onClick={() => props.onPeriodChange(p)}
            >
              {p.text}
            </button>
          )}
        </For>

        {/* All Timeframes Dropdown */}
        <div data-topbar-dropdown>
          <button
            ref={tfBtnRef}
            type="button"
            class={`tv-tb-btn icon-only ${openMenu() === 'tf' ? 'active' : ''}`}
            title="All Timeframes"
            onClick={() => toggleDropdown('tf', tfBtnRef, 200)}
          >
            <svg viewBox="0 0 16 16" fill="currentColor" style={{ width: '12px', height: '12px' }}>
              <path d="M3.5 6 8 10.5 12.5 6H3.5Z" />
            </svg>
          </button>
          <Show when={openMenu() === 'tf'}>
            <div
              class="tv-dropdown-menu"
              style={{ position: 'fixed', top: `${menuPos().top}px`, left: `${menuPos().left}px`, 'z-index': '9999' }}
            >
              <div class="tv-menu-section">Time Intervals</div>
              <For each={props.periods}>
                {(p) => (
                  <div
                    class={`tv-menu-item ${p.velaTimeframe === props.period.velaTimeframe ? 'selected' : ''}`}
                    onClick={() => {
                      props.onPeriodChange(p);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{p.text}</span>
                    <span class="tv-menu-shortcut">{p.timespan}</span>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </div>

        <span class="tv-divider" />

        {/* Bar Style / Chart Type Picker (Fixed position so overflow never clips!) */}
        <div data-topbar-dropdown>
          <button
            ref={styleBtnRef}
            type="button"
            class={`tv-tb-btn bar-style-btn ${openMenu() === 'style' ? 'active' : ''}`}
            title="Bar's Style (Candles, Bars, Line, Area, Heikin Ashi)"
            onClick={() => toggleDropdown('style', styleBtnRef, 215)}
          >
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path d="M6 3h1.4v3H9v7H7.4v4H6v-4H4.4V6H6V3Zm6.6 2H14v4h1.6v6H14v2h-1.4v-2H11V9h1.6V5Z" />
            </svg>
            <span class="lbl-collapse" style={{ 'font-size': '12px' }}>
              {CHART_STYLES.find((s) => s.key === props.chartStyle)?.label ?? 'Candles'}
            </span>
            <svg viewBox="0 0 16 16" fill="currentColor" style={{ width: '10px', height: '10px', opacity: '0.75' }}>
              <path d="M3.5 6 8 10.5 12.5 6H3.5Z" />
            </svg>
          </button>

          <Show when={openMenu() === 'style'}>
            <div
              class="tv-dropdown-menu"
              style={{ position: 'fixed', top: `${menuPos().top}px`, left: `${menuPos().left}px`, 'z-index': '9999' }}
            >
              <div class="tv-menu-section">Bar's Style (Vela WebGL2)</div>
              <For each={CHART_STYLES}>
                {(st) => (
                  <div
                    class={`tv-menu-item ${st.key === props.chartStyle ? 'selected' : ''}`}
                    onClick={() => {
                      props.onChartStyleChange(st.key);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{st.label}</span>
                    <Show when={st.key === props.chartStyle}>
                      <span class="tv-menu-shortcut">✓</span>
                    </Show>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </div>

        <span class="tv-divider" />

        {/* Indicators, Metrics & Strategies */}
        <button
          type="button"
          class="tv-tb-btn"
          title="Indicators, Metrics & Strategies (/)"
          onClick={props.onIndicatorClick}
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M3 15.5 7.2 9l3.3 4 4.2-7.5L17 9" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span class="lbl-collapse">Indicators</span>
          <Show when={props.activeIndicatorCount > 0}>
            <span class="tv-badge-count">{props.activeIndicatorCount}</span>
          </Show>
        </button>

        {/* Study Templates */}
        <div data-topbar-dropdown>
          <button
            ref={tplBtnRef}
            type="button"
            class={`tv-tb-btn ${openMenu() === 'tpl' ? 'active' : ''}`}
            title="Study Templates"
            onClick={() => toggleDropdown('tpl', tplBtnRef, 240)}
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4">
              <rect x="3" y="3" width="6" height="6" rx="1" />
              <rect x="11" y="3" width="6" height="6" rx="1" />
              <rect x="3" y="11" width="6" height="6" rx="1" />
              <rect x="11" y="11" width="6" height="6" rx="1" />
            </svg>
            <span class="lbl-collapse">Templates</span>
          </button>
          <Show when={openMenu() === 'tpl'}>
            <div
              class="tv-dropdown-menu"
              style={{ position: 'fixed', top: `${menuPos().top}px`, left: `${menuPos().left}px`, 'z-index': '9999' }}
            >
              <div class="tv-menu-section">Preset Study Templates</div>
              <div class="tv-menu-item" onClick={() => { props.onApplyTemplate('ema_ribbon_rsi'); setOpenMenu(null); }}>
                <span>Swing EMA Ribbon + RSI</span>
              </div>
              <div class="tv-menu-item" onClick={() => { props.onApplyTemplate('bb_macd'); setOpenMenu(null); }}>
                <span>Bollinger Squeeze + MACD</span>
              </div>
              <div class="tv-menu-item" onClick={() => { props.onApplyTemplate('vwap_vpvr'); setOpenMenu(null); }}>
                <span>Orderflow VWAP + Volume Profile</span>
              </div>
              <div class="tv-menu-item" onClick={() => { props.onApplyTemplate('clean'); setOpenMenu(null); }}>
                <span>Clean Price Action (No Indicators)</span>
              </div>
            </div>
          </Show>
        </div>

        <span class="tv-divider" />

        {/* Price Alerts */}
        <button type="button" class="tv-tb-btn" title="Create & Manage Price Alerts" onClick={props.onAlertClick}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="10" cy="10.5" r="6.5" />
            <path d="M10 7v3.8l2.5 1.5M4 4.5 6.5 3M16 4.5 13.5 3" stroke-linecap="round" />
          </svg>
          <span class="lbl-collapse">Alert</span>
          <Show when={props.alertCount > 0}>
            <span class="tv-badge-count">{props.alertCount}</span>
          </Show>
        </button>

        {/* Bar Replay */}
        <button
          type="button"
          class={`tv-tb-btn ${props.replayActive ? 'active' : ''}`}
          title="Bar Replay (Vela Engine)"
          onClick={props.onReplayClick}
        >
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path d="M10.2 5.2v9.6L4.4 10l5.8-4.8Zm5.4 0v9.6L9.8 10l5.8-4.8Z" />
          </svg>
          <span class="lbl-collapse">Replay</span>
        </button>

        <span class="tv-divider" />

        {/* Undo / Redo Drawings */}
        <button type="button" class="tv-tb-btn icon-only" title="Undo Drawing (Ctrl+Z)" onClick={props.onUndo}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M7.5 6 3.5 10l4 4" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M4 10h7.5a4.5 4.5 0 1 1 0 9H9" stroke-linecap="round" />
          </svg>
        </button>
        <button type="button" class="tv-tb-btn icon-only" title="Redo Drawing (Ctrl+Y)" onClick={props.onRedo}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="m12.5 6 4 4-4 4" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M16 10H8.5a4.5 4.5 0 1 0 0 9H11" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      {/* Right Side Cluster */}
      <div class="tv-topbar-right">
        {/* Multi-Chart Layout Selector */}
        <div data-topbar-dropdown>
          <button
            ref={layoutBtnRef}
            type="button"
            class={`tv-tb-btn ${openMenu() === 'layout' ? 'active' : ''}`}
            title="Select Multi-Chart Layout"
            onClick={() => toggleDropdown('layout', layoutBtnRef, 240)}
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3.5" width="14" height="13" rx="1.5" />
              <Show when={props.layoutMode !== '1'}>
                <path d="M10 3.5v13" />
              </Show>
              <Show when={props.layoutMode === '4' || props.layoutMode === '2h'}>
                <path d="M3 10h14" />
              </Show>
            </svg>
            <span style={{ 'font-size': '12px' }}>{props.layoutMode.toUpperCase()}</span>
          </button>

          <Show when={openMenu() === 'layout'}>
            <div
              class="tv-dropdown-menu"
              style={{ position: 'fixed', top: `${menuPos().top}px`, left: `${menuPos().left}px`, 'z-index': '9999' }}
            >
              <div class="tv-menu-section">Multi-Chart Grid</div>
              <For each={LAYOUT_MODES}>
                {(lm) => (
                  <div
                    class={`tv-menu-item ${lm.key === props.layoutMode ? 'selected' : ''}`}
                    onClick={() => {
                      props.onLayoutChange(lm.key);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{lm.label}</span>
                  </div>
                )}
              </For>
              <div class="tv-menu-sep" />
              <div class="tv-menu-section">Sync Across Charts</div>
              <div class="tv-menu-item" onClick={() => props.onToggleSync('crosshair')}>
                <span>Sync Crosshair</span>
                <span class="tv-menu-shortcut">{props.syncCrosshair ? 'ON ✓' : 'OFF'}</span>
              </div>
              <div class="tv-menu-item" onClick={() => props.onToggleSync('symbol')}>
                <span>Sync Symbol</span>
                <span class="tv-menu-shortcut">{props.syncSymbol ? 'ON ✓' : 'OFF'}</span>
              </div>
              <div class="tv-menu-item" onClick={() => props.onToggleSync('timeframe')}>
                <span>Sync Interval</span>
                <span class="tv-menu-shortcut">{props.syncTimeframe ? 'ON ✓' : 'OFF'}</span>
              </div>
            </div>
          </Show>
        </div>

        {/* Save Layout Indicator / Trigger */}
        <button
          type="button"
          class={`tv-tb-btn ${props.layoutSavedFlash ? 'active' : ''}`}
          title="Save Workspace Layout (Autosaves automatically on exit)"
          onClick={props.onManualSaveLayout}
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M5.5 15.5h9a3 3 0 0 0 .4-5.97A4.5 4.5 0 0 0 6.2 8.2 3.2 3.2 0 0 0 5.5 15.5Z" />
            <path d="m8 12 1.6 1.6L12.5 10.7" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span class="lbl-collapse" style={{ 'font-size': '11.5px' }}>
            {props.layoutSavedFlash ? 'Saved' : 'Save'}
          </span>
        </button>

        <span class="tv-divider" />

        {/* Chart Settings */}
        <button type="button" class="tv-tb-btn icon-only" title="Chart Properties & Settings" onClick={props.onSettingClick}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="10" cy="10" r="2.7" />
            <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" stroke-linecap="round" />
          </svg>
        </button>

        {/* Fullscreen */}
        <button type="button" class="tv-tb-btn icon-only" title="Fullscreen Mode (F11)" onClick={props.onFullscreenClick}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>

        {/* Camera Snapshot */}
        <button type="button" class="tv-tb-btn icon-only" title="Take a Snapshot (Alt+S)" onClick={props.onScreenshotClick}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M3 6.5h2.5L7 4.5h6l1.5 2H17a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 17 16.5H3A1.5 1.5 0 0 1 1.5 15V8A1.5 1.5 0 0 1 3 6.5Z" />
            <circle cx="10" cy="11.2" r="2.8" />
          </svg>
        </button>

        {/* PineTS Editor Quick Launch CTA */}
        <button type="button" class="tv-tb-btn primary-cta" title="Open Pine Script® v5/v6 Editor" onClick={props.onOpenPineEditor}>
          <span>PineTS</span>
        </button>
      </div>
    </div>
  );
};

export default PeriodBar;
