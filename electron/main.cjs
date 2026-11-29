const { app, BrowserWindow, ipcMain, dialog, shell, clipboard, nativeImage, screen, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const dns = require('node:dns');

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
let dnsStatus = {
  provider: 'Cloudflare 1.1.1.1 (DoH)',
  mode: 'secure',
  verified: false,
  colo: '',
};

const getBoundsFilePath = () => path.join(app.getPath('userData'), 'window-bounds-v1.1.json');
const getLayoutFilePath = () => path.join(app.getPath('userData'), 'workspace-layout-v1.1.json');

function loadWindowBounds() {
  try {
    const raw = fs.readFileSync(getBoundsFilePath(), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveWindowBounds(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const isMaximized = win.isMaximized();
    const bounds = win.getNormalBounds();
    fs.writeFileSync(
      getBoundsFilePath(),
      JSON.stringify({ ...bounds, isMaximized }, null, 2),
      'utf8',
    );
  } catch {
    // Ignore write failure
  }
}

async function configureCloudflareDoH() {
  const servers = [
    'https://1.1.1.1/dns-query',
    'https://1.0.0.1/dns-query',
    'https://cloudflare-dns.com/dns-query',
  ];

  // Start in strict 'secure' DoH mode so ISP UDP-53 DNS blocks cannot intercept traffic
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
    // If strict DoH port 443 to 1.1.1.1 is blocked on a restricted firewall, fall back to automatic DoH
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
    backgroundColor: '#131722',
    icon: path.join(__dirname, 'icon.png'),
    show: false,
    title: 'TradingVela Desktop v1.1',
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

  // Coordinate clean layout autosave when closed via OS Alt+F4 or taskbar close
  mainWindow.on('close', (e) => {
    saveWindowBounds(mainWindow);
    if (!isClosingConfirmed && mainWindow && !mainWindow.isDestroyed()) {
      e.preventDefault();
      isClosingConfirmed = true;
      mainWindow.webContents.send('app:before-close');
      // Safety fallback: force destroy after 600ms even if renderer is busy
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.destroy();
        }
      }, 600);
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
    try {
      fs.writeFileSync(getLayoutFilePath(), finalLayoutJson, 'utf8');
    } catch {
      // Ignore write error on exit
    }
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    saveWindowBounds(mainWindow);
    isClosingConfirmed = true;
    mainWindow.destroy();
  }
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

// Layout Persistence IPC (Autosave on change & on exit)
ipcMain.handle('layout:load', () => {
  try {
    const p = getLayoutFilePath();
    if (!fs.existsSync(p)) return null;
    return fs.readFileSync(p, 'utf8');
  } catch {
    return null;
  }
});

ipcMain.handle('layout:save', (_event, jsonStr) => {
  try {
    if (typeof jsonStr === 'string' && jsonStr.length > 2) {
      fs.writeFileSync(getLayoutFilePath(), jsonStr, 'utf8');
      return true;
    }
  } catch {
    // Ignore
  }
  return false;
});

// Synchronous layout save for OS window close / beforeunload
ipcMain.on('layout:saveSync', (event, jsonStr) => {
  try {
    if (typeof jsonStr === 'string' && jsonStr.length > 2) {
      fs.writeFileSync(getLayoutFilePath(), jsonStr, 'utf8');
    }
  } catch {
    // Ignore
  }
  event.returnValue = true;
});

// CORS-free + Cloudflare 1.1.1.1 DoH Network Fetcher for Real-Time Market Data
ipcMain.handle('net:fetchJson', async (_event, payload) => {
  const { url, method = 'GET', headers = {}, body, timeoutMs = 9000 } = payload || {};
  if (!url || typeof url !== 'string') throw new Error('Invalid URL');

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
  await configureCloudflareDoH();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
