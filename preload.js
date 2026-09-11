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

  bibliography: {
    lookup: (params) => ipcRenderer.invoke('bibliography:lookup', params),
    save: (params) => ipcRenderer.invoke('bibliography:save', params),
    openScholar: (params) => ipcRenderer.invoke('bibliography:openScholar', params),
  },

  // 原生菜单栏 API
  menu: {
    onAction: (callback) => {
      const listener = (event, action) => callback(action);
      ipcRenderer.on('menu-action', listener);
      return () => ipcRenderer.removeListener('menu-action', listener);
    },
    updateStatus: (status) => ipcRenderer.send('menu:update-status', status),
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

  // 数据管理 API (Electron Store)
  data: {
    // 数据导入导出
    importAll: (data) => ipcRenderer.invoke('data:import-all', data),
    exportAll: () => ipcRenderer.invoke('data:export-all'),
    getStorePath: () => ipcRenderer.invoke('data:get-path'),

    // 主题操作
    createTheme: (name) => ipcRenderer.invoke('theme:create', name),
    getAllThemes: () => ipcRenderer.invoke('theme:get-all'),
    getThemeById: (id) => ipcRenderer.invoke('theme:get-by-id', id),
    updateTheme: (id, updates) => ipcRenderer.invoke('theme:update', id, updates),
    deleteTheme: (id) => ipcRenderer.invoke('theme:delete', id),

    // 笔记操作
    createNote: (themeId, title) => ipcRenderer.invoke('note:create', themeId, title),
    getAllNotes: () => ipcRenderer.invoke('note:get-all'),
    getNoteById: (id) => ipcRenderer.invoke('note:get-by-id', id),
    getNotesByTheme: (themeId) => ipcRenderer.invoke('note:get-by-theme', themeId),
    updateNote: (id, updates) => ipcRenderer.invoke('note:update', id, updates),
    deleteNote: (id) => ipcRenderer.invoke('note:delete', id),

    // 附件元数据操作
    createAttachment: (noteId, attachment) => ipcRenderer.invoke('attachment-meta:create', noteId, attachment),
    getAllAttachments: () => ipcRenderer.invoke('attachment-meta:get-all'),
    getAttachmentsByNote: (noteId) => ipcRenderer.invoke('attachment-meta:get-by-note', noteId),
    updateAttachment: (id, updates) => ipcRenderer.invoke('attachment-meta:update', id, updates),
    deleteAttachmentMeta: (id) => ipcRenderer.invoke('attachment-meta:delete', id),

    // AI 模型配置
    getAllAIModels: () => ipcRenderer.invoke('ai-model:get-all'),
    saveAIModels: (models) => ipcRenderer.invoke('ai-model:save', models),

    // API 密钥
    getAllAPIKeys: () => ipcRenderer.invoke('api-key:get-all'),
    saveAPIKeys: (keys) => ipcRenderer.invoke('api-key:save', keys),

    // AI 对话历史
    getAllConversations: () => ipcRenderer.invoke('conversation:get-all'),
    saveConversations: (conversations) => ipcRenderer.invoke('conversation:save', conversations),
    getConversationsByNote: (noteId) => ipcRenderer.invoke('conversation:get-by-note', noteId),
  },
});
