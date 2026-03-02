const { getDatabase } = require('../db/database.cjs');

const themeService = {
  // 创建主题
  create(name) {
    const db = getDatabase();
    const stmt = db.prepare('INSERT INTO themes (name) VALUES (?)');
    const result = stmt.run(name);
    return { id: result.lastInsertRowid, name };
  },

  // 获取所有主题
  getAll() {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM themes ORDER BY created_at DESC');
    return stmt.all();
  },

  // 获取单个主题
  getById(id) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM themes WHERE id = ?');
    return stmt.get(id);
  },

  // 更新主题
  update(id, name) {
    const db = getDatabase();
    const stmt = db.prepare('UPDATE themes SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run(name, id);
    return this.getById(id);
  },

  // 删除主题
  delete(id) {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM themes WHERE id = ?');
    stmt.run(id);
  },

  // 获取主题的笔记数量
  getNoteCount(id) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT COUNT(*) as count FROM notes WHERE theme_id = ?');
    const result = stmt.get(id);
    return result.count;
  }
};

module.exports = { themeService };
