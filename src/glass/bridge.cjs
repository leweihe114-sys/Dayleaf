'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('glass', {
  read: () => ipcRenderer.sendSync('glass:read'),
  write: (revision, data) => ipcRenderer.sendSync('glass:write', { revision, data }),
  command: (name, arg) => ipcRenderer.send('glass:command', name, arg),
  listen: (fn) => ipcRenderer.on('glass:change', (_, name, value) => fn(name, value)),
});
