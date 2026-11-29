export interface WindowState {
  isMaximized: boolean;
  isFullScreen: boolean;
}

export interface OpenedPineFile {
  filePath: string;
  fileName: string;
  content: string;
}

export interface DnsStatusInfo {
  provider: string;
  mode: string;
  verified: boolean;
  colo: string;
}

export interface NetFetchOptions {
  url: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
}

export interface TradingVelaDesktopAPI {
  isElectron: boolean;
  platform: string;
  minimize: () => Promise<void>;
  toggleMaximize: () => Promise<boolean>;
  close: (finalLayoutJson?: string) => Promise<void>;
  getWindowState: () => Promise<WindowState>;
  toggleFullScreen: () => Promise<boolean>;
  toggleDevTools: () => Promise<void>;
  reload: () => Promise<void>;
  zoom: (delta: number) => Promise<number>;
  loadLayout: () => Promise<string | null>;
  saveLayout: (jsonStr: string) => Promise<boolean>;
  saveLayoutSync: (jsonStr: string) => boolean;
  fetchJson: <T = unknown>(options: NetFetchOptions) => Promise<T>;
  getDnsStatus: () => Promise<DnsStatusInfo>;
  openPineFile: () => Promise<OpenedPineFile | null>;
  savePineFile: (defaultName: string, content: string) => Promise<boolean>;
  saveScreenshot: (defaultName: string, dataUrl: string) => Promise<boolean>;
  copyImageToClipboard: (dataUrl: string) => Promise<boolean>;
  openExternal: (url: string) => Promise<boolean>;
  onWindowStateChange: (cb: (state: WindowState) => void) => () => void;
  onBeforeClose: (cb: () => void) => () => void;
}

declare global {
  interface Window {
    tradingVelaDesktop?: TradingVelaDesktopAPI;
  }
}
