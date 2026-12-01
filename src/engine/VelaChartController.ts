import {
  Vela,
  createTheme,
  type DataWindowReadout,
  type DrawingTypeKey,
  type IndicatorHandle,
  type NativeIndicatorInfo,
  type OHLCV,
  type ReplayState,
  type SnapMode,
  type VisibleRangePreset,
} from '@luxalgo/vela';
import { HyperliquidProvider } from '@luxalgo/vela/providers/hyperliquid';
import { PineEngine, PineWorkerEngine } from '@luxalgo/vela-pinets';
import { BINANCE_CURATED_SYMBOLS, BinanceVisionProvider } from './providers/BinanceVisionProvider';
import {
  DEFAULT_AAPL_SYMBOL,
  OPENBB_GLOBAL_INSTRUMENTS,
  OpenBBMultiSourceProvider,
} from './providers/OpenBBMultiSourceProvider';
import type {
  ActiveDrawingItem,
  ActiveIndicatorItem,
  ChartStyleType,
  DrawingToolbarState,
  Period,
  PersistedCellState,
  PersistedIndicatorSpec,
  StatusBarReadout,
  StrategyReport,
  SymbolInfo,
  VisibleTimeRange,
} from '../types';

export const TV_DARK_VELA_THEME = createTheme({
  base: 'dark',
  accent: '#2962ff',
  radius: 'sm',
  font: "-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif",
  colors: {
    background: '#0f1218',
    text: '#d1d4dc',
    grid: '#181c26',
    border: '#232836',
    up: '#089981',
    down: '#f23645',
  },
});

export const TV_LIGHT_VELA_THEME = createTheme({
  base: 'light',
  accent: '#2962ff',
  radius: 'sm',
  font: "-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif",
  colors: {
    background: '#ffffff',
    text: '#131722',
    grid: '#f0f3fa',
    border: '#e0e3eb',
    up: '#089981',
    down: '#f23645',
  },
});

export const DEFAULT_PERIODS: Period[] = [
  { multiplier: 1, timespan: 'minute', text: '1m', velaTimeframe: '1', favorite: true },
  { multiplier: 3, timespan: 'minute', text: '3m', velaTimeframe: '3', favorite: false },
  { multiplier: 5, timespan: 'minute', text: '5m', velaTimeframe: '5', favorite: true },
  { multiplier: 15, timespan: 'minute', text: '15m', velaTimeframe: '15', favorite: true },
  { multiplier: 30, timespan: 'minute', text: '30m', velaTimeframe: '30', favorite: false },
  { multiplier: 1, timespan: 'hour', text: '1H', velaTimeframe: '60', favorite: true },
  { multiplier: 2, timespan: 'hour', text: '2H', velaTimeframe: '120', favorite: false },
  { multiplier: 4, timespan: 'hour', text: '4H', velaTimeframe: '240', favorite: true },
  { multiplier: 1, timespan: 'day', text: '1D', velaTimeframe: 'D', favorite: true },
  { multiplier: 1, timespan: 'week', text: '1W', velaTimeframe: 'W', favorite: true },
  { multiplier: 1, timespan: 'month', text: '1M', velaTimeframe: 'M', favorite: true },
];

export const DEFAULT_SYMBOL: SymbolInfo = DEFAULT_AAPL_SYMBOL;
export const DEFAULT_PERIOD: Period = DEFAULT_PERIODS.find((p) => p.velaTimeframe === 'D')!;

export const HYPERLIQUID_CURATED_SYMBOLS: SymbolInfo[] = [
  { ticker: 'BTC', velaSymbol: 'hyperliquid:BTC', shortName: 'BTC-PERP', name: 'Bitcoin Perpetual', exchange: 'HYPERLIQUID', market: 'perp', pricePrecision: 1, volumePrecision: 3, priceCurrency: 'USDC' },
  { ticker: 'ETH', velaSymbol: 'hyperliquid:ETH', shortName: 'ETH-PERP', name: 'Ethereum Perpetual', exchange: 'HYPERLIQUID', market: 'perp', pricePrecision: 2, volumePrecision: 3, priceCurrency: 'USDC' },
  { ticker: 'SOL', velaSymbol: 'hyperliquid:SOL', shortName: 'SOL-PERP', name: 'Solana Perpetual', exchange: 'HYPERLIQUID', market: 'perp', pricePrecision: 3, volumePrecision: 2, priceCurrency: 'USDC' },
  { ticker: 'HYPE', velaSymbol: 'hyperliquid:HYPE', shortName: 'HYPE-PERP', name: 'Hyperliquid Perpetual', exchange: 'HYPERLIQUID', market: 'perp', pricePrecision: 3, volumePrecision: 1, priceCurrency: 'USDC' },
  { ticker: 'PAXG', velaSymbol: 'hyperliquid:PAXG', shortName: 'PAXG-PERP', name: 'PAX Gold Perpetual', exchange: 'HYPERLIQUID', market: 'perp', pricePrecision: 2, volumePrecision: 2, priceCurrency: 'USDC' },
];

export const ALL_CURATED_SYMBOLS: SymbolInfo[] = [
  ...OPENBB_GLOBAL_INSTRUMENTS.map((s) => s.info),
  ...BINANCE_CURATED_SYMBOLS,
  ...HYPERLIQUID_CURATED_SYMBOLS,
];

// Shared singleton data providers across cells
export const sharedOpenBBProvider = new OpenBBMultiSourceProvider();
const sharedBinanceProvider = new BinanceVisionProvider();
const sharedHyperliquidProvider = new HyperliquidProvider();

export interface VelaControllerCallbacks {
  onStatusReadout?: (readout: StatusBarReadout) => void;
  onDataWindow?: (readout: DataWindowReadout | null) => void;
  onIndicatorsChange?: (items: ActiveIndicatorItem[]) => void;
  onDrawingsChange?: (items: ActiveDrawingItem[]) => void;
  onDrawingToolbarChange?: (state: DrawingToolbarState) => void;
  onStrategyReport?: (report: StrategyReport) => void;
  onReplayChange?: (state: ReplayState) => void;
  onLiveBar?: (bar: OHLCV) => void;
  onLoadState?: (loading: boolean) => void;
  onCrosshairSync?: (time: number | null, price?: number) => void;
  onAnyStateMutated?: () => void;
}

export class VelaChartController {
  readonly chart: Vela;
  private disposers: Array<() => void> = [];
  private latestBar: OHLCV | null = null;
  private prevBarClose: number | null = null;
  private currentSymbol: SymbolInfo;
  private currentPeriod: Period;
  private currentStyle: ChartStyleType = 'candles';
  private allDrawingsLocked = false;
  private drawingsVisible = true;
  private lastPineHandle: IndicatorHandle | null = null;
  private lastVisibleRange: VisibleTimeRange | null = null;

  constructor(
    container: HTMLElement,
    initial: {
      symbol: SymbolInfo;
      period: Period;
      theme: 'dark' | 'light';
      timezone?: string;
      style?: ChartStyleType;
      visibleRange?: VisibleTimeRange | null;
    },
    private readonly callbacks: VelaControllerCallbacks = {},
  ) {
    this.currentSymbol = initial.symbol;
    this.currentPeriod = initial.period;
    this.currentStyle = initial.style ?? 'candles';
    if (initial.visibleRange && Number.isFinite(initial.visibleRange.from) && Number.isFinite(initial.visibleRange.to)) {
      this.lastVisibleRange = { from: initial.visibleRange.from, to: initial.visibleRange.to };
    }
    const velaPriceStyle = this.currentStyle === 'hollow_candles' ? 'candles' : this.currentStyle;

    this.chart = new Vela(container, {
      symbol: initial.symbol.velaSymbol,
      timeframe: initial.period.velaTimeframe,
      bars: 500,
      live: true,
      ...(this.lastVisibleRange ? { visibleRange: this.lastVisibleRange } : {}),
      theme: initial.theme === 'dark' ? TV_DARK_VELA_THEME : TV_LIGHT_VELA_THEME,
      priceStyle: velaPriceStyle,
      upColor: '#089981',
      downColor: '#f23645',
      currentPriceLine: true,
      // v1.2 Bug #1 Fix: Do not auto-mount Volume indicator on chart startup
      volume: false,
      drawings: {
        toolbar: false,
        clearOnSymbolChange: false,
      },
      animations: {
        zoom: true,
        pan: true,
        autoscale: true,
        liveBar: true,
        intro: { style: 'grow', duration: 320 },
      },
    });

    try {
      this.chart.registerEngine(
        'pine',
        new PineWorkerEngine({
          defaultProps: { initial_capital: 10_000 },
          props: 'strategy',
        }),
      );
    } catch {
      this.chart.registerEngine(
        'pine',
        new PineEngine({
          defaultProps: { initial_capital: 10_000 },
          props: 'strategy',
        }),
      );
    }

    // Register OpenBB Multi-Source provider (also aliased as 'global' for v1.1 saved layout compatibility)
    this.chart.data.registerProvider('openbb', sharedOpenBBProvider);
    this.chart.data.registerProvider('global', sharedOpenBBProvider);
    this.chart.data.registerProvider('binance', sharedBinanceProvider);
    this.chart.data.registerProvider('hyperliquid', sharedHyperliquidProvider);

    if (initial.timezone) {
      this.chart.renderer.set('timezone', initial.timezone);
    }

    if (this.currentStyle === 'hollow_candles') {
      this.chart.renderer.applyConfig({
        candles: { bodyVisible: false, borderVisible: true },
      });
    }

    this.chart.renderer.set({
      countdown: true,
      indicatorValueLabels: true,
      priceLabel: true,
    });

    this.bindEvents();
  }

  private bindEvents(): void {
    const pushIndicators = () => {
      const list: ActiveIndicatorItem[] = this.chart.indicators().map((h) => ({
        id: h.id,
        title: h.title || h.nativeType || 'Indicator',
        kind: h.nativeType ? 'native' : 'pine',
        nativeType: h.nativeType,
        source: h.source,
        visible: h.visible,
        hasInputs: (h.inputs?.length ?? 0) > 0 || (h.props?.length ?? 0) > 0,
      }));
      this.callbacks.onIndicatorsChange?.(list);
      this.callbacks.onAnyStateMutated?.();
    };

    const pushDrawings = () => {
      const all = this.chart.drawings.all().map((d) => ({
        id: d.id,
        type: d.type,
        paneId: d.paneId,
        locked: d.locked,
      }));
      this.callbacks.onDrawingsChange?.(all);
      this.callbacks.onAnyStateMutated?.();
    };

    const pushToolbarState = () => {
      this.callbacks.onDrawingToolbarChange?.({
        activeTool: this.chart.drawings.getTool(),
        snapMode: this.chart.drawings.getSnapMode(),
        stayMode: this.chart.drawings.getStayMode(),
        drawMode: this.chart.drawings.getMode(),
        locked: this.allDrawingsLocked,
        visible: this.drawingsVisible,
      });
    };

    const emitRestingStatus = () => {
      if (!this.latestBar) return;
      const b = this.latestBar;
      const refClose = (this.chart.renderer.get('previousClose') as number | null) ?? this.prevBarClose ?? b.open;
      const chg = b.close - refClose;
      const pct = refClose !== 0 ? (chg / refClose) * 100 : 0;
      this.callbacks.onStatusReadout?.({
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume ?? null,
        change: chg,
        changePercent: pct,
        isUp: b.close >= b.open,
        time: b.time,
      });
    };

    this.disposers.push(
      this.chart.on('load:start', () => {
        this.callbacks.onLoadState?.(true);
      }),
      this.chart.on('load:end', () => {
        this.callbacks.onLoadState?.(false);
        this.callbacks.onDataWindow?.(this.chart.renderer.dataWindowReadout());
      }),
      this.chart.on('ready', () => {
        this.callbacks.onLoadState?.(false);
        pushToolbarState();
        this.callbacks.onDataWindow?.(this.chart.renderer.dataWindowReadout());
      }),
      this.chart.on('bar', (bar) => {
        if (this.latestBar && this.latestBar.time < bar.time) {
          this.prevBarClose = this.latestBar.close;
        }
        this.latestBar = bar;
        this.callbacks.onLiveBar?.(bar);
        emitRestingStatus();
      }),
      this.chart.renderer.onCrosshairMove((ev) => {
        this.callbacks.onDataWindow?.(this.chart.renderer.dataWindowReadout());
        this.callbacks.onCrosshairSync?.(ev.time ?? null, ev.price ?? undefined);

        if (ev.ohlc) {
          const o = ev.ohlc.open;
          const h = ev.ohlc.high;
          const l = ev.ohlc.low;
          const c = ev.ohlc.close;
          const refClose = (this.chart.renderer.get('previousClose') as number | null) ?? o;
          const chg = c - refClose;
          const pct = refClose !== 0 ? (chg / refClose) * 100 : 0;
          this.callbacks.onStatusReadout?.({
            open: o,
            high: h,
            low: l,
            close: c,
            volume: ev.ohlc.volume ?? null,
            change: chg,
            changePercent: pct,
            isUp: c >= o,
            time: ev.time ?? null,
          });
        } else {
          emitRestingStatus();
        }
      }),
      this.chart.on('viewport:changed', (range: { from?: number; to?: number } | null) => {
        if (range && Number.isFinite(range.from) && Number.isFinite(range.to) && (range.to as number) > (range.from as number)) {
          this.lastVisibleRange = { from: range.from as number, to: range.to as number };
          this.callbacks.onAnyStateMutated?.();
        }
      }),
      this.chart.on('indicator:added', pushIndicators),
      this.chart.on('indicator:removed', pushIndicators),
      this.chart.on('indicator:visibility', pushIndicators),
      this.chart.on('indicator:inputs', pushIndicators),
      this.chart.on('drawing:created', pushDrawings),
      this.chart.on('drawing:edited', pushDrawings),
      this.chart.on('drawing:removed', pushDrawings),
      this.chart.on('drawing:history', pushDrawings),
      this.chart.on('drawing:tool', pushToolbarState),
      this.chart.on('drawing:snap', pushToolbarState),
      this.chart.on('drawing:stay', pushToolbarState),
      this.chart.on('drawing:mode', pushToolbarState),
      this.chart.on('replay:start', () => this.callbacks.onReplayChange?.(this.chart.replay.state)),
      this.chart.on('replay:step', () => this.callbacks.onReplayChange?.(this.chart.replay.state)),
      this.chart.on('replay:play', () => this.callbacks.onReplayChange?.(this.chart.replay.state)),
      this.chart.on('replay:pause', () => this.callbacks.onReplayChange?.(this.chart.replay.state)),
      this.chart.on('replay:end', () => this.callbacks.onReplayChange?.(this.chart.replay.state)),
      this.chart.on('script:run', async (run) => {
        if (run.kind === 'strategy' && run.strategy) {
          const trades = await run.trades();
          const closed = trades.filter((t) => t.exit != null);
          const wins = closed.filter((t) => (t.pnl ?? 0) > 0);
          const grossProfit = closed.reduce((acc, t) => acc + Math.max(0, t.pnl ?? 0), 0);
          const grossLoss = Math.abs(closed.reduce((acc, t) => acc + Math.min(0, t.pnl ?? 0), 0));
          this.callbacks.onStrategyReport?.({
            title: run.title || 'Pine Strategy',
            netPnl: run.strategy.netPnl ?? 0,
            openPnl: run.strategy.openPnl ?? 0,
            equity: run.strategy.equity ?? 10000,
            position: run.strategy.position ?? 0,
            totalTrades: closed.length,
            winRate: closed.length > 0 ? (wins.length / closed.length) * 100 : 0,
            profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 0,
            trades: [...trades].reverse(),
            updatedAt: Date.now(),
          });
        }
      }),
    );
  }

  getSymbol(): SymbolInfo {
    return this.currentSymbol;
  }

  getPeriod(): Period {
    return this.currentPeriod;
  }

  getChartStyle(): ChartStyleType {
    return this.currentStyle;
  }

  async setMarket(symbol: SymbolInfo, period: Period): Promise<void> {
    this.currentSymbol = symbol;
    this.currentPeriod = period;
    this.latestBar = null;
    this.prevBarClose = null;
    this.callbacks.onAnyStateMutated?.();
    await this.chart.setMarket({
      symbol: symbol.velaSymbol,
      timeframe: period.velaTimeframe,
      bars: 500,
    });
  }

  async reloadMarket(): Promise<void> {
    await this.setMarket(this.currentSymbol, this.currentPeriod);
  }

  setTheme(theme: 'dark' | 'light'): void {
    this.chart.setTheme(theme === 'dark' ? TV_DARK_VELA_THEME : TV_LIGHT_VELA_THEME);
  }

  setTimezone(tz: string): void {
    this.chart.renderer.set('timezone', tz);
  }

  setChartStyle(style: ChartStyleType): void {
    this.currentStyle = style;
    if (style === 'hollow_candles') {
      this.chart.renderer.set('priceStyle', 'candles');
      this.chart.renderer.applyConfig({
        candles: { bodyVisible: false, borderVisible: true },
      });
    } else {
      if (style === 'candles') {
        this.chart.renderer.applyConfig({
          candles: { bodyVisible: true, borderVisible: true },
        });
      }
      this.chart.renderer.set('priceStyle', style);
    }
    this.callbacks.onAnyStateMutated?.();
  }

  setVisibleRangePreset(preset: VisibleRangePreset): void {
    this.chart.setVisibleRangePreset(preset);
  }

  // ── Drawing Controls ─────────────────────────────────────────────────────

  setDrawingTool(tool: DrawingTypeKey | null): void {
    this.chart.drawings.setTool(tool);
    this.chart.renderer.focus();
  }

  setSnapMode(mode: SnapMode): void {
    this.chart.drawings.setSnapMode(mode);
  }

  toggleStayMode(): boolean {
    const next = !this.chart.drawings.getStayMode();
    this.chart.drawings.setStayMode(next);
    return next;
  }

  setDrawMode(mode: 'measure' | 'eraser' | null): void {
    const current = this.chart.drawings.getMode();
    this.chart.drawings.setMode(current === mode ? null : mode);
  }

  toggleLockAllDrawings(): boolean {
    this.allDrawingsLocked = !this.allDrawingsLocked;
    for (const d of this.chart.drawings.all()) {
      this.chart.drawings.lock(d.id, this.allDrawingsLocked);
    }
    this.callbacks.onDrawingToolbarChange?.({
      activeTool: this.chart.drawings.getTool(),
      snapMode: this.chart.drawings.getSnapMode(),
      stayMode: this.chart.drawings.getStayMode(),
      drawMode: this.chart.drawings.getMode(),
      locked: this.allDrawingsLocked,
      visible: this.drawingsVisible,
    });
    return this.allDrawingsLocked;
  }

  toggleDrawingsVisibility(): boolean {
    this.drawingsVisible = !this.drawingsVisible;
    for (const d of this.chart.drawings.all()) {
      this.chart.drawings.show(d.id, this.drawingsVisible);
    }
    this.callbacks.onDrawingToolbarChange?.({
      activeTool: this.chart.drawings.getTool(),
      snapMode: this.chart.drawings.getSnapMode(),
      stayMode: this.chart.drawings.getStayMode(),
      drawMode: this.chart.drawings.getMode(),
      locked: this.allDrawingsLocked,
      visible: this.drawingsVisible,
    });
    return this.drawingsVisible;
  }

  clearAllDrawings(): void {
    this.chart.drawings.clear();
  }

  clearAllIndicators(): void {
    for (const h of this.chart.indicators()) {
      try {
        h.remove();
      } catch {
        // Ignore individual remove error
      }
    }
  }

  removeDrawing(id: string): void {
    this.chart.drawings.remove(id);
  }

  undoDrawing(): void {
    this.chart.drawings.undo();
  }

  redoDrawing(): void {
    this.chart.drawings.redo();
  }

  // ── Native & PineTS Indicators ───────────────────────────────────────────

  async getAvailableNativeStudies(): Promise<NativeIndicatorInfo[]> {
    return this.chart.availableNativeIndicators();
  }

  addNativeStudy(type: string, inputs?: Record<string, string | number | boolean>): IndicatorHandle {
    return this.chart.addNativeIndicator(type, inputs ? { inputs } : undefined);
  }

  async runPineScript(source: string): Promise<{ ok: boolean; title?: string; error?: string; handle?: IndicatorHandle }> {
    const res = await this.chart.runIndicator(source);
    if (res.ok && res.handle) {
      this.lastPineHandle = res.handle;
      return { ok: true, title: res.handle.title, handle: res.handle };
    }
    return { ok: false, error: res.error?.message ?? 'Pine Script execution failed' };
  }

  async updateLastPineScript(source: string): Promise<{ ok: boolean; title?: string; error?: string }> {
    const liveHandles = this.chart.indicators();
    if (this.lastPineHandle && liveHandles.some((h) => h.id === this.lastPineHandle!.id)) {
      const updated = await this.lastPineHandle.updateCode(source);
      if (updated.ok) {
        return { ok: true, title: this.lastPineHandle.title };
      }
      return { ok: false, error: updated.error?.message ?? 'Failed to update Pine Script' };
    }
    return this.runPineScript(source);
  }

  getIndicatorHandle(id: string): IndicatorHandle | undefined {
    return this.chart.indicators().find((h) => h.id === id);
  }

  toggleIndicatorVisibility(id: string): void {
    const h = this.getIndicatorHandle(id);
    if (h) h.setVisible(!h.visible);
  }

  removeIndicator(id: string): void {
    const h = this.getIndicatorHandle(id);
    if (h) h.remove();
  }

  // ── Workspace Layout Autosave Snapshot & Restore ─────────────────────────

  exportCellState(): PersistedCellState {
    const indicators: PersistedIndicatorSpec[] = [];
    for (const h of this.chart.indicators()) {
      const savedInputs: Record<string, string | number | boolean> = {};
      if (Array.isArray(h.inputs)) {
        for (const inp of h.inputs) {
          if (inp && typeof inp.id === 'string' && (typeof inp.value === 'string' || typeof inp.value === 'number' || typeof inp.value === 'boolean')) {
            savedInputs[inp.id] = inp.value;
          }
        }
      }

      if (h.nativeType) {
        indicators.push({
          kind: 'native',
          nativeType: h.nativeType,
          inputs: Object.keys(savedInputs).length > 0 ? savedInputs : undefined,
          visible: h.visible,
        });
      } else if (h.source) {
        indicators.push({
          kind: 'pine',
          source: h.source,
          visible: h.visible,
        });
      }
    }

    let drawingsJson: PersistedCellState['drawings'] = null;
    try {
      drawingsJson = this.chart.drawings.toJSON() ?? null;
    } catch {
      drawingsJson = null;
    }

    let visibleRange: VisibleTimeRange | null = this.lastVisibleRange;
    try {
      const liveRange = this.chart.getVisibleRange?.();
      if (liveRange && Number.isFinite(liveRange.from) && Number.isFinite(liveRange.to) && liveRange.to > liveRange.from) {
        visibleRange = { from: liveRange.from, to: liveRange.to };
        this.lastVisibleRange = visibleRange;
      }
    } catch {
      // Keep cached lastVisibleRange
    }

    let rendererConfig: Record<string, unknown> | null = null;
    try {
      const cfg = this.chart.renderer.getConfig?.();
      if (cfg && typeof cfg === 'object') {
        rendererConfig = cfg as Record<string, unknown>;
      }
    } catch {
      rendererConfig = null;
    }

    return {
      symbol: this.currentSymbol,
      period: this.currentPeriod,
      style: this.currentStyle,
      scaleState: this.getScaleState(),
      visibleRange,
      rendererConfig,
      drawings: drawingsJson,
      indicators,
    };
  }

  private applySavedVisibleRange(range: VisibleTimeRange | null | undefined): void {
    if (!range || !Number.isFinite(range.from) || !Number.isFinite(range.to) || range.to <= range.from) {
      return;
    }
    this.lastVisibleRange = { from: range.from, to: range.to };
    try {
      this.chart.setVisibleRange({ from: range.from, to: range.to });
    } catch {
      // Ignore if chart is not ready yet
    }
  }

  async restoreCellState(saved: PersistedCellState): Promise<void> {
    if (saved.rendererConfig) {
      try {
        this.chart.renderer.applyConfig?.(saved.rendererConfig as never);
      } catch {
        // Ignore incompatible renderer config
      }
    }
    if (saved.scaleState) {
      this.setScaleOptions(saved.scaleState);
    }
    if (saved.style) {
      this.setChartStyle(saved.style);
    }
    if (saved.drawings) {
      try {
        this.chart.drawings.fromJSON(saved.drawings);
      } catch (err) {
        console.warn('[TradingVela] Failed to restore drawings JSON:', err);
      }
    }
    for (const ind of saved.indicators ?? []) {
      try {
        if (ind.kind === 'native' && ind.nativeType) {
          const h = this.addNativeStudy(ind.nativeType, ind.inputs);
          if (!ind.visible) h.setVisible(false);
        } else if (ind.kind === 'pine' && ind.source) {
          const res = await this.runPineScript(ind.source);
          if (res.ok && res.handle && !ind.visible) {
            res.handle.setVisible(false);
          }
        }
      } catch (err) {
        console.warn('[TradingVela] Failed to restore indicator:', ind, err);
      }
    }

    // Restore exact zoom & pan viewport after bars & history settle so auto-fit never overrides it
    if (saved.visibleRange) {
      this.applySavedVisibleRange(saved.visibleRange);
      try {
        await this.chart.historyComplete?.();
      } catch {
        // Ignore
      }
      this.applySavedVisibleRange(saved.visibleRange);
      requestAnimationFrame(() => {
        this.applySavedVisibleRange(saved.visibleRange);
      });
      setTimeout(() => {
        this.applySavedVisibleRange(saved.visibleRange);
      }, 380);
    }
  }

  // ── Bar Replay ───────────────────────────────────────────────────────────

  async startReplayFromRatio(ratio = 0.75): Promise<void> {
    const bounds = this.chart.replay.bounds;
    if (!bounds) return;
    const targetTime = Math.floor(bounds.first + (bounds.last - bounds.first) * ratio);
    await this.chart.replay.start({ from: targetTime });
  }

  async pickReplayStartBar(): Promise<void> {
    this.chart.renderer.set({
      crosshairOverride: {
        horizontal: false,
        color: '#2962ff',
        width: 2,
        shadeRight: { color: 'rgba(19, 23, 34, 0.68)' },
      },
      drawingsInteractive: false,
    });

    return new Promise((resolve) => {
      const off = this.chart.renderer.onClick(async ({ time }) => {
        if (time == null) return;
        off();
        this.chart.renderer.set({ crosshairOverride: null, drawingsInteractive: true });
        await this.chart.replay.start({ from: time });
        resolve();
      });
    });
  }

  // ── Renderer Cosmetics & Snapshots ───────────────────────────────────────

  setScaleOptions(opts: { logScale?: boolean; scaleMode?: 'price' | 'percent'; autoScale?: boolean; gridlines?: boolean; currentPriceLine?: boolean; countdown?: boolean }): void {
    this.chart.renderer.set(opts);
    this.callbacks.onAnyStateMutated?.();
  }

  getScaleState(): { logScale: boolean; scaleMode: 'price' | 'percent'; autoScale: boolean; gridlines: boolean; currentPriceLine: boolean; countdown: boolean } {
    return {
      logScale: Boolean(this.chart.renderer.get('logScale')),
      scaleMode: (this.chart.renderer.get('scaleMode') as 'price' | 'percent') ?? 'price',
      autoScale: this.chart.renderer.get('autoScale') !== false,
      gridlines: this.chart.renderer.get('gridlines') !== false,
      currentPriceLine: this.chart.renderer.get('currentPriceLine') !== false,
      countdown: this.chart.renderer.get('countdown') !== false,
    };
  }

  takeScreenshot(): string | null {
    return this.chart.renderer.screenshot();
  }

  resize(): void {
    this.chart.resize();
  }

  destroy(): void {
    for (const off of this.disposers) {
      try {
        off();
      } catch {
        // Ignore cleanup error
      }
    }
    this.disposers = [];
    this.chart.destroy();
  }
}
