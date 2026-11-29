import { Component, For, Show, createMemo, createSignal, onCleanup, onMount } from 'solid-js';
import type { IndicatorHandle, OHLCV } from '@luxalgo/vela';
import { BINANCE_CURATED_SYMBOLS } from './engine/providers/BinanceVisionProvider';
import { REAL_GLOBAL_INSTRUMENTS } from './engine/providers/RealMarketProvider';
import { PINE_TEMPLATES } from './engine/pineTemplates';
import {
  DEFAULT_PERIOD,
  DEFAULT_PERIODS,
  DEFAULT_SYMBOL,
  VelaChartController,
} from './engine/VelaChartController';
import type { DnsStatusInfo } from './desktop';
import type {
  ActiveDrawingItem,
  ActiveIndicatorItem,
  AlertItem,
  ChartStyleType,
  ChartTabState,
  DrawingToolbarState,
  MultiLayoutMode,
  Period,
  PersistedCellState,
  PersistedWorkspaceLayout,
  PineScriptTemplate,
  StrategyReport,
  SymbolInfo,
} from './types';

import DesktopTitleBar from './widget/DesktopTitleBar';
import PeriodBar from './widget/PeriodBar';
import DrawingBar from './widget/DrawingBar';
import VelaChartCell from './widget/VelaChartCell';
import BottomDockPanel, { type BottomTabType, type ConsoleLogLine } from './widget/BottomDockPanel';
import SymbolSearchModal from './widget/SymbolSearchModal';
import IndicatorModal from './widget/IndicatorModal';
import IndicatorSettingModal from './widget/IndicatorSettingModal';
import SettingModal from './widget/SettingModal';
import TimezoneModal from './widget/TimezoneModal';
import ScreenshotModal from './widget/ScreenshotModal';
import AlertModal from './widget/AlertModal';

const LOCAL_STORAGE_LAYOUT_KEY = 'tradingvela_workspace_layout_v1_1';

const CELL_FALLBACK_SYMBOLS: SymbolInfo[] = [
  DEFAULT_SYMBOL, // XAUUSD (Default #1)
  BINANCE_CURATED_SYMBOLS[0]!, // BTCUSDT
  REAL_GLOBAL_INSTRUMENTS[3]!.info, // EURUSD
  REAL_GLOBAL_INSTRUMENTS[9]!.info, // NAS100
];

const nowTimeStr = () => new Date().toTimeString().slice(0, 8);

const TradingVelaApp: Component = () => {
  // Gate mounting chart cells until saved layout check finishes so restored XAUUSD/saved state boots cleanly
  const [bootReady, setBootReady] = createSignal(false);
  const [restoredCells, setRestoredCells] = createSignal<Record<number, PersistedCellState>>({});
  const [hasRestoredLayout, setHasRestoredLayout] = createSignal(false);

  // ── Global Chrome State (Default: Dark, Asia/Jakarta, XAUUSD, 1D) ──
  const [theme, setTheme] = createSignal<'dark' | 'light'>('dark');
  const [timezone, setTimezone] = createSignal<string>('Asia/Jakarta');
  const [drawingBarVisible, setDrawingBarVisible] = createSignal(true);
  const [layoutMode, setLayoutMode] = createSignal<MultiLayoutMode>('1');
  const [activeCellIdx, setActiveCellIdx] = createSignal<number>(0);
  const [dnsStatus, setDnsStatus] = createSignal<DnsStatusInfo | null>(null);
  const [layoutSavedFlash, setLayoutSavedFlash] = createSignal(false);

  // Sync switches across multi-chart grid
  const [syncCrosshair, setSyncCrosshair] = createSignal(true);
  const [syncSymbol, setSyncSymbol] = createSignal(false);
  const [syncTimeframe, setSyncTimeframe] = createSignal(false);

  // Multi-Tabs in Electron Titlebar — Default tab is XAUUSD · 1D!
  const [tabs, setTabs] = createSignal<ChartTabState[]>([
    {
      id: 'tab-1',
      symbol: DEFAULT_SYMBOL,
      period: DEFAULT_PERIOD,
      style: 'candles',
    },
  ]);
  const [activeTabId, setActiveTabId] = createSignal('tab-1');

  // Active Chart Market & Style State — Default XAUUSD · 1D!
  const [activeSymbol, setActiveSymbol] = createSignal<SymbolInfo>(DEFAULT_SYMBOL);
  const [activePeriod, setActivePeriod] = createSignal<Period>(DEFAULT_PERIOD);
  const [activeStyle, setActiveStyle] = createSignal<ChartStyleType>('candles');
  const [latestPrices, setLatestPrices] = createSignal<Record<string, number>>({});

  // Controllers registry per grid cell
  const controllers = new Map<number, VelaChartController>();

  // Mirrored Active Chart Surfaces
  const [activeIndicators, setActiveIndicators] = createSignal<ActiveIndicatorItem[]>([]);
  const [activeDrawings, setActiveDrawings] = createSignal<ActiveDrawingItem[]>([]);
  const [drawingToolbar, setDrawingToolbar] = createSignal<DrawingToolbarState>({
    activeTool: null,
    snapMode: 'weak',
    stayMode: false,
    drawMode: null,
    locked: false,
    visible: true,
  });
  const [strategyReport, setStrategyReport] = createSignal<StrategyReport | null>(null);
  const [replayActive, setReplayActive] = createSignal(false);
  const [scaleState, setScaleState] = createSignal({
    logScale: false,
    scaleMode: 'price' as 'price' | 'percent',
    autoScale: true,
    gridlines: true,
    currentPriceLine: true,
    countdown: true,
  });

  // Modals State
  const [symbolModalMode, setSymbolModalMode] = createSignal<'switch' | 'compare' | null>(null);
  const [indicatorModalOpen, setIndicatorModalOpen] = createSignal(false);
  const [editingIndicatorHandle, setEditingIndicatorHandle] = createSignal<IndicatorHandle | null>(null);
  const [settingModalOpen, setSettingModalOpen] = createSignal(false);
  const [timezoneModalOpen, setTimezoneModalOpen] = createSignal(false);
  const [screenshotUrl, setScreenshotUrl] = createSignal('');
  const [alertModalOpen, setAlertModalOpen] = createSignal(false);

  // Alerts & Toast
  const [alerts, setAlerts] = createSignal<AlertItem[]>([]);
  const [toastMsg, setToastMsg] = createSignal<string>('');

  // Bottom Dock (Pine Editor & Strategy Tester)
  const [bottomDockOpen, setBottomDockOpen] = createSignal(false);
  const [bottomTab, setBottomTab] = createSignal<BottomTabType>('pine');
  const [pineCode, setPineCode] = createSignal<string>(PINE_TEMPLATES[0]!.code);
  const [consoleLogs, setConsoleLogs] = createSignal<ConsoleLogLine[]>([
    { time: nowTimeStr(), kind: 'info', text: 'TradingVela v1.1 · Cloudflare 1.1.1.1 DoH + Real-Time Spot Feed active.' },
    { time: nowTimeStr(), kind: 'ok', text: 'PineTS v0.13.1 + @luxalgo/vela-pinets ready (Pine Script® v5 & v6).' },
  ]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      if (toastMsg() === msg) setToastMsg('');
    }, 3200);
  };

  const logConsole = (kind: ConsoleLogLine['kind'], text: string) => {
    setConsoleLogs((prev) => [{ time: nowTimeStr(), kind, text }, ...prev.slice(0, 49)]);
  };

  const activeCtrl = (): VelaChartController | undefined =>
    controllers.get(activeCellIdx()) ?? controllers.get(0);

  const cellCount = createMemo(() => {
    switch (layoutMode()) {
      case '1':
        return 1;
      case '2v':
      case '2h':
        return 2;
      case '3r':
        return 3;
      case '4':
        return 4;
    }
  });

  const cellIndices = createMemo(() => Array.from({ length: cellCount() }, (_, i) => i));

  // ── Workspace Layout Serialization & Autosave (#4) ───────────────────────

  const buildLayoutSnapshot = (): PersistedWorkspaceLayout => {
    const cellsMap: Record<number, PersistedCellState> = { ...restoredCells() };
    controllers.forEach((ctrl, idx) => {
      try {
        // Clone into plain JSON-safe data (drops proxies / functions / cycles)
        cellsMap[idx] = JSON.parse(JSON.stringify(ctrl.exportCellState())) as PersistedCellState;
      } catch (err) {
        console.error('[TradingVela] exportCellState failed for cell', idx, err);
      }
    });

    return {
      version: '1.1',
      savedAt: Date.now(),
      theme: theme(),
      timezone: timezone(),
      drawingBarVisible: drawingBarVisible(),
      layoutMode: layoutMode(),
      activeCellIdx: activeCellIdx(),
      syncCrosshair: syncCrosshair(),
      syncSymbol: syncSymbol(),
      syncTimeframe: syncTimeframe(),
      tabs: tabs(),
      activeTabId: activeTabId(),
      bottomDockOpen: bottomDockOpen(),
      bottomTab: bottomTab(),
      pineCode: pineCode(),
      alerts: alerts(),
      cells: cellsMap,
    };
  };

  let autosaveTimer: ReturnType<typeof setTimeout> | null = null;

  const persistLayoutNow = (flashBadge = false): string => {
    let json = '';
    try {
      json = JSON.stringify(buildLayoutSnapshot());
    } catch (err) {
      console.error('[TradingVela] Layout serialization failed', err);
      return '';
    }
    try {
      localStorage.setItem(LOCAL_STORAGE_LAYOUT_KEY, json);
    } catch {
      // Ignore storage quota error
    }
    if (window.tradingVelaDesktop?.saveLayout) {
      void window.tradingVelaDesktop.saveLayout(json);
    }
    if (flashBadge) {
      setLayoutSavedFlash(true);
      setTimeout(() => setLayoutSavedFlash(false), 1800);
    }
    return json;
  };

  const scheduleAutosave = () => {
    if (!bootReady()) return;
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      persistLayoutNow(true);
    }, 1000);
  };

  // Guaranteed Autosave & Clean Exit (#3 & #4)
  const handleRequestAppClose = () => {
    if (autosaveTimer) clearTimeout(autosaveTimer);
    let json = '';
    try {
      json = persistLayoutNow(false);
    } catch (err) {
      console.error('[TradingVela] Autosave on close failed', err);
    }
    // ALWAYS close the window, even if the snapshot failed
    if (window.tradingVelaDesktop?.close) {
      void window.tradingVelaDesktop.close(json || undefined);
    } else {
      window.close();
    }
  };

  const handleResetDefaultLayout = () => {
    try {
      localStorage.removeItem(LOCAL_STORAGE_LAYOUT_KEY);
    } catch {
      // Ignore
    }
    setRestoredCells({});
    setHasRestoredLayout(false);
    setLayoutMode('1');
    setActiveCellIdx(0);
    setTheme('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
    setTimezone('Asia/Jakarta');
    setDrawingBarVisible(true);
    setBottomDockOpen(false);
    setActiveStyle('candles');
    const defaultTab: ChartTabState = {
      id: 'tab-1',
      symbol: DEFAULT_SYMBOL,
      period: DEFAULT_PERIOD,
      style: 'candles',
    };
    setTabs([defaultTab]);
    setActiveTabId('tab-1');
    activeCtrl()?.clearAllDrawings();
    activeCtrl()?.setChartStyle('candles');
    void applyMarketChange(DEFAULT_SYMBOL, DEFAULT_PERIOD);
    scheduleAutosave();
    showToast('Reset to Default Layout (XAUUSD · 1D)');
  };

  const syncActiveSignalsFromController = (ctrl: VelaChartController) => {
    setActiveSymbol(ctrl.getSymbol());
    setActivePeriod(ctrl.getPeriod());
    setActiveStyle(ctrl.getChartStyle());
    const inds = ctrl.chart.indicators().map((h) => ({
      id: h.id,
      title: h.title || h.nativeType || 'Indicator',
      kind: (h.nativeType ? 'native' : 'pine') as 'native' | 'pine',
      nativeType: h.nativeType,
      source: h.source,
      visible: h.visible,
      hasInputs: (h.inputs?.length ?? 0) > 0 || (h.props?.length ?? 0) > 0,
    }));
    setActiveIndicators(inds);
    setActiveDrawings(
      ctrl.chart.drawings.all().map((d) => ({
        id: d.id,
        type: d.type,
        paneId: d.paneId,
        locked: d.locked,
      })),
    );
    setScaleState(ctrl.getScaleState());
    setReplayActive(ctrl.chart.replay.state.active);
  };

  const applyMarketChange = async (nextSym: SymbolInfo, nextPer: Period) => {
    setActiveSymbol(nextSym);
    setActivePeriod(nextPer);

    setTabs((prev) =>
      prev.map((t) => (t.id === activeTabId() ? { ...t, symbol: nextSym, period: nextPer } : t)),
    );

    const targets =
      syncSymbol() || syncTimeframe()
        ? Array.from(controllers.values())
        : activeCtrl()
          ? [activeCtrl()!]
          : [];

    for (const c of targets) {
      const targetSym = syncSymbol() || c === activeCtrl() ? nextSym : c.getSymbol();
      const targetPer = syncTimeframe() || c === activeCtrl() ? nextPer : c.getPeriod();
      (c as unknown as { __syncCellMeta?: (s: SymbolInfo, p: Period) => void }).__syncCellMeta?.(
        targetSym,
        targetPer,
      );
      await c.setMarket(targetSym, targetPer);
    }

    scheduleAutosave();
  };

  const handleLiveBarTick = (sym: SymbolInfo, bar: OHLCV) => {
    setLatestPrices((prev) => ({ ...prev, [sym.velaSymbol]: bar.close }));

    setTabs((prev) =>
      prev.map((t) =>
        t.symbol.velaSymbol === sym.velaSymbol ? { ...t, lastPrice: bar.close } : t,
      ),
    );

    const symName = sym.shortName ?? sym.ticker;
    setAlerts((prev) =>
      prev.map((al) => {
        if (al.triggered || al.symbol !== symName) return al;
        const hit =
          (al.condition === 'crossing_up' && bar.close >= al.price) ||
          (al.condition === 'crossing_down' && bar.close <= al.price);
        if (hit) {
          showToast(`🔔 Alert Triggered: ${al.note} (${bar.close})`);
          scheduleAutosave();
          return { ...al, triggered: true, triggeredAt: Date.now() };
        }
        return al;
      }),
    );
  };

  // Boot: Load Saved Layout + Check Cloudflare 1.1.1.1 Status + Register Exit Listeners
  onMount(async () => {
    if (window.tradingVelaDesktop?.getDnsStatus) {
      try {
        const st = await window.tradingVelaDesktop.getDnsStatus();
        setDnsStatus(st);
      } catch {
        // Ignore
      }
    }

    // Load persisted layout from Electron userData file (or localStorage fallback)
    let rawJson: string | null = null;
    if (window.tradingVelaDesktop?.loadLayout) {
      try {
        rawJson = await window.tradingVelaDesktop.loadLayout();
      } catch {
        rawJson = null;
      }
    }
    if (!rawJson) {
      try {
        rawJson = localStorage.getItem(LOCAL_STORAGE_LAYOUT_KEY);
      } catch {
        rawJson = null;
      }
    }

    if (rawJson) {
      try {
        const parsed = JSON.parse(rawJson) as PersistedWorkspaceLayout;
        if (parsed && parsed.version === '1.1') {
          setHasRestoredLayout(true);
          setTheme(parsed.theme ?? 'dark');
          document.documentElement.setAttribute('data-theme', parsed.theme ?? 'dark');
          if (parsed.timezone) setTimezone(parsed.timezone);
          if (typeof parsed.drawingBarVisible === 'boolean') setDrawingBarVisible(parsed.drawingBarVisible);
          if (parsed.layoutMode) setLayoutMode(parsed.layoutMode);
          if (typeof parsed.activeCellIdx === 'number') setActiveCellIdx(parsed.activeCellIdx);
          if (typeof parsed.syncCrosshair === 'boolean') setSyncCrosshair(parsed.syncCrosshair);
          if (typeof parsed.syncSymbol === 'boolean') setSyncSymbol(parsed.syncSymbol);
          if (typeof parsed.syncTimeframe === 'boolean') setSyncTimeframe(parsed.syncTimeframe);
          if (Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
            setTabs(parsed.tabs);
            setActiveTabId(parsed.activeTabId || parsed.tabs[0]!.id);
          }
          if (typeof parsed.bottomDockOpen === 'boolean') setBottomDockOpen(parsed.bottomDockOpen);
          if (parsed.bottomTab) setBottomTab(parsed.bottomTab);
          if (parsed.pineCode) setPineCode(parsed.pineCode);
          if (Array.isArray(parsed.alerts)) setAlerts(parsed.alerts);
          if (parsed.cells) {
            setRestoredCells(parsed.cells);
            const primaryCell = parsed.cells[parsed.activeCellIdx ?? 0] ?? parsed.cells[0];
            if (primaryCell) {
              setActiveSymbol(primaryCell.symbol);
              setActivePeriod(primaryCell.period);
              setActiveStyle(primaryCell.style);
            }
          }
        }
      } catch {
        // Ignore corrupted layout JSON and boot cleanly on XAUUSD 1D
      }
    }

    setBootReady(true);

    // OS-level close hooks (Alt+F4 / Taskbar Close) -> flush layout synchronously then close
    const offBeforeClose = window.tradingVelaDesktop?.onBeforeClose(() => {
      handleRequestAppClose();
    });

    const onBeforeUnload = () => {
      try {
        const json = JSON.stringify(buildLayoutSnapshot());
        localStorage.setItem(LOCAL_STORAGE_LAYOUT_KEY, json);
        window.tradingVelaDesktop?.saveLayoutSync?.(json);
      } catch {
        // Ignore
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'F11') {
        e.preventDefault();
        if (window.tradingVelaDesktop) {
          void window.tradingVelaDesktop.toggleFullScreen();
        } else if (!document.fullscreenElement) {
          void document.documentElement.requestFullscreen();
        } else {
          void document.exitFullscreen();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        persistLayoutNow(true);
        showToast('Workspace Layout Saved ✓');
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't') {
        e.preventDefault();
        handleNewTab();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        void handleOpenPineFile();
        return;
      }

      if (isInput) return;

      if (e.key === '/') {
        e.preventDefault();
        setIndicatorModalOpen(true);
      } else if (e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        activeCtrl()?.setDrawingTool('trendline');
      } else if (e.altKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        activeCtrl()?.setDrawingTool('hline');
      } else if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        activeCtrl()?.setDrawingTool('vline');
      } else if (e.altKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        activeCtrl()?.setDrawingTool('fibretracement');
      } else if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleTakeScreenshot();
      } else if (e.key === 'Escape') {
        activeCtrl()?.setDrawingTool(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    onCleanup(() => {
      offBeforeClose?.();
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('keydown', onKeyDown);
    });
  });

  // ── Tab & Action Handlers ──

  const handleSelectTab = (tabId: string) => {
    const found = tabs().find((t) => t.id === tabId);
    if (!found) return;
    setActiveTabId(tabId);
    setActiveStyle(found.style);
    activeCtrl()?.setChartStyle(found.style);
    void applyMarketChange(found.symbol, found.period);
  };

  const handleNewTab = () => {
    const sym = tabs().length === 0 ? DEFAULT_SYMBOL : CELL_FALLBACK_SYMBOLS[tabs().length % CELL_FALLBACK_SYMBOLS.length]!;
    const per = DEFAULT_PERIOD; // Always default new tabs to 1D (#2)
    const id = `tab-${Date.now()}`;
    setTabs((prev) => [...prev, { id, symbol: sym, period: per, style: 'candles' }]);
    setActiveTabId(id);
    setActiveStyle('candles');
    activeCtrl()?.setChartStyle('candles');
    void applyMarketChange(sym, per);
  };

  const handleCloseTab = (tabId: string) => {
    const remaining = tabs().filter((t) => t.id !== tabId);
    if (remaining.length === 0) return;
    setTabs(remaining);
    if (activeTabId() === tabId) {
      handleSelectTab(remaining[remaining.length - 1]!.id);
    } else {
      scheduleAutosave();
    }
  };

  const handleTakeScreenshot = () => {
    const url = activeCtrl()?.takeScreenshot();
    if (url) {
      setScreenshotUrl(url);
    } else {
      showToast('Unable to capture snapshot right now');
    }
  };

  const handleRunPineNew = async () => {
    const ctrl = activeCtrl();
    if (!ctrl) return;
    logConsole('info', 'Compiling & executing Pine Script® on PineTS…');
    const res = await ctrl.runPineScript(pineCode());
    if (res.ok) {
      logConsole('ok', `✓ Injected "${res.title ?? 'Pine Study'}" onto chart.`);
      showToast(`Added "${res.title ?? 'Pine Script'}" to chart`);
      scheduleAutosave();
    } else {
      logConsole('err', `✗ Compile/Runtime error: ${res.error}`);
      showToast(`PineTS Error: ${res.error}`);
    }
  };

  const handleUpdatePineActive = async () => {
    const ctrl = activeCtrl();
    if (!ctrl) return;
    logConsole('info', 'Updating active Pine Script® in-place…');
    const res = await ctrl.updateLastPineScript(pineCode());
    if (res.ok) {
      logConsole('ok', `✓ Updated "${res.title ?? 'Pine Study'}" on chart.`);
      showToast(`Updated "${res.title ?? 'Pine Script'}"`);
      scheduleAutosave();
    } else {
      logConsole('err', `✗ Error: ${res.error}`);
      showToast(`PineTS Error: ${res.error}`);
    }
  };

  const handleOpenPineFile = async () => {
    if (window.tradingVelaDesktop) {
      const opened = await window.tradingVelaDesktop.openPineFile();
      if (opened) {
        setPineCode(opened.content);
        setBottomTab('pine');
        setBottomDockOpen(true);
        logConsole('ok', `Loaded file: ${opened.fileName}`);
        showToast(`Opened ${opened.fileName}`);
        scheduleAutosave();
      }
    }
  };

  const handleSavePineFile = async () => {
    if (window.tradingVelaDesktop) {
      const saved = await window.tradingVelaDesktop.savePineFile('strategy.pine', pineCode());
      if (saved) showToast('Pine Script® saved to disk');
    } else {
      const blob = new Blob([pineCode()], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'indicator.pine';
      a.click();
      showToast('Downloaded indicator.pine');
    }
  };

  const handleApplyTemplate = async (tplId: string) => {
    const ctrl = activeCtrl();
    if (!ctrl) return;
    for (const h of ctrl.chart.indicators()) {
      if (h.nativeType !== 'volume') h.remove();
    }

    if (tplId === 'ema_ribbon_rsi') {
      await ctrl.runPineScript(PINE_TEMPLATES[0]!.code);
      ctrl.addNativeStudy('rsi');
      showToast('Applied Template: Swing EMA Ribbon + RSI');
    } else if (tplId === 'bb_macd') {
      ctrl.addNativeStudy('bollinger-bands');
      ctrl.addNativeStudy('macd');
      showToast('Applied Template: Bollinger Bands + MACD');
    } else if (tplId === 'vwap_vpvr') {
      ctrl.addNativeStudy('vwap');
      ctrl.addNativeStudy('vpvr');
      showToast('Applied Template: VWAP + Visible Range Volume Profile');
    } else if (tplId === 'clean') {
      showToast('Applied Template: Clean Price Action');
    }
    scheduleAutosave();
  };

  return (
    <div class="tradingvela-app" data-theme={theme()}>
      {/* 1. Native-like TradingView Desktop Titlebar & Tabs */}
      <DesktopTitleBar
        tabs={tabs()}
        activeTabId={activeTabId()}
        theme={theme()}
        onSelectTab={handleSelectTab}
        onNewTab={handleNewTab}
        onCloseTab={handleCloseTab}
        onToggleTheme={() => {
          const next = theme() === 'dark' ? 'light' : 'dark';
          setTheme(next);
          document.documentElement.setAttribute('data-theme', next);
          scheduleAutosave();
        }}
        onOpenPineFile={() => void handleOpenPineFile()}
        onTakeScreenshot={handleTakeScreenshot}
        onResetDefaultLayout={handleResetDefaultLayout}
        onRequestAppClose={handleRequestAppClose}
      />

      {/* 2. Ported KLineChart Pro PeriodBar -> TradingView Top Toolbar */}
      <PeriodBar
        symbol={activeSymbol()}
        period={activePeriod()}
        periods={DEFAULT_PERIODS}
        chartStyle={activeStyle()}
        layoutMode={layoutMode()}
        syncCrosshair={syncCrosshair()}
        syncSymbol={syncSymbol()}
        syncTimeframe={syncTimeframe()}
        activeIndicatorCount={activeIndicators().length}
        alertCount={alerts().filter((a) => !a.triggered).length}
        replayActive={replayActive()}
        drawingBarVisible={drawingBarVisible()}
        layoutSavedFlash={layoutSavedFlash()}
        theme={theme()}
        onToggleDrawingBar={() => {
          setDrawingBarVisible((v) => !v);
          scheduleAutosave();
          setTimeout(() => controllers.forEach((c) => c.resize()), 30);
        }}
        onSymbolClick={() => setSymbolModalMode('switch')}
        onCompareClick={() => setSymbolModalMode('compare')}
        onPeriodChange={(p) => void applyMarketChange(activeSymbol(), p)}
        onChartStyleChange={(st) => {
          setActiveStyle(st);
          setTabs((prev) => prev.map((t) => (t.id === activeTabId() ? { ...t, style: st } : t)));
          activeCtrl()?.setChartStyle(st);
          scheduleAutosave();
        }}
        onIndicatorClick={() => setIndicatorModalOpen(true)}
        onApplyTemplate={(tpl) => void handleApplyTemplate(tpl)}
        onAlertClick={() => setAlertModalOpen(true)}
        onReplayClick={async () => {
          const ctrl = activeCtrl();
          if (!ctrl) return;
          if (ctrl.chart.replay.state.active) {
            ctrl.chart.replay.stop();
          } else {
            await ctrl.startReplayFromRatio(0.78);
            showToast('Bar Replay started — use Play / Step or Jump To on chart');
          }
        }}
        onUndo={() => activeCtrl()?.undoDrawing()}
        onRedo={() => activeCtrl()?.redoDrawing()}
        onLayoutChange={(m) => {
          setLayoutMode(m);
          if (activeCellIdx() >= (m === '1' ? 1 : m === '3r' ? 3 : m === '4' ? 4 : 2)) {
            setActiveCellIdx(0);
          }
          scheduleAutosave();
          setTimeout(() => controllers.forEach((c) => c.resize()), 50);
        }}
        onToggleSync={(kind) => {
          if (kind === 'crosshair') setSyncCrosshair((v) => !v);
          if (kind === 'symbol') setSyncSymbol((v) => !v);
          if (kind === 'timeframe') setSyncTimeframe((v) => !v);
          scheduleAutosave();
        }}
        onManualSaveLayout={() => {
          persistLayoutNow(true);
          showToast('Workspace Layout Saved ✓');
        }}
        onSettingClick={() => {
          const ctrl = activeCtrl();
          if (ctrl) setScaleState(ctrl.getScaleState());
          setSettingModalOpen(true);
        }}
        onScreenshotClick={handleTakeScreenshot}
        onFullscreenClick={() => {
          if (window.tradingVelaDesktop) {
            void window.tradingVelaDesktop.toggleFullScreen();
          } else if (!document.fullscreenElement) {
            void document.documentElement.requestFullscreen();
          } else {
            void document.exitFullscreen();
          }
        }}
        onOpenPineEditor={() => {
          setBottomTab('pine');
          setBottomDockOpen((v) => !v);
          scheduleAutosave();
          setTimeout(() => controllers.forEach((c) => c.resize()), 40);
        }}
      />

      {/* 3. Main Full-Width TradingView Workspace Body (Watchlist Removed -> 100% Full-Screen Chart!) */}
      <div class="tv-workspace-body">
        <Show when={drawingBarVisible()}>
          <DrawingBar
            state={drawingToolbar()}
            onSelectTool={(tool) => activeCtrl()?.setDrawingTool(tool)}
            onSnapModeChange={(mode) => activeCtrl()?.setSnapMode(mode)}
            onToggleStayMode={() => activeCtrl()?.toggleStayMode()}
            onDrawModeChange={(mode) => activeCtrl()?.setDrawMode(mode)}
            onToggleLockAll={() => activeCtrl()?.toggleLockAllDrawings()}
            onToggleVisibility={() => activeCtrl()?.toggleDrawingsVisibility()}
            onClearAll={() => {
              activeCtrl()?.clearAllDrawings();
              scheduleAutosave();
              showToast('Cleared drawings on active chart');
            }}
          />
        </Show>

        <div class="tv-center-column">
          <div class={`tv-chart-grid layout-${layoutMode()}`}>
            <Show when={bootReady()}>
              <For each={cellIndices()}>
                {(idx) => (
                  <VelaChartCell
                    cellIndex={idx}
                    isMultiGrid={cellCount() > 1}
                    isActive={activeCellIdx() === idx}
                    initialSymbol={idx === 0 ? activeSymbol() : CELL_FALLBACK_SYMBOLS[idx % CELL_FALLBACK_SYMBOLS.length]!}
                    initialPeriod={activePeriod()}
                    initialStyle={activeStyle()}
                    restoredState={restoredCells()[idx]}
                    theme={theme()}
                    timezone={timezone()}
                    defaultPineScript={!hasRestoredLayout() && idx === 0 ? PINE_TEMPLATES[0]!.code : undefined}
                    onActivate={() => {
                      if (activeCellIdx() !== idx) {
                        setActiveCellIdx(idx);
                        const c = controllers.get(idx);
                        if (c) syncActiveSignalsFromController(c);
                      }
                    }}
                    onSymbolTitleClick={() => setSymbolModalMode('switch')}
                    onControllerReady={(ctrl, i) => {
                      controllers.set(i, ctrl);
                      if (i === activeCellIdx()) {
                        syncActiveSignalsFromController(ctrl);
                      }
                    }}
                    onControllerDestroy={(i) => {
                      if (controllers.has(i)) {
                        const snapshot = controllers.get(i)!.exportCellState();
                        setRestoredCells((prev) => ({ ...prev, [i]: snapshot }));
                        controllers.delete(i);
                      }
                    }}
                    onActiveStatePush={(payload) => {
                      if (payload.indicators) setActiveIndicators(payload.indicators);
                      if (payload.drawings) setActiveDrawings(payload.drawings);
                      if (payload.toolbar) setDrawingToolbar(payload.toolbar);
                      if (payload.strategy) setStrategyReport(payload.strategy);
                      if (payload.replay) setReplayActive(payload.replay.active);
                    }}
                    onLiveBarTick={handleLiveBarTick}
                    onAnyMutated={scheduleAutosave}
                    onCrosshairMoved={(originIdx, time, price) => {
                      if (!syncCrosshair() || cellCount() <= 1) return;
                      controllers.forEach((peerCtrl, peerIdx) => {
                        if (peerIdx === originIdx) return;
                        if (time == null) {
                          peerCtrl.chart.renderer.setExternalCrosshair(null);
                        } else {
                          peerCtrl.chart.renderer.setExternalCrosshair(time, price);
                        }
                      });
                    }}
                  />
                )}
              </For>
            </Show>
          </div>

          <BottomDockPanel
            open={bottomDockOpen()}
            activeTab={bottomTab()}
            pineCode={pineCode()}
            consoleLogs={consoleLogs()}
            strategyReport={strategyReport()}
            timezone={timezone()}
            dnsStatus={dnsStatus()}
            scaleState={scaleState()}
            onSetOpen={(open) => {
              setBottomDockOpen(open);
              scheduleAutosave();
              setTimeout(() => controllers.forEach((c) => c.resize()), 40);
            }}
            onSetActiveTab={(tab) => {
              setBottomTab(tab);
              scheduleAutosave();
            }}
            onPineCodeChange={(code) => {
              setPineCode(code);
              scheduleAutosave();
            }}
            onRunPineNew={() => void handleRunPineNew()}
            onUpdatePineActive={() => void handleUpdatePineActive()}
            onOpenPineFile={() => void handleOpenPineFile()}
            onSavePineFile={() => void handleSavePineFile()}
            onRangePreset={(preset) => activeCtrl()?.setVisibleRangePreset(preset)}
            onTimezoneClick={() => setTimezoneModalOpen(true)}
            onScaleToggle={(key) => {
              const ctrl = activeCtrl();
              if (!ctrl) return;
              const cur = ctrl.getScaleState();
              if (key === 'log') {
                ctrl.setScaleOptions({ logScale: !cur.logScale });
              } else if (key === 'percent') {
                ctrl.setScaleOptions({ scaleMode: cur.scaleMode === 'percent' ? 'price' : 'percent' });
              } else if (key === 'auto') {
                ctrl.setScaleOptions({ autoScale: !cur.autoScale });
              }
              setScaleState(ctrl.getScaleState());
              scheduleAutosave();
            }}
          />
        </div>
      </div>

      {/* ══ Ported KLineChart Pro Modals ══ */}
      <Show when={symbolModalMode() !== null}>
        <SymbolSearchModal
          mode={symbolModalMode() === 'compare' ? 'compare' : 'switch'}
          onSymbolSelected={(sym) => {
            const mode = symbolModalMode();
            if (mode === 'compare') {
              activeCtrl()?.addNativeStudy('compare', { symbol: sym.velaSymbol });
              showToast(`Added comparison overlay: ${sym.shortName ?? sym.ticker}`);
              scheduleAutosave();
            } else {
              void applyMarketChange(sym, activePeriod());
            }
          }}
          onClose={() => setSymbolModalMode(null)}
        />
      </Show>

      <Show when={indicatorModalOpen()}>
        <IndicatorModal
          activeIndicators={activeIndicators()}
          fetchNativeStudies={async () => (await activeCtrl()?.getAvailableNativeStudies()) ?? []}
          onAddNative={(type) => {
            activeCtrl()?.addNativeStudy(type);
            scheduleAutosave();
            showToast(`Added native study: ${type}`);
          }}
          onAddPineTemplate={async (tpl: PineScriptTemplate) => {
            setPineCode(tpl.code);
            const res = await activeCtrl()?.runPineScript(tpl.code);
            if (res?.ok) {
              scheduleAutosave();
              showToast(`Added PineTS ${tpl.category}: ${tpl.name}`);
              if (tpl.category === 'strategy') {
                setBottomTab('strategy');
                setBottomDockOpen(true);
                setTimeout(() => controllers.forEach((c) => c.resize()), 40);
              }
            } else if (res?.error) {
              showToast(`PineTS Error: ${res.error}`);
            }
          }}
          onRemoveIndicator={(id) => {
            activeCtrl()?.removeIndicator(id);
            scheduleAutosave();
          }}
          onClose={() => setIndicatorModalOpen(false)}
        />
      </Show>

      <Show when={editingIndicatorHandle() !== null}>
        <IndicatorSettingModal
          handle={editingIndicatorHandle()!}
          onClose={() => setEditingIndicatorHandle(null)}
        />
      </Show>

      <Show when={settingModalOpen()}>
        <SettingModal
          theme={theme()}
          chartStyle={activeStyle()}
          scaleState={scaleState()}
          onThemeChange={(next) => {
            setTheme(next);
            document.documentElement.setAttribute('data-theme', next);
            scheduleAutosave();
          }}
          onStyleChange={(st) => {
            setActiveStyle(st);
            setTabs((prev) => prev.map((t) => (t.id === activeTabId() ? { ...t, style: st } : t)));
            activeCtrl()?.setChartStyle(st);
            scheduleAutosave();
          }}
          onScaleChange={(patch) => {
            const ctrl = activeCtrl();
            if (!ctrl) return;
            ctrl.setScaleOptions(patch);
            setScaleState(ctrl.getScaleState());
            scheduleAutosave();
          }}
          onClose={() => setSettingModalOpen(false)}
        />
      </Show>

      <Show when={timezoneModalOpen()}>
        <TimezoneModal
          timezone={timezone()}
          onConfirm={(tz) => {
            setTimezone(tz);
            scheduleAutosave();
            showToast(`Timezone updated to ${tz}`);
          }}
          onClose={() => setTimezoneModalOpen(false)}
        />
      </Show>

      <Show when={screenshotUrl().length > 0}>
        <ScreenshotModal
          url={screenshotUrl()}
          symbolName={activeSymbol().shortName ?? activeSymbol().ticker}
          onNotify={showToast}
          onClose={() => setScreenshotUrl('')}
        />
      </Show>

      <Show when={alertModalOpen()}>
        <AlertModal
          symbolName={activeSymbol().shortName ?? activeSymbol().ticker}
          currentPrice={latestPrices()[activeSymbol().velaSymbol] ?? 0}
          alerts={alerts()}
          onCreateAlert={(al) => {
            setAlerts((prev) => [
              {
                ...al,
                id: `al-${Date.now()}`,
                triggered: false,
                createdAt: Date.now(),
              },
              ...prev,
            ]);
            scheduleAutosave();
            showToast(`Alert created on ${al.symbol} @ ${al.price}`);
          }}
          onRemoveAlert={(id) => {
            setAlerts((prev) => prev.filter((a) => a.id !== id));
            scheduleAutosave();
          }}
          onClose={() => setAlertModalOpen(false)}
        />
      </Show>

      <Show when={toastMsg().length > 0}>
        <div class="tv-toast">{toastMsg()}</div>
      </Show>
    </div>
  );
};

export default TradingVelaApp;
