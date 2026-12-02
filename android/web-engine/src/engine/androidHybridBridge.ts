export interface AndroidBridgeHandlers {
  setSymbol: (ticker: string) => void;
  compareSymbol: (ticker: string) => void;
  setTimeframe: (velaTimeframe: string) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setChartStyle: (style: string) => void;
  setDrawingTool: (tool: string | null) => void;
  undoDrawing: () => void;
  redoDrawing: () => void;
  clearAllDrawings: () => void;
  toggleReplay: () => void;
  addNativeStudy: (studyCode: string) => void;
  runPineScript: (code: string) => void;
  toggleIndicatorVisibility: (id: string) => void;
  removeIndicator: (id: string) => void;
  removeDrawing: (id: string) => void;
  toggleScaleOption: (key: string) => void;
  takeScreenshot: () => void;
  setOpenBBUrl: (url: string) => void;
  saveLayoutNow: () => void;
  resetLayout: () => void;
  setLayoutMode: (mode: string) => void;
  applyTemplate: (tplId: string) => void;
  openPineFile: () => void;
}

declare global {
  interface Window {
    __TRADINGVELA_ANDROID_HYBRID__?: boolean;
    __TRADINGVELA_INITIAL_THEME__?: 'light' | 'dark';
    tradingVelaMobileBridge?: AndroidBridgeHandlers;
    TradingVelaAndroidNative?: {
      onChartStateChanged?: (stateJson: string) => void;
    };
  }
}

export function isAndroidHybridMode(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.__TRADINGVELA_ANDROID_HYBRID__) return true;
  if (document.documentElement.getAttribute('data-platform') === 'android') return true;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('mobile') === 'android';
  } catch {
    return false;
  }
}

export function getAndroidInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  if (window.__TRADINGVELA_INITIAL_THEME__ === 'dark') return 'dark';
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('theme') === 'dark') return 'dark';
  } catch {
    // Default light
  }
  return 'light';
}

export function registerAndroidMobileBridge(handlers: AndroidBridgeHandlers): void {
  if (typeof window === 'undefined') return;
  window.tradingVelaMobileBridge = handlers;
}

export function pushStateToAndroidNative(payload: Record<string, unknown>): void {
  try {
    const native = window.TradingVelaAndroidNative;
    if (native && typeof native.onChartStateChanged === 'function') {
      native.onChartStateChanged(JSON.stringify(payload));
    }
  } catch {
    // Ignore on desktop
  }
}
