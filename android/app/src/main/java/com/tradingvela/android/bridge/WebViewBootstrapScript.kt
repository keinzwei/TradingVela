package com.tradingvela.android.bridge

/**
 * Injected early into Chromium WebView so TradingVela's SolidJS + Vela + PineTS bundle:
 *  1. Detects Android Hybrid Mode (hiding desktop titlebar/sidebars to match TradingView Android 99.9%).
 *  2. Uses window.tradingVelaDesktop backed by Kotlin + OkHttp Cloudflare 1.1.1.1 DoH.
 *  3. Routes TradingView and Yahoo Finance WebSockets through NativeWebSocketProxy with spoofed headers.
 */
object WebViewBootstrapScript {
    fun build(initialTheme: String): String = """
(function() {
  if (window.__TV_ANDROID_BOOTSTRAPPED__) return;
  window.__TV_ANDROID_BOOTSTRAPPED__ = true;
  window.__TRADINGVELA_ANDROID_HYBRID__ = true;
  window.__TRADINGVELA_INITIAL_THEME__ = '$initialTheme';
  document.documentElement.setAttribute('data-theme', '$initialTheme');
  document.documentElement.setAttribute('data-platform', 'android');

  // ── 1. Async Promise Callback Registry ──
  const pending = new Map();
  let nextReqId = 1;
  window.__tvAndroidResolve = function(reqId, ok, payloadJson) {
    const entry = pending.get(reqId);
    if (!entry) return;
    pending.delete(reqId);
    let parsed = null;
    try { parsed = payloadJson ? JSON.parse(payloadJson) : null; } catch (_) { parsed = payloadJson; }
    if (ok) entry.resolve(parsed);
    else entry.reject(new Error(typeof parsed === 'string' ? parsed : (parsed && parsed.error) || 'Native bridge error'));
  };

  function callNativeAsync(methodName, payloadObj) {
    return new Promise((resolve, reject) => {
      const reqId = 'req_' + (nextReqId++);
      pending.set(reqId, { resolve, reject });
      try {
        window.TradingVelaAndroidNative[methodName](reqId, JSON.stringify(payloadObj || {}));
      } catch (err) {
        pending.delete(reqId);
        reject(err);
      }
    });
  }

  // ── 2. Electron-Compatible window.tradingVelaDesktop Bridge ──
  window.tradingVelaDesktop = {
    isElectron: false,
    isAndroid: true,
    platform: 'android',
    minimize: async () => {},
    toggleMaximize: async () => true,
    close: async () => {},
    getWindowState: async () => ({ isMaximized: true, isFullScreen: false }),
    toggleFullScreen: async () => false,
    toggleDevTools: async () => {},
    reload: async () => { window.location.reload(); },
    zoom: async () => 1,
    loadLayout: () => callNativeAsync('loadLayout', {}),
    saveLayout: (jsonStr) => callNativeAsync('saveLayout', { json: jsonStr }),
    saveLayoutSync: (jsonStr) => {
      try {
        const res = window.TradingVelaAndroidNative.saveLayoutSync(String(jsonStr || ''));
        return JSON.parse(res);
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    },
    fetchJson: (options) => callNativeAsync('fetchJson', options || {}),
    getDnsStatus: () => callNativeAsync('getDnsStatus', {}),
    getOpenBBStatus: (baseUrl) => callNativeAsync('getOpenBBStatus', { baseUrl: baseUrl || 'http://127.0.0.1:6900' }),
    startOpenBBServer: async (baseUrl) => ({
      running: false,
      managed: false,
      baseUrl: baseUrl || 'http://127.0.0.1:6900',
      message: 'Local Python OpenBB is desktop-only; Direct Multi-Source Live WS active on Android.'
    }),
    stopOpenBBServer: async () => false,
    openPineFile: () => callNativeAsync('openPineFile', {}),
    savePineFile: (defaultName, content) => callNativeAsync('savePineFile', { defaultName, content }),
    saveScreenshot: (defaultName, dataUrl) => callNativeAsync('saveScreenshot', { defaultName, dataUrl }),
    copyImageToClipboard: (dataUrl) => callNativeAsync('copyImageToClipboard', { dataUrl }),
    openExternal: (url) => callNativeAsync('openExternal', { url }),
    onWindowStateChange: () => () => {},
    onBeforeClose: () => () => {}
  };

  // ── 3. Transparent OkHttp WebSocket Proxy for TradingView & Yahoo Finance ──
  const NativeWebSocket = window.WebSocket;
  const proxiedSockets = new Map();
  let wsSeq = 1;

  window.__tvNativeWsDispatch = function(id, evt, data) {
    const sock = proxiedSockets.get(id);
    if (!sock) return;
    if (evt === 'open') {
      sock.readyState = 1;
      const e = { type: 'open', target: sock };
      if (typeof sock.onopen === 'function') sock.onopen(e);
      sock._emit('open', e);
    } else if (evt === 'message') {
      const e = { type: 'message', data: data, target: sock };
      if (typeof sock.onmessage === 'function') sock.onmessage(e);
      sock._emit('message', e);
    } else if (evt === 'error') {
      const e = { type: 'error', message: data, target: sock };
      if (typeof sock.onerror === 'function') sock.onerror(e);
      sock._emit('error', e);
    } else if (evt === 'close') {
      sock.readyState = 3;
      proxiedSockets.delete(id);
      let info = { code: 1000, reason: '' };
      try { info = JSON.parse(data || '{}'); } catch (_) {}
      const e = { type: 'close', code: info.code || 1000, reason: info.reason || '', target: sock };
      if (typeof sock.onclose === 'function') sock.onclose(e);
      sock._emit('close', e);
    }
  };

  function AndroidProxiedWebSocket(url, protocols) {
    const lower = String(url || '').toLowerCase();
    const needsHeaderSpoof = lower.includes('tradingview.com') || lower.includes('yahoo.com');
    if (!needsHeaderSpoof || !window.TradingVelaAndroidNative) {
      return protocols ? new NativeWebSocket(url, protocols) : new NativeWebSocket(url);
    }
    const id = 'ws_' + (wsSeq++);
    const listeners = { open: [], message: [], error: [], close: [] };
    this.url = String(url);
    this.readyState = 0; // CONNECTING
    this.bufferedAmount = 0;
    this.onopen = null;
    this.onmessage = null;
    this.onerror = null;
    this.onclose = null;
    this.addEventListener = function(type, fn) {
      if (listeners[type] && typeof fn === 'function') listeners[type].push(fn);
    };
    this.removeEventListener = function(type, fn) {
      if (!listeners[type]) return;
      listeners[type] = listeners[type].filter((x) => x !== fn);
    };
    this._emit = function(type, event) {
      (listeners[type] || []).forEach((fn) => { try { fn(event); } catch (_) {} });
    };
    this.send = function(payload) {
      if (this.readyState !== 1) return;
      window.TradingVelaAndroidNative.wsSend(id, String(payload));
    };
    this.close = function(code, reason) {
      this.readyState = 2;
      proxiedSockets.delete(id);
      window.TradingVelaAndroidNative.wsClose(id, code || 1000, String(reason || ''));
    };
    proxiedSockets.set(id, this);
    window.TradingVelaAndroidNative.wsOpen(id, String(url));
  }
  AndroidProxiedWebSocket.CONNECTING = 0;
  AndroidProxiedWebSocket.OPEN = 1;
  AndroidProxiedWebSocket.CLOSING = 2;
  AndroidProxiedWebSocket.CLOSED = 3;
  window.WebSocket = AndroidProxiedWebSocket;
})();
""".trimIndent()
}
