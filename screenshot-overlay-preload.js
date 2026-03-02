const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlayAPI', {
  onScreenshotData: (callback) => {
    ipcRenderer.once('screenshot:data', (_event, data) => callback(data));
  },
  sendResult: (result) => {
    ipcRenderer.send('screenshot:result', result);
  },
});
