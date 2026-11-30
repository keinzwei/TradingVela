const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tradingVelaDesktop', {
  isElectron: true,
  platform: process.platform,
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
  close: (finalLayoutJson) => ipcRenderer.invoke('window:close', finalLayoutJson),
  getWindowState: () => ipcRenderer.invoke('window:getState'),
  toggleFullScreen: () => ipcRenderer.invoke('window:toggleFullScreen'),
  toggleDevTools: () => ipcRenderer.invoke('window:toggleDevTools'),
  reload: () => ipcRenderer.invoke('window:reload'),
  zoom: (delta) => ipcRenderer.invoke('window:zoom', delta),
  loadLayout: () => ipcRenderer.invoke('layout:load'),
  saveLayout: (jsonStr) => ipcRenderer.invoke('layout:save', jsonStr),
  saveLayoutSync: (jsonStr) => ipcRenderer.sendSync('layout:saveSync', jsonStr),
  fetchJson: (options) => ipcRenderer.invoke('net:fetchJson', options),
  getDnsStatus: () => ipcRenderer.invoke('dns:getStatus'),
  getOpenBBStatus: (baseUrl) => ipcRenderer.invoke('openbb:getStatus', baseUrl),
  startOpenBBServer: (baseUrl) => ipcRenderer.invoke('openbb:startServer', baseUrl),
  stopOpenBBServer: () => ipcRenderer.invoke('openbb:stopServer'),
  openPineFile: () => ipcRenderer.invoke('dialog:openPine'),
  savePineFile: (defaultName, content) => ipcRenderer.invoke('dialog:savePine', { defaultName, content }),
  saveScreenshot: (defaultName, dataUrl) => ipcRenderer.invoke('dialog:saveScreenshot', { defaultName, dataUrl }),
  copyImageToClipboard: (dataUrl) => ipcRenderer.invoke('clipboard:copyImage', dataUrl),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  onWindowStateChange: (callback) => {
    const handler = (_event, state) => callback(state);
    ipcRenderer.on('window:state', handler);
    return () => ipcRenderer.removeListener('window:state', handler);
  },
  onBeforeClose: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('app:before-close', handler);
    return () => ipcRenderer.removeListener('app:before-close', handler);
  },
});
