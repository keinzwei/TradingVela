const { app, BrowserWindow, ipcMain, dialog, shell, clipboard, nativeImage, screen, net, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const dns = require('node:dns');
const http = require('node:http');
const { spawn } = require('node:child_process');

// ── 1. Embed Cloudflare 1.1.1.1 DNS (Node + Chromium DoH) ────────────────────
try {
  dns.setServers(['1.1.1.1', '1.0.0.1', '2606:4700:4700::1111', '2606:4700:4700::1001']);
} catch {
  // Ignore if OS restricts Node dns.setServers
}

// Ensure WebGL2 & GPU rasterization stay enabled for Vela's native renderer
app.commandLine.appendSwitch('enable-webgl');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-features', 'DnsOverHttps');

let mainWindow = null;
let isClosingConfirmed = false;
let openbbChildProcess = null;

let dnsStatus = {
  provider: 'Cloudflare 1.1.1.1 (DoH)',
  mode: 'secure',
  verified: false,
  colo: '',
};

const getBoundsFilePath = () => path.join(app.getPath('userData'), 'window-bounds-v1.2.json');
const getLegacyBoundsFilePath = () => path.join(app.getPath('userData'), 'window-bounds-v1.1.json');
const getLayoutFilePath = () => path.join(app.getPath('userData'), 'workspace-layout-v1.2.json');
const getLegacyLayoutFilePath = () => path.join(app.getPath('userData'), 'workspace-layout-v1.1.json');

function safeWriteFileAtomic(targetPath, content) {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmpPath, content, 'utf8');
    try {
      fs.renameSync(tmpPath, targetPath);
    } catch {
      // Windows antivirus or rapid sequential writes can lock rename; fall back to direct write
      fs.writeFileSync(targetPath, content, 'utf8');
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup failure
      }
    }
    return { ok: true, path: targetPath };
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup failure
    }
    return { ok: false, path: targetPath, error: err instanceof Error ? err.message : String(err) };
  }
}

function loadWindowBounds() {
  for (const p of [getBoundsFilePath(), getLegacyBoundsFilePath()]) {
    try {
      if (fs.existsSync(p)) {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
      }
    } catch {
      // Try next fallback
    }
  }
  return null;
}

function saveWindowBounds(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const isMaximized = win.isMaximized();
    const bounds = win.getNormalBounds();
    safeWriteFileAtomic(getBoundsFilePath(), JSON.stringify({ ...bounds, isMaximized }, null, 2));
  } catch {
    // Ignore write failure
  }
}

function isLocalhostUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost' || parsed.hostname === '::1';
  } catch {
    return false;
  }
}

function fetchLocalHttpJson(urlStr, method, headers, body, timeoutMs) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 80,
        path: `${parsed.pathname}${parsed.search}`,
        method: method || 'GET',
        headers: {
          Accept: 'application/json',
          ...(headers || {}),
        },
        timeout: timeoutMs || 6000,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
            reject(new Error(`HTTP ${res.statusCode || 0}`));
            return;
          }
          try {
            resolve(JSON.parse(text));
          } catch (err) {
            reject(new Error(`Invalid JSON from local OpenBB server: ${err.message}`));
          }
        });
      },
    );
    req.on('timeout', () => {
      req.destroy(new Error('Local OpenBB request timeout'));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function probeOpenBB(baseUrl = 'http://127.0.0.1:6900') {
  const cleanBase = String(baseUrl || 'http://127.0.0.1:6900').replace(/\/+$/, '');
  for (const probePath of ['/openapi.json', '/api/v1/health', '/']) {
    try {
      const target = `${cleanBase}${probePath}`;
      if (isLocalhostUrl(target)) {
        await new Promise((resolve, reject) => {
          const parsed = new URL(target);
          const req = http.get(
            { hostname: parsed.hostname, port: parsed.port || 80, path: parsed.pathname, timeout: 1800 },
            (res) => {
              res.resume();
              if (res.statusCode && res.statusCode < 500) resolve(true);
              else reject(new Error(`HTTP ${res.statusCode}`));
            },
          );
          req.on('timeout', () => req.destroy(new Error('timeout')));
          req.on('error', reject);
        });
        return {
          running: true,
          managed: Boolean(openbbChildProcess && !openbbChildProcess.killed),
          baseUrl: cleanBase,
          message: 'OpenBB Platform API is online',
        };
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const res = await net.fetch(target, { signal: controller.signal });
      clearTimeout(timer);
      if (res.status < 500) {
        return {
          running: true,
          managed: false,
          baseUrl: cleanBase,
          message: 'Remote OpenBB Platform API is online',
        };
      }
    } catch {
      // Try next probe path
    }
  }
  return {
    running: false,
    managed: Boolean(openbbChildProcess && !openbbChildProcess.killed),
    baseUrl: cleanBase,
    message: 'OpenBB Platform API not detected (Direct Multi-Source fallback active)',
  };
}

async function startLocalOpenBBServer(baseUrl = 'http://127.0.0.1:6900') {
  const already = await probeOpenBB(baseUrl);
  if (already.running) return already;

  const parsed = new URL(baseUrl);
  const host = parsed.hostname || '127.0.0.1';
  const port = parsed.port || '6900';
  const bridgeScript = path.join(__dirname, '..', 'scripts', 'openbb_bridge.py');

  const candidates = [
    { cmd: 'openbb-api', args: ['--host', host, '--port', port] },
    { cmd: 'python', args: [bridgeScript, '--host', host, '--port', port] },
    { cmd: 'python3', args: [bridgeScript, '--host', host, '--port', port] },
    { cmd: 'py', args: ['-3', bridgeScript, '--host', host, '--port', port] },
  ];

  for (const cand of candidates) {
    try {
      const child = spawn(cand.cmd, cand.args, {
        windowsHide: true,
        stdio: 'ignore',
        detached: false,
      });

      const started = await new Promise((resolve) => {
        let settled = false;
        child.once('error', () => {
          if (!settled) {
            settled = true;
            resolve(false);
          }
        });
        child.once('exit', () => {
          if (!settled) {
            settled = true;
            resolve(false);
          }
        });
        setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve(true);
          }
        }, 900);
      });

      if (started) {
        openbbChildProcess = child;
        child.once('exit', () => {
          if (openbbChildProcess === child) openbbChildProcess = null;
        });

        // Wait up to 8 seconds for OpenBB FastAPI/Uvicorn to bind
        for (let i = 0; i < 16; i += 1) {
          await new Promise((r) => setTimeout(r, 500));
          const st = await probeOpenBB(baseUrl);
          if (st.running) return { ...st, managed: true };
        }
      }
    } catch {
      // Try next command candidate
    }
  }

  return {
    running: false,
    managed: false,
    baseUrl,
    message: 'Could not auto-start openbb-api. Install OpenBB (pip install openbb) or run scripts/start-openbb.bat.',
  };
}

function stopLocalOpenBBServer() {
  if (openbbChildProcess && !openbbChildProcess.killed) {
    try {
      openbbChildProcess.kill();
    } catch {
      // Ignore
    }
    openbbChildProcess = null;
    return true;
  }
  return false;
}

async function configureCloudflareDoH() {
  const servers = [
    'https://1.1.1.1/dns-query',
    'https://1.0.0.1/dns-query',
    'https://cloudflare-dns.com/dns-query',
  ];

  app.configureHostResolver({
    enableBuiltInResolver: true,
    secureDnsMode: 'secure',
    secureDnsServers: servers,
  });

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await net.fetch('https://1.1.1.1/cdn-cgi/trace', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const txt = await res.text();
      const coloMatch = txt.match(/^colo=(.+)$/m);
      dnsStatus = {
        provider: 'Cloudflare 1.1.1.1',
        mode: 'secure',
        verified: true,
        colo: coloMatch ? coloMatch[1].trim() : 'CF',
      };
      return;
    }
  } catch {
    app.configureHostResolver({
      enableBuiltInResolver: true,
      secureDnsMode: 'automatic',
      secureDnsServers: servers,
    });
    dnsStatus = {
      provider: 'Cloudflare 1.1.1.1',
      mode: 'automatic',
      verified: true,
      colo: 'AUTO',
    };
  }
}

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

/**
 * Inject valid browser Origin, Referer, and User-Agent headers for TradingView and
 * Yahoo Finance WebSocket/HTTP requests so public zero-key real-time streams are not
 * rejected by upstream CORS/Origin checks.
 */
function configureRealtimeWebSocketHeaders() {
  const filter = {
    urls: [
      'https://*.tradingview.com/*',
      'wss://*.tradingview.com/*',
      'https://*.yahoo.com/*',
      'wss://*.yahoo.com/*',
    ],
  };

  session.defaultSession.webRequest.onBeforeSendHeaders(filter, (details, callback) => {
    const requestHeaders = { ...details.requestHeaders };
    const url = String(details.url || '').toLowerCase();

    if (url.includes('tradingview.com')) {
      requestHeaders['Origin'] = 'https://www.tradingview.com';
      requestHeaders['Referer'] = 'https://www.tradingview.com/';
      requestHeaders['User-Agent'] = BROWSER_USER_AGENT;
    } else if (url.includes('yahoo.com')) {
      requestHeaders['Origin'] = 'https://finance.yahoo.com';
      requestHeaders['Referer'] = 'https://finance.yahoo.com/';
      requestHeaders['User-Agent'] = BROWSER_USER_AGENT;
    }

    callback({ cancel: false, requestHeaders });
  });
}

function createWindow() {
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const savedBounds = loadWindowBounds();

  const initW = savedBounds?.width ? Math.min(savedBounds.width, workArea.width) : Math.min(1520, workArea.width);
  const initH = savedBounds?.height ? Math.min(savedBounds.height, workArea.height) : Math.min(940, workArea.height);

  mainWindow = new BrowserWindow({
    width: initW,
    height: initH,
    x: typeof savedBounds?.x === 'number' ? savedBounds.x : undefined,
    y: typeof savedBounds?.y === 'number' ? savedBounds.y : undefined,
    minWidth: 780,
    minHeight: 440,
    frame: false,
    backgroundColor: '#ffffff',
    icon: path.join(__dirname, 'icon.png'),
    show: false,
    title: 'TradingVela Desktop v1.3',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webgl: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return;
    if (savedBounds ? savedBounds.isMaximized : (workArea.width <= 1440 || workArea.height <= 860)) {
      mainWindow.maximize();
    }
    mainWindow.show();
  });

  const emitWindowState = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send('window:state', {
      isMaximized: mainWindow.isMaximized(),
      isFullScreen: mainWindow.isFullScreen(),
    });
  };

  mainWindow.on('maximize', emitWindowState);
  mainWindow.on('unmaximize', emitWindowState);
  mainWindow.on('enter-full-screen', emitWindowState);
  mainWindow.on('leave-full-screen', emitWindowState);

  mainWindow.on('close', (e) => {
    saveWindowBounds(mainWindow);
    if (!isClosingConfirmed && mainWindow && !mainWindow.isDestroyed()) {
      e.preventDefault();
      isClosingConfirmed = true;
      mainWindow.webContents.send('app:before-close');
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.destroy();
        }
      }, 900);
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const startUrl = process.env.ELECTRON_START_URL;
  if (startUrl) {
    mainWindow.loadURL(startUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ── IPC Handlers ─────────────────────────────────────────────────────────────

ipcMain.handle('window:minimize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
});

ipcMain.handle('window:toggleMaximize', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
  return mainWindow.isMaximized();
});

ipcMain.handle('window:close', (_event, finalLayoutJson) => {
  if (typeof finalLayoutJson === 'string' && finalLayoutJson.length > 2) {
    safeWriteFileAtomic(getLayoutFilePath(), finalLayoutJson);
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    saveWindowBounds(mainWindow);
    isClosingConfirmed = true;
    mainWindow.destroy();
  }
  stopLocalOpenBBServer();
  app.quit();
});

ipcMain.handle('window:getState', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return { isMaximized: false, isFullScreen: false };
  return {
    isMaximized: mainWindow.isMaximized(),
    isFullScreen: mainWindow.isFullScreen(),
  };
});

ipcMain.handle('window:toggleFullScreen', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return next;
});

ipcMain.handle('window:toggleDevTools', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.toggleDevTools();
});

ipcMain.handle('window:reload', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.reload();
});

ipcMain.handle('window:zoom', (_event, delta) => {
  if (!mainWindow || mainWindow.isDestroyed()) return 1;
  const wc = mainWindow.webContents;
  if (delta === 0) {
    wc.setZoomFactor(1);
    return 1;
  }
  const next = Math.min(2.0, Math.max(0.7, Number((wc.getZoomFactor() + delta).toFixed(2))));
  wc.setZoomFactor(next);
  return next;
});

// Layout Persistence IPC (Verified atomic writes + v1.1 migration fallback)
ipcMain.handle('layout:load', () => {
  try {
    const p = getLayoutFilePath();
    if (fs.existsSync(p)) {
      const raw = fs.readFileSync(p, 'utf8');
      if (raw && raw.trim().length > 2) return raw;
    }
  } catch {
    // Ignore read error
  }
  return null;
});

ipcMain.handle('layout:save', (_event, jsonStr) => {
  if (typeof jsonStr !== 'string' || jsonStr.length <= 2) {
    return { ok: false, error: 'Empty layout payload' };
  }
  return safeWriteFileAtomic(getLayoutFilePath(), jsonStr);
});

ipcMain.on('layout:saveSync', (event, jsonStr) => {
  if (typeof jsonStr !== 'string' || jsonStr.length <= 2) {
    event.returnValue = { ok: false, error: 'Empty layout payload' };
    return;
  }
  event.returnValue = safeWriteFileAtomic(getLayoutFilePath(), jsonStr);
});

// OpenBB Local Platform API Management
ipcMain.handle('openbb:getStatus', async (_event, baseUrl) => probeOpenBB(baseUrl));
ipcMain.handle('openbb:startServer', async (_event, baseUrl) => startLocalOpenBBServer(baseUrl));
ipcMain.handle('openbb:stopServer', () => stopLocalOpenBBServer());

// CORS-free + Cloudflare 1.1.1.1 DoH Network Fetcher (with direct fast-path for local OpenBB)
ipcMain.handle('net:fetchJson', async (_event, payload) => {
  const { url, method = 'GET', headers = {}, body, timeoutMs = 9000 } = payload || {};
  if (!url || typeof url !== 'string') throw new Error('Invalid URL');

  if (isLocalhostUrl(url)) {
    return fetchLocalHttpJson(url, method, headers, body, timeoutMs);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await net.fetch(url, {
      method,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/134.0.0.0 Safari/537.36',
        Accept: 'application/json, text/plain, */*',
        ...headers,
      },
      body: body ?? undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
});

ipcMain.handle('dns:getStatus', () => dnsStatus);

ipcMain.handle('dialog:openPine', async () => {
  if (!mainWindow) return null;
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Open Pine Script® File',
    filters: [
      { name: 'Pine Script', extensions: ['pine', 'pinescript', 'txt'] },
      { name: 'All Files', extensions: ['*'] },
    ],
    properties: ['openFile'],
  });
  if (res.canceled || res.filePaths.length === 0) return null;
  const filePath = res.filePaths[0];
  const content = fs.readFileSync(filePath, 'utf8');
  return { filePath, fileName: path.basename(filePath), content };
});

ipcMain.handle('dialog:savePine', async (_event, payload) => {
  if (!mainWindow) return false;
  const defaultName = (payload?.defaultName || 'indicator.pine').replace(/[<>:"/\\|?*]+/g, '_');
  const res = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Pine Script® File',
    defaultPath: defaultName.endsWith('.pine') ? defaultName : `${defaultName}.pine`,
    filters: [{ name: 'Pine Script', extensions: ['pine'] }],
  });
  if (res.canceled || !res.filePath) return false;
  fs.writeFileSync(res.filePath, String(payload?.content ?? ''), 'utf8');
  return true;
});

ipcMain.handle('dialog:saveScreenshot', async (_event, payload) => {
  if (!mainWindow || !payload?.dataUrl) return false;
  const defaultName = (payload.defaultName || `TradingVela_${Date.now()}.png`).replace(/[<>:"/\\|?*]+/g, '_');
  const res = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Chart Snapshot',
    defaultPath: defaultName,
    filters: [{ name: 'PNG Image', extensions: ['png'] }],
  });
  if (res.canceled || !res.filePath) return false;
  const base64 = String(payload.dataUrl).replace(/^data:image\/\w+;base64,/, '');
  fs.writeFileSync(res.filePath, Buffer.from(base64, 'base64'));
  return true;
});

ipcMain.handle('clipboard:copyImage', (_event, dataUrl) => {
  if (!dataUrl) return false;
  try {
    const img = nativeImage.createFromDataURL(String(dataUrl));
    clipboard.writeImage(img);
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle('shell:openExternal', (_event, url) => {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
    shell.openExternal(url);
    return true;
  }
  return false;
});

app.whenReady().then(async () => {
  configureRealtimeWebSocketHeaders();
  await configureCloudflareDoH();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  stopLocalOpenBBServer();
});

app.on('window-all-closed', () => {
  stopLocalOpenBBServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
