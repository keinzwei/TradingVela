import type { DrawingsDocument, DrawingTypeKey, SnapMode, StrategyTrade } from '@luxalgo/vela';

export type OpenBBProviderKey = 'yfinance' | 'cboe' | 'fmp' | 'polygon' | 'tiingo' | 'alpha_vantage';
export type OpenBBConsensusMode = 'median' | 'freshest' | 'priority';
export type LiveWsStatus = 'connected' | 'reconnecting' | 'fallback-http';

export interface OpenBBConfig {
  baseUrl: string;
  providers: OpenBBProviderKey[];
  consensusMode: OpenBBConsensusMode;
  /** Background consensus & calibration interval (ms) when Live WS is active (default 5000ms) */
  pollIntervalMs: number;
  autoStartLocal: boolean;
  enableDirectFallback: boolean;
  /** Layer 1 zero-API-key public WebSocket push (TradingView + Yahoo Finance), enabled by default */
  enablePublicWebSocket?: boolean;
}

export interface OpenBBSourceQuote {
  provider: string;
  price: number;
  open?: number;
  high?: number;
  low?: number;
  volume?: number;
  latencyMs: number;
  via: 'ws' | 'openbb' | 'direct';
  timestamp: number;
}

export interface OpenBBFeedTelemetry {
  ticker: string;
  mode: 'live-ws' | 'openbb-multi' | 'openbb-hybrid' | 'direct-fallback';
  wsStatus: LiveWsStatus;
  wsProviders: string[];
  wsTickCount: number;
  wsLastTickAt: number;
  consensusPrice: number | null;
  activeSources: OpenBBSourceQuote[];
  attemptedCount: number;
  spreadPct: number;
  updatedAt: number;
  openbbOnline: boolean;
}

export interface VisibleTimeRange {
  from: number;
  to: number;
}

export interface SymbolInfo {
  ticker: string;
  /** Full Vela symbol string, e.g. 'openbb:AAPL', 'openbb:XAUUSD', 'binance:BTCUSDT', 'hyperliquid:BTC' */
  velaSymbol: string;
  name?: string;
  shortName?: string;
  exchange?: string;
  market?: 'commodity' | 'forex' | 'stocks' | 'index' | 'crypto' | 'perp';
  pricePrecision?: number;
  volumePrecision?: number;
  priceCurrency?: string;
  type?: string;
  logo?: string;
}

export interface Period {
  multiplier: number;
  timespan: 'minute' | 'hour' | 'day' | 'week' | 'month';
  text: string;
  /** Canonical Vela timeframe string, e.g. '1', '5', '15', '60', '240', 'D', 'W', 'M' */
  velaTimeframe: string;
  favorite?: boolean;
}

export type ChartStyleType =
  | 'candles'
  | 'hollow_candles'
  | 'bars'
  | 'heikinashi'
  | 'line'
  | 'linemarkers'
  | 'stepline'
  | 'area'
  | 'baseline'
  | 'columns';

export type MultiLayoutMode = '1' | '2v' | '2h' | '3r' | '4';

export interface StatusBarReadout {
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
  change: number | null;
  changePercent: number | null;
  isUp: boolean;
  time: number | null;
}

export interface ActiveIndicatorItem {
  id: string;
  title: string;
  kind: 'native' | 'pine';
  nativeType?: string;
  source?: string;
  visible: boolean;
  hasInputs: boolean;
}

export interface ActiveDrawingItem {
  id: string;
  type: DrawingTypeKey;
  paneId?: string;
  locked?: boolean;
}

export interface StrategyReport {
  title: string;
  netPnl: number;
  openPnl: number;
  equity: number;
  position: number;
  totalTrades: number;
  winRate: number;
  profitFactor: number;
  trades: StrategyTrade[];
  updatedAt: number;
}

export interface PineScriptTemplate {
  id: string;
  name: string;
  category: 'overlay' | 'oscillator' | 'strategy';
  description: string;
  code: string;
}

export interface ChartTabState {
  id: string;
  symbol: SymbolInfo;
  period: Period;
  style: ChartStyleType;
  lastPrice?: number;
  changePercent?: number;
}

export interface DrawingToolbarState {
  activeTool: DrawingTypeKey | null;
  snapMode: SnapMode;
  stayMode: boolean;
  drawMode: 'measure' | 'eraser' | null;
  locked: boolean;
  visible: boolean;
}

export interface AlertItem {
  id: string;
  symbol: string;
  condition: 'crossing_up' | 'crossing_down';
  price: number;
  note: string;
  triggered: boolean;
  triggeredAt?: number;
  createdAt: number;
}

export interface PersistedIndicatorSpec {
  kind: 'native' | 'pine';
  nativeType?: string;
  inputs?: Record<string, string | number | boolean>;
  source?: string;
  visible: boolean;
}

export interface PersistedCellState {
  symbol: SymbolInfo;
  period: Period;
  style: ChartStyleType;
  scaleState: {
    logScale: boolean;
    scaleMode: 'price' | 'percent';
    autoScale: boolean;
    gridlines: boolean;
    currentPriceLine: boolean;
    countdown: boolean;
  };
  visibleRange?: VisibleTimeRange | null;
  rendererConfig?: Record<string, unknown> | null;
  drawings: DrawingsDocument | null;
  indicators: PersistedIndicatorSpec[];
}

export interface PersistedWorkspaceLayout {
  version: '1.2' | '1.3';
  schemaRevision: number;
  savedAt: number;
  theme: 'dark' | 'light';
  timezone: string;
  drawingBarVisible: boolean;
  layoutMode: MultiLayoutMode;
  activeCellIdx: number;
  syncCrosshair: boolean;
  syncSymbol: boolean;
  syncTimeframe: boolean;
  tabs: ChartTabState[];
  activeTabId: string;
  bottomDockOpen: boolean;
  bottomTab: 'pine' | 'strategy';
  pineCode: string;
  alerts: AlertItem[];
  cells: Record<number, PersistedCellState>;
  openbbConfig?: OpenBBConfig;
}
