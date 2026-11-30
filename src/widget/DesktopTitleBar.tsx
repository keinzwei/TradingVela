import { Component, For, Show, createSignal, onCleanup, onMount } from 'solid-js';
import type { ChartTabState } from '../types';

export interface DesktopTitleBarProps {
  tabs: ChartTabState[];
  activeTabId: string;
  theme: 'dark' | 'light';
  onSelectTab: (id: string) => void;
  onNewTab: () => void;
  onCloseTab: (id: string) => void;
  onToggleTheme: () => void;
  onOpenPineFile: () => void;
  onTakeScreenshot: () => void;
  onSaveLayoutNow: () => void;
  onOpenDataSettings: () => void;
  onResetDefaultLayout: () => void;
  onRequestAppClose: () => void;
}

const DesktopTitleBar: Component<DesktopTitleBarProps> = (props) => {
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [isMaximized, setIsMaximized] = createSignal(false);

  onMount(() => {
    const api = window.tradingVelaDesktop;
    if (api) {
      void api.getWindowState().then((state) => setIsMaximized(state.isMaximized));
      const off = api.onWindowStateChange((next) => setIsMaximized(next.isMaximized));
      onCleanup(off);
    }

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest?.('[data-app-menu-root]')) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    onCleanup(() => document.removeEventListener('pointerdown', handlePointerDown));
  });

  return (
    <header class="tv-titlebar">
      <div class="tv-titlebar-left" data-app-menu-root>
        <button
          type="button"
          class="tv-brand-badge"
          title="TradingVela Desktop v1.2 — Powered by Vela™ + PineTS + OpenBB"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span class="tv-brand-logo">TV</span>
          <span>TradingVela</span>
          <span class="tv-version-tag">v1.2</span>
        </button>

        <button
          type="button"
          class="tv-app-menu-btn"
          title="Application Menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M2 3.5h12v1.3H2V3.5Zm0 3.85h12v1.3H2v-1.3Zm0 3.85h12v1.3H2V11.2Z" />
          </svg>
        </button>

        <Show when={menuOpen()}>
          <div
            class="tv-dropdown-menu"
            style={{ position: 'fixed', top: '35px', left: '8px', 'z-index': '9999' }}
          >
            <div class="tv-menu-section">TradingVela Desktop v1.2</div>
            <div class="tv-menu-item" onClick={() => { props.onNewTab(); setMenuOpen(false); }}>
              <span class="tv-menu-item-left">New Chart Tab (AAPL · 1D)</span>
              <span class="tv-menu-shortcut">Ctrl+T</span>
            </div>
            <div class="tv-menu-item" onClick={() => { props.onOpenPineFile(); setMenuOpen(false); }}>
              <span class="tv-menu-item-left">Open Pine Script® (.pine)…</span>
              <span class="tv-menu-shortcut">Ctrl+O</span>
            </div>
            <div class="tv-menu-item" onClick={() => { props.onTakeScreenshot(); setMenuOpen(false); }}>
              <span class="tv-menu-item-left">Save Chart Snapshot…</span>
              <span class="tv-menu-shortcut">Alt+S</span>
            </div>
            <div class="tv-menu-sep" />
            <div class="tv-menu-item" onClick={() => { props.onOpenDataSettings(); setMenuOpen(false); }}>
              <span class="tv-menu-item-left">OpenBB Multi-Source Data Settings…</span>
            </div>
            <div class="tv-menu-item" onClick={() => { props.onToggleTheme(); setMenuOpen(false); }}>
              <span class="tv-menu-item-left">
                Color Theme: {props.theme === 'dark' ? 'Dark (#131722)' : 'Light (#FFFFFF)'}
              </span>
            </div>
            <div class="tv-menu-item" onClick={() => { props.onSaveLayoutNow(); setMenuOpen(false); }}>
              <span class="tv-menu-item-left" style={{ color: 'var(--tv-up)', 'font-weight': '600' }}>Save Layout Now</span>
              <span class="tv-menu-shortcut">Ctrl+S</span>
            </div>
            <div class="tv-menu-item" onClick={() => { props.onResetDefaultLayout(); setMenuOpen(false); }}>
              <span class="tv-menu-item-left">Reset Layout to Default (AAPL · 1D)</span>
            </div>
            <div class="tv-menu-item" onClick={() => { void window.tradingVelaDesktop?.toggleFullScreen(); setMenuOpen(false); }}>
              <span class="tv-menu-item-left">Toggle Fullscreen</span>
              <span class="tv-menu-shortcut">F11</span>
            </div>
            <div class="tv-menu-item" onClick={() => { void window.tradingVelaDesktop?.zoom(0); setMenuOpen(false); }}>
              <span class="tv-menu-item-left">Reset UI Zoom (100%)</span>
              <span class="tv-menu-shortcut">Ctrl+0</span>
            </div>
            <div class="tv-menu-item" onClick={() => { void window.tradingVelaDesktop?.toggleDevTools(); setMenuOpen(false); }}>
              <span class="tv-menu-item-left">Developer Tools (Chromium)</span>
              <span class="tv-menu-shortcut">F12</span>
            </div>
            <div class="tv-menu-sep" />
            <div class="tv-menu-item" onClick={() => { setMenuOpen(false); props.onRequestAppClose(); }}>
              <span class="tv-menu-item-left" style={{ color: 'var(--tv-down)' }}>Save Layout & Exit TradingVela</span>
              <span class="tv-menu-shortcut">Alt+F4</span>
            </div>
          </div>
        </Show>
      </div>

      <div class="tv-tabs-strip">
        <For each={props.tabs}>
          {(tab) => {
            const isUp = () => (tab.changePercent ?? 0) >= 0;
            return (
              <div
                class={`tv-tab ${tab.id === props.activeTabId ? 'active' : ''}`}
                onClick={() => props.onSelectTab(tab.id)}
              >
                <span class="tv-tab-ticker">{tab.symbol.shortName ?? tab.symbol.ticker}</span>
                <span class="tv-tab-tf">{tab.period.text}</span>
                <Show when={tab.lastPrice != null}>
                  <span class={`tv-tab-price ${isUp() ? 'up' : 'down'}`}>
                    {tab.lastPrice!.toLocaleString(undefined, {
                      minimumFractionDigits: tab.symbol.pricePrecision ?? 2,
                      maximumFractionDigits: tab.symbol.pricePrecision ?? 2,
                    })}
                  </span>
                </Show>
                <Show when={props.tabs.length > 1}>
                  <button
                    type="button"
                    class="tv-tab-close"
                    title="Close Tab"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onCloseTab(tab.id);
                    }}
                  >
                    ✕
                  </button>
                </Show>
              </div>
            );
          }}
        </For>
        <button type="button" class="tv-new-tab-btn" title="New Chart Tab (Ctrl+T)" onClick={props.onNewTab}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            <path d="M6.3 1.5h1.4v4.8h4.8v1.4H7.7v4.8H6.3V7.7H1.5V6.3h4.8V1.5Z" />
          </svg>
        </button>
      </div>

      <div class="tv-titlebar-drag-spacer" />

      <div class="tv-window-controls">
        <button
          type="button"
          class="tv-win-btn minimize"
          title="Minimize"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            if (window.tradingVelaDesktop) {
              void window.tradingVelaDesktop.minimize();
            }
          }}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
            <rect x="0" y="4.5" width="10" height="1.2" />
          </svg>
        </button>
        <button
          type="button"
          class="tv-win-btn maximize"
          title={isMaximized() ? 'Restore Down' : 'Maximize'}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={async () => {
            if (window.tradingVelaDesktop) {
              const max = await window.tradingVelaDesktop.toggleMaximize();
              setIsMaximized(max);
            }
          }}
        >
          <Show
            when={isMaximized()}
            fallback={
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.2">
                <rect x="1" y="1" width="8" height="8" />
              </svg>
            }
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.2">
              <path d="M3 1h6v6H7M1 3h6v6H1z" />
            </svg>
          </Show>
        </button>
        <button
          type="button"
          class="tv-win-btn close"
          title="Save Layout & Close Application"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => props.onRequestAppClose()}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
            <path d="M1.2.5 5 4.3 8.8.5l.7.7L5.7 5l3.8 3.8-.7.7L5 5.7 1.2 9.5l-.7-.7L4.3 5 .5 1.2l.7-.7Z" />
          </svg>
        </button>
      </div>
    </header>
  );
};

export default DesktopTitleBar;
