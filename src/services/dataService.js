import localforage from 'localforage';
import {
  getNextAttachmentSortOrder,
  sortAttachmentsByOrder,
} from '../utils/attachmentOrdering';

// 配置 localforage
const themeStore = localforage.createInstance({
  name: 'lemon',
  storeName: 'themes',
});

const noteStore = localforage.createInstance({
  name: 'lemon',
  storeName: 'notes',
});

const aiModelStore = localforage.createInstance({
  name: 'lemon',
  storeName: 'ai_models',
});

const apiKeyStore = localforage.createInstance({
  name: 'lemon',
  storeName: 'api_keys',
});

const attachmentStore = localforage.createInstance({
  name: 'lemon',
  storeName: 'attachments',
});

const aiConversationStore = localforage.createInstance({
  name: 'lemon',
  storeName: 'ai_conversations',
});

// 主题服务
export const themeService = {
  async create(name) {
    const themes = await this.getAll();
    const newTheme = {
      id: Date.now(),
      name,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    themes.push(newTheme);
    await themeStore.setItem('all', themes);
    return newTheme;
  },

  async getAll() {
    const themes = await themeStore.getItem('all');
    return themes || [];
  },

  async getById(id) {
    const themes = await this.getAll();
    return themes.find((t) => t.id === id);
  },

  async update(id, name) {
    const themes = await this.getAll();
    const index = themes.findIndex((t) => t.id === id);
    if (index !== -1) {
      themes[index].name = name;
      themes[index].updated_at = new Date().toISOString();
      await themeStore.setItem('all', themes);
      return themes[index];
    }
    return null;
  },

  async delete(id) {
    const themes = await this.getAll();
    const filtered = themes.filter((t) => t.id !== id);
    await themeStore.setItem('all', filtered);

    // 同时删除该主题下的所有笔记
    const notes = await noteService.getAll();
    const filteredNotes = notes.filter((n) => n.theme_id !== id);
    await noteStore.setItem('all', filteredNotes);
  },

  async getNoteCount(id) {
    const notes = await noteService.getByThemeId(id);
    return notes.length;
  },
};

// 笔记服务
export const noteService = {
  async create(themeId, title = '无标题', content = '') {
    const notes = await this.getAll();
    const newNote = {
      id: Date.now(),
      theme_id: themeId,
      title,
      content,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    notes.push(newNote);
    await noteStore.setItem('all', notes);
    return newNote;
  },

  async getAll() {
    const notes = await noteStore.getItem('all');
    return notes || [];
  },

  async getByThemeId(themeId) {
    const notes = await this.getAll();
    return notes
      .filter((n) => n.theme_id === themeId)
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
  },

  async getById(id) {
    const notes = await this.getAll();
    return notes.find((n) => n.id === id);
  },

  async update(id, data) {
    const notes = await this.getAll();
    const index = notes.findIndex((n) => n.id === id);
    if (index !== -1) {
      notes[index] = {
        ...notes[index],
        ...data,
        updated_at: new Date().toISOString(),
      };
      await noteStore.setItem('all', notes);
      return notes[index];
    }
    return null;
  },

  async delete(id) {
    const notes = await this.getAll();
    const filtered = notes.filter((n) => n.id !== id);
    await noteStore.setItem('all', filtered);
  },

  async search(keyword) {
    const notes = await this.getAll();
    return notes
      .filter(
        (n) =>
          n.title.toLowerCase().includes(keyword.toLowerCase()) ||
          n.content.toLowerCase().includes(keyword.toLowerCase())
      )
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
  },
};

// AI 模型服务
export const aiModelService = {
  async create(modelData) {
    const models = await this.getAll();
    const newModel = {
      id: Date.now(),
      ...modelData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_enabled:
        modelData.is_enabled !== undefined ? modelData.is_enabled : true,
      is_default: modelData.is_default || false,
    };
    models.push(newModel);
    await aiModelStore.setItem('all', models);
    return newModel;
  },

  async getAll() {
    const models = await aiModelStore.getItem('all');
    return models || [];
  },

  async getById(id) {
    const models = await this.getAll();
    return models.find((m) => m.id === id);
  },

  async update(id, data) {
    const models = await this.getAll();
    const index = models.findIndex((m) => m.id === id);
    if (index !== -1) {
      models[index] = {
        ...models[index],
        ...data,
        updated_at: new Date().toISOString(),
      };
      await aiModelStore.setItem('all', models);
      return models[index];
    }
    return null;
  },

  async delete(id) {
    const models = await this.getAll();
    const filtered = models.filter((m) => m.id !== id);
    await aiModelStore.setItem('all', filtered);
  },

  async setDefault(id) {
    const models = await this.getAll();
    const updated = models.map((m) => ({
      ...m,
      is_default: m.id === id,
    }));
    await aiModelStore.setItem('all', updated);
  },

  async getByType(type) {
    const models = await this.getAll();
    return models.filter((m) => m.model_type === type && m.is_enabled);
  },
};

// API Key 服务
export const apiKeyService = {
  async set(provider, apiKey) {
    const keys = await this.getAll();
    const existing = keys.find((k) => k.provider === provider);

    if (existing) {
      existing.api_key = apiKey;
      existing.updated_at = new Date().toISOString();
    } else {
      keys.push({
        id: Date.now(),
        provider,
        api_key: apiKey,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    await apiKeyStore.setItem('all', keys);
  },

  async getAll() {
    const keys = await apiKeyStore.getItem('all');
    return keys || [];
  },

  async getByProvider(provider) {
    const keys = await this.getAll();
    const key = keys.find((k) => k.provider === provider);
    return key?.api_key || null;
  },

  async delete(provider) {
    const keys = await this.getAll();
    const filtered = keys.filter((k) => k.provider !== provider);
    await apiKeyStore.setItem('all', filtered);
  },
};

// 附件服务
export const attachmentService = {
  async create(data) {
    const attachments = await this.getAll();
    const noteAttachments = attachments.filter(
      (attachment) => String(attachment.note_id) === String(data.note_id)
    );
    const orderedNoteAttachments = sortAttachmentsByOrder(noteAttachments);
    const hasExplicitOrder = noteAttachments.some(
      (attachment) =>
        attachment.sort_order !== null &&
        attachment.sort_order !== undefined &&
        attachment.sort_order !== '' &&
        Number.isFinite(Number(attachment.sort_order))
    );

    if (!hasExplicitOrder) {
      orderedNoteAttachments.forEach((attachment, index) => {
        const existing = attachments.find((item) => item.id === attachment.id);
        if (existing) existing.sort_order = index;
      });
    }

    const nextSortOrder = getNextAttachmentSortOrder(noteAttachments);
    const newAttachment = {
      id: Date.now(),
      note_id: data.note_id,
      file_name: data.file_name,
      file_path: data.file_path,
      file_type: data.file_type || 'unknown',
      file_size: data.file_size || 0,
      source: data.source || 'manual',
      metadata: data.metadata || {},
      sort_order: data.sort_order ?? nextSortOrder,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    attachments.push(newAttachment);
    await attachmentStore.setItem('all', attachments);
    return newAttachment;
  },

  async getAll() {
    const attachments = await attachmentStore.getItem('all');
    return attachments || [];
  },

  async getByNoteId(noteId) {
    const attachments = await this.getAll();
    return sortAttachmentsByOrder(
      attachments.filter((attachment) => String(attachment.note_id) === String(noteId))
    );
  },

  async getById(id) {
    const attachments = await this.getAll();
    return attachments.find((a) => a.id === id);
  },

  async update(id, data) {
    const attachments = await this.getAll();
    const index = attachments.findIndex((a) => a.id === id);
    if (index !== -1) {
      attachments[index] = {
        ...attachments[index],
        ...data,
        updated_at: new Date().toISOString(),
      };
      await attachmentStore.setItem('all', attachments);
      return attachments[index];
    }
    return null;
  },

  async delete(id) {
    const attachments = await this.getAll();
    const filtered = attachments.filter((a) => a.id !== id);
    await attachmentStore.setItem('all', filtered);
  },

  async deleteByNoteId(noteId) {
    const attachments = await this.getAll();
    const filtered = attachments.filter((a) => a.note_id !== noteId);
    await attachmentStore.setItem('all', filtered);
  },
};

// AI 对话持久化服务（按笔记 ID 存储对话历史和上次使用的模型）
export const aiConversationService = {
  async save(noteId, data) {
    await aiConversationStore.setItem(String(noteId), {
      ...data,
      updatedAt: new Date().toISOString(),
    });
  },

  async load(noteId) {
    return await aiConversationStore.getItem(String(noteId));
  },

  async delete(noteId) {
    await aiConversationStore.removeItem(String(noteId));
  },
};
