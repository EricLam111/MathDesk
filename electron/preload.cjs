const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mathDeskDesktop', {
  isDesktop: true,
  loadStore: () => ipcRenderer.invoke('store:load'),
  saveStorePatch: (patch) => ipcRenderer.invoke('store:savePatch', patch),
  onStoreUpdated: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('store:updated', listener);
    return () => ipcRenderer.removeListener('store:updated', listener);
  },
  onNavigateView: (callback) => {
    const listener = (_event, view) => callback(view);
    ipcRenderer.on('app:navigate', listener);
    return () => ipcRenderer.removeListener('app:navigate', listener);
  },
  onDrawerToggleRequest: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('drawer:toggle-request', listener);
    return () => ipcRenderer.removeListener('drawer:toggle-request', listener);
  },
  pingLocalAi: (config) => ipcRenderer.invoke('ai:ping', config),
  chatLocalAi: (payload) => ipcRenderer.invoke('ai:chat', payload),
  embedLocalAi: (payload) => ipcRenderer.invoke('ai:embed', payload),
  setDrawerExpanded: (expanded) => ipcRenderer.invoke('drawer:setExpanded', expanded),
  openMainWindow: (view) => ipcRenderer.invoke('app:openMain', view),
  toggleDrawer: () => ipcRenderer.invoke('drawer:toggle'),
  getAutoStart: () => ipcRenderer.invoke('app:getAutoStart'),
  setAutoStart: (enabled) => ipcRenderer.invoke('app:setAutoStart', enabled),
  createDesktopShortcut: () => ipcRenderer.invoke('app:createDesktopShortcut'),
  getDefaultPaths: () => ipcRenderer.invoke('app:getDefaultPaths'),
});
