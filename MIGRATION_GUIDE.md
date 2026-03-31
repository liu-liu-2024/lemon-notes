# 数据库迁移指南

从 **IndexedDB**（依赖端口）迁移到 **Electron Store**（基于文件，不依赖端口）

---

## 🎯 迁移的好处

| 对比项 | IndexedDB（旧） | Electron Store（新） |
|--------|-----------------|---------------------|
| **端口依赖** | ❌ 依赖端口（换端口=新数据库） | ✅ 不依赖端口 |
| **数据位置** | 浏览器缓存目录 | 应用数据目录 |
| **可读性** | ❌ 二进制格式 | ✅ JSON格式（可直接编辑） |
| **备份** | 困难 | 简单（复制JSON文件） |
| **性能** | 中等 | 快速 |
| **迁移** | 困难 | 简单 |

---

## 📋 迁移步骤

### 步骤1: 确认数据完整性

1. 打开柠檬笔记应用
2. 按 `F12` 打开开发者工具
3. 在控制台运行诊断脚本：

```javascript
(async function diagnose() {
  const stores = [
    { name: '主题', store: localforage.createInstance({ name: 'lemon', storeName: 'themes' }) },
    { name: '笔记', store: localforage.createInstance({ name: 'lemon', storeName: 'notes' }) },
  ];

  for (const { name, store } of stores) {
    const data = await store.getItem('all') || [];
    console.log(`${name}: ${data.length} 条记录`);
  }
})();
```

✅ 确认显示有数据后继续。

---

### 步骤2: 更新 preload.js

打开 `preload.js`，添加 Electron Store API：

```javascript
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // ... 现有 API ...

  // 新增：数据 API
  data: {
    // 导入所有数据
    importAll: (data) => ipcRenderer.invoke('data:import-all', data),

    // 导出所有数据
    exportAll: () => ipcRenderer.invoke('data:export-all'),

    // 获取存储路径
    getStorePath: () => ipcRenderer.invoke('data:get-path'),

    // 主题操作
    createTheme: (name) => ipcRenderer.invoke('theme:create', name),
    getAllThemes: () => ipcRenderer.invoke('theme:get-all'),
    updateTheme: (id, updates) => ipcRenderer.invoke('theme:update', id, updates),
    deleteTheme: (id) => ipcRenderer.invoke('theme:delete', id),

    // 笔记操作
    createNote: (themeId, title) => ipcRenderer.invoke('note:create', themeId, title),
    getAllNotes: () => ipcRenderer.invoke('note:get-all'),
    getNotesByTheme: (themeId) => ipcRenderer.invoke('note:get-by-theme', themeId),
    updateNote: (id, updates) => ipcRenderer.invoke('note:update', id, updates),
    deleteNote: (id) => ipcRenderer.invoke('note:delete', id),
  },
});
```

---

### 步骤3: 更新 main.js

在 `main.js` 中注册 IPC 处理器：

```javascript
const { app, BrowserWindow, ipcMain } = require('electron');
const {
  themeService,
  noteService,
  attachmentService,
  dataService,
} = require('./src/services/dataService.electron');

// 在 app.whenReady() 之后注册

// 数据管理
ipcMain.handle('data:import-all', async (event, data) => {
  try {
    dataService.importAll(data);
    return { success: true, path: dataService.getStorePath() };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('data:export-all', async () => {
  return dataService.exportAll();
});

ipcMain.handle('data:get-path', async () => {
  return dataService.getStorePath();
});

// 主题管理
ipcMain.handle('theme:create', async (event, name) => {
  return themeService.create(name);
});

ipcMain.handle('theme:get-all', async () => {
  return themeService.getAll();
});

ipcMain.handle('theme:update', async (event, id, updates) => {
  return themeService.update(id, updates);
});

ipcMain.handle('theme:delete', async (event, id) => {
  return themeService.delete(id);
});

// 笔记管理
ipcMain.handle('note:create', async (event, themeId, title) => {
  return noteService.create(themeId, title);
});

ipcMain.handle('note:get-all', async () => {
  return noteService.getAll();
});

ipcMain.handle('note:get-by-theme', async (event, themeId) => {
  return noteService.getByThemeId(themeId);
});

ipcMain.handle('note:update', async (event, id, updates) => {
  return noteService.update(id, updates);
});

ipcMain.handle('note:delete', async (event, id) => {
  return noteService.delete(id);
});
```

---

### 步骤4: 运行迁移脚本

1. 重启应用（使新的 preload.js 和 main.js 生效）
2. 打开开发者工具（F12）
3. 在控制台粘贴迁移脚本（从 `migrate-to-electron-store.js` 复制）
4. 运行 `migrateData()`

控制台会显示迁移进度：

```
🔄 开始数据迁移...
📖 从 IndexedDB 读取数据...
✅ 读取完成:
   - 主题: 5 条
   - 笔记: 20 条
   - 附件: 10 条
💾 保存到 Electron Store...
✅ 迁移成功！
📁 数据已保存到: C:\Users\你的用户名\AppData\Roaming\lemon-app\lemon-data\lemon-data.json
💾 迁移前的备份已下载到"下载"文件夹
🎉 迁移完成！
```

---

### 步骤5: 更新前端代码

创建新的数据服务适配器 `src/services/dataService.adapter.js`：

```javascript
/**
 * 数据服务适配器
 * 统一 API，自动选择 Electron Store 或 IndexedDB
 */

const useElectronStore = !!window.electronAPI?.data;

export const themeService = {
  async create(name) {
    if (useElectronStore) {
      return await window.electronAPI.data.createTheme(name);
    } else {
      // 保留原 IndexedDB 实现作为后备
      const { themeService } = await import('./dataService.js');
      return await themeService.create(name);
    }
  },

  async getAll() {
    if (useElectronStore) {
      return await window.electronAPI.data.getAllThemes();
    } else {
      const { themeService } = await import('./dataService.js');
      return await themeService.getAll();
    }
  },

  // ... 其他方法类似
};

export const noteService = {
  async create(themeId, title) {
    if (useElectronStore) {
      return await window.electronAPI.data.createNote(themeId, title);
    } else {
      const { noteService } = await import('./dataService.js');
      return await noteService.create(themeId, title);
    }
  },

  // ... 其他方法
};
```

在 `App.jsx` 中更新导入：

```javascript
// 旧的
// import { themeService, noteService } from './services/dataService.js';

// 新的
import { themeService, noteService } from './services/dataService.adapter.js';
```

---

### 步骤6: 测试验证

1. 重启应用
2. 检查所有主题和笔记是否显示
3. 创建新主题和笔记，确认可以保存
4. 检查数据文件位置：

**Windows**:
```
C:\Users\你的用户名\AppData\Roaming\lemon-app\lemon-data\lemon-data.json
```

**macOS**:
```
~/Library/Application Support/lemon-app/lemon-data/lemon-data.json
```

**Linux**:
```
~/.config/lemon-app/lemon-data/lemon-data.json
```

---

## 🔙 回滚方案

如果迁移出现问题，可以回滚：

### 方案1: 使用迁移前的备份

迁移时自动下载了备份文件 `lemon-backup-before-migration-*.json`

1. 在控制台运行：

```javascript
// 从文件选择器读取备份
const input = document.createElement('input');
input.type = 'file';
input.accept = '.json';
input.onchange = async (e) => {
  const file = e.target.files[0];
  const text = await file.text();
  const data = JSON.parse(text);

  // 恢复到 IndexedDB
  const themeStore = localforage.createInstance({ name: 'lemon', storeName: 'themes' });
  const noteStore = localforage.createInstance({ name: 'lemon', storeName: 'notes' });

  await themeStore.setItem('all', data.themes);
  await noteStore.setItem('all', data.notes);

  console.log('✅ 数据已恢复到 IndexedDB');
  location.reload();
};
input.click();
```

### 方案2: 从 Electron Store 导出后重新导入

```javascript
// 导出当前数据
const data = await window.electronAPI.data.exportAll();
console.log('导出的数据:', data);

// 保存到文件
const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
const url = URL.createObjectURL(blob);
const link = document.createElement('a');
link.href = url;
link.download = 'current-data.json';
link.click();
```

---

## 🎉 迁移后的好处

✅ **端口无关**: 随便改端口，数据不丢失
✅ **易备份**: 直接复制 JSON 文件
✅ **易调试**: 可以直接查看和编辑数据文件
✅ **性能更好**: 文件读写比 IndexedDB 快
✅ **易迁移**: 换电脑只需复制数据文件

---

## 📁 数据文件位置

迁移后，所有数据存储在：

```
{用户数据目录}/lemon-app/lemon-data/lemon-data.json
```

内容格式：

```json
{
  "themes": [...],
  "notes": [...],
  "attachments": [...],
  "ai_models": [...],
  "api_keys": [...],
  "ai_conversations": [...]
}
```

可以直接用文本编辑器打开查看和编辑！

---

## ⚠️ 注意事项

1. **迁移前务必备份**（脚本会自动下载备份）
2. **迁移期间不要关闭应用**
3. **迁移完成后重启应用**
4. **验证数据完整性后再删除旧数据**

---

## 🆘 遇到问题？

如果迁移失败或遇到问题：

1. 查看控制台错误信息
2. 检查备份文件是否已下载
3. 使用备份恢复数据
4. 提 Issue 寻求帮助

---

**迁移完成后，你就拥有了一个不依赖端口的数据库系统！** 🎉
