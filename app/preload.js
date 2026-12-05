const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getVersion: () => require('electron').app.getVersion(),
  platform: process.platform
});
