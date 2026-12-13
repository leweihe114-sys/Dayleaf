'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('planner', {
  getDay: (day) => ipcRenderer.invoke('dayperch:get-day', day),
  mutate: (action) => ipcRenderer.invoke('dayperch:mutate', action),
  hidePanel: () => ipcRenderer.invoke('dayperch:hide-panel'),
  hideLauncher: () => ipcRenderer.invoke('dayperch:hide-launcher'),
  getPinned: () => ipcRenderer.invoke('dayperch:get-pinned'),
  setPinned: (value) => ipcRenderer.invoke('dayperch:set-pinned', value),
  setTheme: (theme) => ipcRenderer.invoke('dayperch:set-theme', theme),
  quit: () => ipcRenderer.invoke('dayperch:quit'),
});

// A transparent frameless window does not always expose native resize edges.
window.addEventListener('DOMContentLoaded', () => {
  const grip = document.createElement('div');
  grip.title = '拖动调整窗口大小';
  Object.assign(grip.style, {
    position: 'fixed', bottom: '4px', right: '4px', width: '16px', height: '16px',
    zIndex: '1000', cursor: 'nwse-resize', touchAction: 'none', webkitAppRegion: 'no-drag',
  });
  let start;
  grip.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    start = { x: event.screenX, y: event.screenY, width: window.outerWidth, height: window.outerHeight };
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove', (event) => {
    if (!start || !grip.hasPointerCapture(event.pointerId)) return;
    ipcRenderer.invoke('dayperch:resize-panel', {
      width: start.width + event.screenX - start.x,
      height: start.height + event.screenY - start.y,
    }).catch(console.error);
  });
  grip.addEventListener('lostpointercapture', () => { start = null; });
  document.body.appendChild(grip);
});
