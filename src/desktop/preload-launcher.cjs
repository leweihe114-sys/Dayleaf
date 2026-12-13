'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcher', {
  togglePanel: () => ipcRenderer.invoke('dayperch:toggle-panel'),
  move: (position) => ipcRenderer.invoke('dayperch:move-launcher', position),
  onCountChange: (callback) => {
    ipcRenderer.on('dayperch:count', (_event, count) => callback(count));
  },
  onPanelVisibility: (callback) => {
    ipcRenderer.on('dayperch:panel-visibility', (_event, open) => callback(open));
  },
  onThemeChange: (callback) => {
    ipcRenderer.on('dayperch:theme', (_event, theme) => callback(theme));
  },
});
