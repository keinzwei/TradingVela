import type { DrawingsDocument, DrawingTypeKey, SnapMode, StrategyTrade } from '@luxalgo/vela';

export interface SymbolInfo {
  ticker: string;
  /** Full Vela symbol string, e.g. 'global:XAUUSD', 'binance:BTCUSDT', 'hyperliquid:BTC' */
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
  drawings: DrawingsDocument | null;
  indicators: PersistedIndicatorSpec[];
}

export interface PersistedWorkspaceLayout {
  version: '1.1';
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
}
