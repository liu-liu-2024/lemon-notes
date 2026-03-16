const { contextBridge, ipcRenderer } = require('electron');

// 安全地暴露 API 到渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  getVersion: () => ipcRenderer.invoke('app:getVersion'),

  // AI 生成 API
  ai: {
    generateText: (params) => ipcRenderer.invoke('ai:generateText', params),
  },

  // 截图 API
  screenshot: {
    startCapture: () => ipcRenderer.invoke('screenshot:startCapture'),
  },

  // 网页抓取 API
  web: {
    fetchUrl: (params) => ipcRenderer.invoke('web:fetchUrl', params),
  },

  // 附件文件操作 API
  attachment: {
    saveFile: (params) => ipcRenderer.invoke('attachment:saveFile', params),
    saveEmbedImage: (params) =>
      ipcRenderer.invoke('attachment:saveEmbedImage', params),
    readFile: (params) => ipcRenderer.invoke('attachment:readFile', params),
    deleteFile: (params) => ipcRenderer.invoke('attachment:deleteFile', params),
    deleteByNoteId: (params) =>
      ipcRenderer.invoke('attachment:deleteByNoteId', params),
    openFile: (params) => ipcRenderer.invoke('attachment:openFile', params),
    saveToDownloads: (params) =>
      ipcRenderer.invoke('attachment:saveToDownloads', params),
    pickAndSave: (params) =>
      ipcRenderer.invoke('attachment:pickAndSave', params),
    extractPdfText: (params) =>
      ipcRenderer.invoke('attachment:extractPdfText', params),
  },
});
