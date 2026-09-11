/**
 * 简单的 JSON 文件存储服务
 * 基于文件系统，不依赖端口
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

// 数据文件路径
const DATA_DIR = path.join(app.getPath('userData'), 'lemon-data');
const DATA_FILE = path.join(DATA_DIR, 'lemon-data.json');

// 确保目录存在
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 简单的 Store 实现
class SimpleStore {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const content = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(content);
      }
    } catch (error) {
      console.error('Load data error:', error);
    }
    return {
      themes: [],
      notes: [],
      attachments: [],
      ai_models: [],
      api_keys: [],
      ai_conversations: [],
    };
  }

  save() {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (error) {
      console.error('Save data error:', error);
    }
  }

  get(key, defaultValue = []) {
    return this.data[key] !== undefined ? this.data[key] : defaultValue;
  }

  set(key, value) {
    this.data[key] = value;
    this.save();
  }

  clear() {
    this.data = {
      themes: [],
      notes: [],
      attachments: [],
      ai_models: [],
      api_keys: [],
      ai_conversations: [],
    };
    this.save();
  }

  getPath() {
    return DATA_FILE;
  }
}

const store = new SimpleStore();

// 主题服务
const themeService = {
  create(name) {
    const themes = this.getAll();
    const newTheme = {
      id: Date.now(),
      name,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    themes.push(newTheme);
    store.set('themes', themes);
    return newTheme;
  },

  getAll() {
    return store.get('themes', []);
  },

  getById(id) {
    const themes = this.getAll();
    return themes.find((t) => t.id === id);
  },

  update(id, updates) {
    const themes = this.getAll();
    const index = themes.findIndex((t) => t.id === id);
    if (index === -1) return null;

    themes[index] = {
      ...themes[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    store.set('themes', themes);
    return themes[index];
  },

  delete(id) {
    const themes = this.getAll();
    const filtered = themes.filter((t) => t.id !== id);
    store.set('themes', filtered);
    return true;
  },
};

// 笔记服务
const noteService = {
  create(themeId, title = '') {
    const notes = this.getAll();
    const newNote = {
      id: Date.now(),
      theme_id: themeId,
      title,
      content: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    notes.push(newNote);
    store.set('notes', notes);
    return newNote;
  },

  getAll() {
    return store.get('notes', []);
  },

  getById(id) {
    const notes = this.getAll();
    return notes.find((n) => n.id === id);
  },

  getByThemeId(themeId) {
    const notes = this.getAll();
    return notes.filter((n) => n.theme_id === themeId);
  },

  update(id, updates) {
    const notes = this.getAll();
    const index = notes.findIndex((n) => n.id === id);
    if (index === -1) return null;

    notes[index] = {
      ...notes[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    store.set('notes', notes);
    return notes[index];
  },

  delete(id) {
    const notes = this.getAll();
    const filtered = notes.filter((n) => n.id !== id);
    store.set('notes', filtered);
    return true;
  },
};

// 附件服务
const attachmentService = {
  create(noteId, attachment) {
    const attachments = this.getAll();
    const noteAttachments = attachments.filter(
      (item) => String(item.note_id) === String(noteId)
    );
    const hasExplicitOrder = noteAttachments.some(
      (item) =>
        item.sort_order !== null &&
        item.sort_order !== undefined &&
        item.sort_order !== '' &&
        Number.isFinite(Number(item.sort_order))
    );
    const legacyOrdered = [...noteAttachments].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
    if (!hasExplicitOrder) {
      legacyOrdered.forEach((item, index) => {
        const existing = attachments.find((entry) => entry.id === item.id);
        if (existing) existing.sort_order = index;
      });
    }
    const explicitOrders = noteAttachments
      .filter(
        (item) =>
          item.sort_order !== null &&
          item.sort_order !== undefined &&
          item.sort_order !== '' &&
          Number.isFinite(Number(item.sort_order))
      )
      .map((item) => Number(item.sort_order));
    const nextSortOrder = explicitOrders.length
      ? Math.max(...explicitOrders) + 1
      : legacyOrdered.length;
    const newAttachment = {
      id: Date.now(),
      note_id: noteId,
      ...attachment,
      sort_order: attachment.sort_order ?? nextSortOrder,
      created_at: new Date().toISOString(),
    };
    attachments.push(newAttachment);
    store.set('attachments', attachments);
    return newAttachment;
  },

  getAll() {
    return store.get('attachments', []);
  },

  getByNoteId(noteId) {
    const attachments = this.getAll();
    const noteAttachments = attachments.filter(
      (attachment) => String(attachment.note_id) === String(noteId)
    );
    const hasExplicitOrder = noteAttachments.some(
      (attachment) =>
        attachment.sort_order !== null &&
        attachment.sort_order !== undefined &&
        attachment.sort_order !== '' &&
        Number.isFinite(Number(attachment.sort_order))
    );
    return noteAttachments.sort((a, b) => {
      if (hasExplicitOrder) {
        const leftOrder =
          a.sort_order !== null &&
          a.sort_order !== undefined &&
          a.sort_order !== '' &&
          Number.isFinite(Number(a.sort_order))
          ? Number(a.sort_order)
          : Number.MAX_SAFE_INTEGER;
        const rightOrder =
          b.sort_order !== null &&
          b.sort_order !== undefined &&
          b.sort_order !== '' &&
          Number.isFinite(Number(b.sort_order))
          ? Number(b.sort_order)
          : Number.MAX_SAFE_INTEGER;
        return leftOrder - rightOrder;
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });
  },

  update(id, updates) {
    const attachments = this.getAll();
    const index = attachments.findIndex((a) => a.id === id);
    if (index === -1) return null;

    attachments[index] = { ...attachments[index], ...updates };
    store.set('attachments', attachments);
    return attachments[index];
  },

  delete(id) {
    const attachments = this.getAll();
    const filtered = attachments.filter((a) => a.id !== id);
    store.set('attachments', filtered);
    return true;
  },
};

// AI 模型服务
const aiModelService = {
  getAll() {
    return store.get('ai_models', []);
  },

  save(models) {
    store.set('ai_models', models);
  },
};

// API Key 服务
const apiKeyService = {
  getAll() {
    return store.get('api_keys', []);
  },

  save(keys) {
    store.set('api_keys', keys);
  },
};

// AI 对话服务
const aiConversationService = {
  getAll() {
    return store.get('ai_conversations', []);
  },

  save(conversations) {
    store.set('ai_conversations', conversations);
  },

  getByNoteId(noteId) {
    const conversations = this.getAll();
    return conversations.filter((c) => c.note_id === noteId);
  },
};

// 数据导出/导入
const dataService = {
  // 导出所有数据
  exportAll() {
    return {
      themes: store.get('themes', []),
      notes: store.get('notes', []),
      attachments: store.get('attachments', []),
      ai_models: store.get('ai_models', []),
      api_keys: store.get('api_keys', []),
      ai_conversations: store.get('ai_conversations', []),
      exportedAt: new Date().toISOString(),
    };
  },

  // 导入数据（覆盖）
  importAll(data) {
    if (data.themes) store.set('themes', data.themes);
    if (data.notes) store.set('notes', data.notes);
    if (data.attachments) store.set('attachments', data.attachments);
    if (data.ai_models) store.set('ai_models', data.ai_models);
    if (data.api_keys) store.set('api_keys', data.api_keys);
    if (data.ai_conversations) store.set('ai_conversations', data.ai_conversations);
    return true;
  },

  // 获取存储文件路径
  getStorePath() {
    return store.path;
  },

  // 清空所有数据
  clearAll() {
    store.clear();
  },
};

module.exports = {
  themeService,
  noteService,
  attachmentService,
  aiModelService,
  apiKeyService,
  aiConversationService,
  dataService,
  store, // 导出原始 store 以便直接访问
};
