const { getDatabase } = require('../db/database.cjs');

const noteService = {
  // 创建笔记
  create(themeId, title = '无标题', content = '') {
    const db = getDatabase();
    const stmt = db.prepare('INSERT INTO notes (theme_id, title, content) VALUES (?, ?, ?)');
    const result = stmt.run(themeId, title, content);
    return { id: result.lastInsertRowid, theme_id: themeId, title, content };
  },

  // 获取主题下的所有笔记
  getByThemeId(themeId) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM notes WHERE theme_id = ? ORDER BY updated_at DESC');
    return stmt.all(themeId);
  },

  // 获取单个笔记
  getById(id) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM notes WHERE id = ?');
    return stmt.get(id);
  },

  // 更新笔记
  update(id, data) {
    const db = getDatabase();
    const fields = [];
    const values = [];

    if (data.title !== undefined) {
      fields.push('title = ?');
      values.push(data.title);
    }
    if (data.content !== undefined) {
      fields.push('content = ?');
      values.push(data.content);
    }
    if (data.theme_id !== undefined) {
      fields.push('theme_id = ?');
      values.push(data.theme_id);
    }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = db.prepare(`UPDATE notes SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    return this.getById(id);
  },

  // 删除笔记
  delete(id) {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM notes WHERE id = ?');
    stmt.run(id);
  },

  // 搜索笔记
  search(keyword) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM notes WHERE title LIKE ? OR content LIKE ? ORDER BY updated_at DESC');
    return stmt.all(`%${keyword}%`, `%${keyword}%`);
  }
};

module.exports = { noteService };
