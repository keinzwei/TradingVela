import { Component, Show, createEffect, createSignal, onCleanup, onMount } from 'solid-js';
import type { DataWindowReadout, OHLCV, ReplayState } from '@luxalgo/vela';
import { Loading } from '../component';
import { VelaChartController } from '../engine/VelaChartController';
import { isAndroidHybridMode } from '../engine/androidHybridBridge';
import type {
  ActiveDrawingItem,
  ActiveIndicatorItem,
  ChartStyleType,
  DrawingToolbarState,
  Period,
  PersistedCellState,
  StatusBarReadout,
  StrategyReport,
  SymbolInfo,
} from '../types';

export interface VelaChartCellProps {
  cellIndex: number;
  isMultiGrid: boolean;
  isActive: boolean;
  initialSymbol: SymbolInfo;
  initialPeriod: Period;
  initialStyle: ChartStyleType;
  restoredState?: PersistedCellState;
  theme: 'dark' | 'light';
  timezone: string;
  onActivate: () => void;
  onSymbolTitleClick: () => void;
  onControllerReady: (ctrl: VelaChartController, index: number) => void;
  onControllerDestroy: (index: number) => void;
  onRestoreFinished?: (index: number) => void;
  onActiveStatePush: (payload: {
    indicators?: ActiveIndicatorItem[];
    drawings?: ActiveDrawingItem[];
    toolbar?: DrawingToolbarState;
    dataWindow?: DataWindowReadout | null;
    strategy?: StrategyReport;
    replay?: ReplayState;
  }) => void;
  onLiveBarTick?: (symbol: SymbolInfo, bar: OHLCV) => void;
  onCrosshairMoved?: (cellIndex: number, time: number | null, price?: number) => void;
  onAnyMutated?: () => void;
}

const fmtPrice = (val: number | null, prec = 2): string => {
  if (val == null || !Number.isFinite(val)) return '—';
  return val.toLocaleString(undefined, {
    minimumFractionDigits: prec,
    maximumFractionDigits: prec,
  });
};

const fmtVol = (val: number | null): string => {
  if (val == null || !Number.isFinite(val)) return '—';
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(2)}K`;
  return val.toFixed(0);
};

const VelaChartCell: Component<VelaChartCellProps> = (props) => {
  let canvasHostRef: HTMLDivElement | undefined;
  let controller: VelaChartController | null = null;

  const seedSym = props.restoredState?.symbol ?? props.initialSymbol;
  const seedPer = props.restoredState?.period ?? props.initialPeriod;
  const seedSty = props.restoredState?.style ?? props.initialStyle;

  const [symbol, setSymbol] = createSignal<SymbolInfo>(seedSym);
  const [period, setPeriod] = createSignal<Period>(seedPer);
  const [loading, setLoading] = createSignal(true);
  const [status, setStatus] = createSignal<StatusBarReadout>({
    open: null,
    high: null,
    low: null,
    close: null,
    volume: null,
    change: null,
    changePercent: null,
    isUp: true,
    time: null,
  });
  const [replayState, setReplayState] = createSignal<ReplayState>({
    active: false,
    playing: false,
    cursorTime: null,
    remaining: 0,
    nextTime: null,
    intervalMs: 800,
  });

  onMount(() => {
    if (!canvasHostRef) return;

    controller = new VelaChartController(
      canvasHostRef,
      {
        symbol: symbol(),
        period: period(),
        theme: props.theme,
        timezone: props.timezone,
        style: seedSty,
        visibleRange: props.restoredState?.visibleRange ?? null,
      },
      {
        onLoadState: setLoading,
        onStatusReadout: setStatus,
        onLiveBar: (bar) => props.onLiveBarTick?.(symbol(), bar),
        onCrosshairSync: (t, p) => props.onCrosshairMoved?.(props.cellIndex, t, p),
        onAnyStateMutated: () => props.onAnyMutated?.(),
        onDataWindow: (dw) => {
          if (props.isActive) props.onActiveStatePush({ dataWindow: dw });
        },
        onIndicatorsChange: (inds) => {
          if (props.isActive) props.onActiveStatePush({ indicators: inds });
        },
        onDrawingsChange: (drws) => {
          if (props.isActive) props.onActiveStatePush({ drawings: drws });
        },
        onDrawingToolbarChange: (tb) => {
          if (props.isActive) props.onActiveStatePush({ toolbar: tb });
        },
        onStrategyReport: (rep) => {
          if (props.isActive) props.onActiveStatePush({ strategy: rep });
        },
        onReplayChange: (st) => {
          setReplayState(st);
          if (props.isActive) props.onActiveStatePush({ replay: st });
        },
      },
    );

    (controller as unknown as { __syncCellMeta?: (s: SymbolInfo, p: Period) => void }).__syncCellMeta = (s, p) => {
      setSymbol(s);
      setPeriod(p);
    };

    props.onControllerReady(controller, props.cellIndex);

    // Restore persisted cell state (drawings, scale, indicators) cleanly with no default EMA Ribbon injection
    void controller.chart.ready().then(async () => {
      if (!controller) return;
      try {
        if (props.restoredState) {
          await controller.restoreCellState(props.restoredState);
        }
      } finally {
        props.onRestoreFinished?.(props.cellIndex);
      }
    });

    const resizeObserver = new ResizeObserver(() => controller?.resize());
    resizeObserver.observe(canvasHostRef);

    onCleanup(() => {
      resizeObserver.disconnect();
      props.onControllerDestroy(props.cellIndex);
      controller?.destroy();
      controller = null;
    });
  });

  createEffect(() => {
    controller?.setTheme(props.theme);
  });

  createEffect(() => {
    controller?.setTimezone(props.timezone);
  });

  const prec = () => symbol().pricePrecision ?? 2;
  const dirClass = () => (status().isUp ? 'up' : 'down');

  return (
    <div
      class={`tv-chart-cell ${props.isMultiGrid && props.isActive ? 'multi-active' : ''}`}
      onMouseDown={() => props.onActivate()}
    >
      <Show when={loading()}>
        <Loading />
      </Show>

      {/* TradingView Android Compact 2-Line Header (Matches TradingView Android Screenshot) */}
      <Show when={isAndroidHybridMode()}>
        <div class="tv-android-header">
          <div class="tv-ah-row1">
            <span class="tv-ah-title">{symbol().name ?? symbol().ticker}</span>
            <span class="tv-ah-sep">·</span>
            <span class="tv-ah-meta">{period().text}</span>
            <span class="tv-ah-sep">·</span>
            <span class="tv-ah-meta">{symbol().exchange ?? 'NASDAQ'}</span>
            <span class="tv-ah-ws-pill" title="Live WS Connected">
              <span class="tv-ah-ws-dot" />
            </span>
          </div>
          <Show when={status().close != null}>
            <div class="tv-ah-row2">
              <span class="tv-ah-lbl">Last:</span>
              <span class={`tv-ah-price ${dirClass()}`}>{fmtPrice(status().close, prec())}</span>
              <Show when={status().change != null}>
                <span class={`tv-ah-delta ${dirClass()}`}>
                  {(status().change ?? 0) >= 0 ? '+' : ''}{fmtPrice(status().change, prec())} ({(status().changePercent ?? 0) >= 0 ? '+' : ''}{(status().changePercent ?? 0).toFixed(2)}%)
                </span>
              </Show>
            </div>
          </Show>
        </div>
      </Show>

      {/* TradingView Desktop Top-Left OHLCV Status Line + Floating SELL/BUY Pill */}
      <Show when={!isAndroidHybridMode()}>
      <div class="tv-ohlcv-stack">
        <div class="tv-ohlcv-statusline">
          <button
            type="button"
            class="tv-sl-chip"
            onClick={(e) => {
              e.stopPropagation();
              props.onActivate();
              props.onSymbolTitleClick();
            }}
            title="Click to search symbol"
          >
            <span class="tv-sl-title">{symbol().name ?? symbol().ticker}</span>
            <span class="tv-sl-dot-sep">·</span>
            <span class="tv-sl-meta">{period().text}</span>
            <span class="tv-sl-dot-sep">·</span>
            <span class="tv-sl-meta">{symbol().exchange ?? 'LIVE · WS'}</span>
            <span class="tv-sl-live-dot" title="Live WS • 0ms Push Real-Time Feed Active" />
          </button>

          <Show when={status().close != null}>
            <div class="tv-sl-values">
              <span>
                <span class="lbl">O</span>
                <span class={`val ${dirClass()}`}>{fmtPrice(status().open, prec())}</span>
              </span>
              <span>
                <span class="lbl">H</span>
                <span class={`val ${dirClass()}`}>{fmtPrice(status().high, prec())}</span>
              </span>
              <span>
                <span class="lbl">L</span>
                <span class={`val ${dirClass()}`}>{fmtPrice(status().low, prec())}</span>
              </span>
              <span>
                <span class="lbl">C</span>
                <span class={`val ${dirClass()}`}>{fmtPrice(status().close, prec())}</span>
              </span>
              <Show when={status().change != null}>
                <span class={`val ${dirClass()}`}>
                  {(status().change ?? 0) >= 0 ? '+' : ''}
                  {fmtPrice(status().change, prec())} ({(status().changePercent ?? 0) >= 0 ? '+' : ''}
                  {(status().changePercent ?? 0).toFixed(2)}%)
                </span>
              </Show>
              <Show when={status().volume != null && (status().volume ?? 0) > 0}>
                <span>
                  <span class="lbl">Vol</span>
                  <span class={`val ${dirClass()}`}>{fmtVol(status().volume)}</span>
                </span>
              </Show>
            </div>
          </Show>
        </div>

        <Show when={status().close != null}>
          <div class="tv-floating-trade-row">
            <div class="tv-trade-pill sell" title="Live Bid / Reference Sell Price">
              <span class="tp-price">{fmtPrice(status().close, prec())}</span>
              <span class="tp-lbl">SELL</span>
            </div>
            <span class="tv-trade-spread">0.00</span>
            <div class="tv-trade-pill buy" title="Live Ask / Reference Buy Price">
              <span class="tp-price">{fmtPrice(status().close, prec())}</span>
              <span class="tp-lbl">BUY</span>
            </div>
          </div>
        </Show>
      </div>

      </Show>

      {/* TradingView Top-Right Price-Scale Currency Pill (Desktop only) */}
      <Show when={!isAndroidHybridMode() && symbol().priceCurrency}>
        <div class="tv-currency-badge">{symbol().priceCurrency}</div>
      </Show>

      {/* Floating TradingView Bar Replay Transport Controls */}
      <Show when={replayState().active}>
        <div class="tv-replay-bar" onMouseDown={(e) => e.stopPropagation()}>
          <span class="replay-pill">REPLAY ({replayState().remaining} bars left)</span>
          <button type="button" onClick={() => void controller?.pickReplayStartBar()} title="Click a bar on chart to jump to">
            ✂ Jump To
          </button>
          <button
            type="button"
            class="primary"
            onClick={() => {
              if (!controller) return;
              if (replayState().playing) controller.chart.replay.pause();
              else controller.chart.replay.play(600);
            }}
          >
            {replayState().playing ? '⏸ Pause' : '▶ Play'}
          </button>
          <button type="button" onClick={() => controller?.chart.replay.step()}>⏭ Step</button>
          <button type="button" onClick={() => controller?.chart.replay.play(250)}>2× Fast</button>
          <button type="button" onClick={() => controller?.chart.replay.stop()} style={{ color: 'var(--tv-down)' }}>
            ✕ Exit
          </button>
        </div>
      </Show>

      {/* Vela WebGL2 Native Chart Surface */}
      <div ref={canvasHostRef} class="tv-chart-cell-canvas" />
    </div>
  );
};

export default VelaChartCell;
