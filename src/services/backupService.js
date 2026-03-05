// 自动备份服务
// 在 src/services/ 目录下创建此文件

import localforage from 'localforage';

const BACKUP_KEY = 'lemon_auto_backup';
const BACKUP_INTERVAL = 5 * 60 * 1000; // 5分钟自动备份一次

class BackupService {
  constructor() {
    this.backupStore = localforage.createInstance({
      name: 'lemon',
      storeName: 'backups'
    });

    this.themeStore = localforage.createInstance({
      name: 'lemon',
      storeName: 'themes'
    });

    this.noteStore = localforage.createInstance({
      name: 'lemon',
      storeName: 'notes'
    });

    this.autoBackupTimer = null;
  }

  // 启动自动备份
  startAutoBackup() {
    console.log('[BackupService] 启动自动备份服务');

    // 立即执行一次备份
    this.createBackup('auto');

    // 设置定时备份
    this.autoBackupTimer = setInterval(() => {
      this.createBackup('auto');
    }, BACKUP_INTERVAL);

    // 监听窗口关闭事件
    window.addEventListener('beforeunload', () => {
      this.createBackup('shutdown');
    });
  }

  // 停止自动备份
  stopAutoBackup() {
    if (this.autoBackupTimer) {
      clearInterval(this.autoBackupTimer);
      this.autoBackupTimer = null;
      console.log('[BackupService] 停止自动备份服务');
    }
  }

  // 创建备份
  async createBackup(type = 'manual') {
    try {
      const themes = await this.themeStore.getItem('all') || [];
      const notes = await this.noteStore.getItem('all') || [];

      const backup = {
        version: '1.0',
        type, // 'auto', 'manual', 'shutdown'
        timestamp: new Date().toISOString(),
        data: {
          themes,
          notes
        },
        stats: {
          themeCount: themes.length,
          noteCount: notes.length
        }
      };

      // 保存到 IndexedDB
      const backupId = `backup_${Date.now()}`;
      await this.backupStore.setItem(backupId, backup);

      // 保存最新备份引用
      await this.backupStore.setItem('latest', backupId);

      // 清理旧备份（保留最近10个）
      await this.cleanOldBackups();

      console.log(`[BackupService] 备份创建成功: ${backupId}`, backup.stats);

      return { success: true, backupId, backup };
    } catch (error) {
      console.error('[BackupService] 备份创建失败:', error);
      return { success: false, error: error.message };
    }
  }

  // 恢复备份
  async restoreBackup(backupId) {
    try {
      const backup = await this.backupStore.getItem(backupId);

      if (!backup) {
        throw new Error('备份不存在');
      }

      // 恢复数据
      await this.themeStore.setItem('all', backup.data.themes);
      await this.noteStore.setItem('all', backup.data.notes);

      console.log('[BackupService] 备份恢复成功:', backupId);

      return { success: true, backup };
    } catch (error) {
      console.error('[BackupService] 备份恢复失败:', error);
      return { success: false, error: error.message };
    }
  }

  // 获取最新备份
  async getLatestBackup() {
    try {
      const latestId = await this.backupStore.getItem('latest');
      if (!latestId) {
        return null;
      }

      const backup = await this.backupStore.getItem(latestId);
      return backup;
    } catch (error) {
      console.error('[BackupService] 获取最新备份失败:', error);
      return null;
    }
  }

  // 获取所有备份列表
  async getAllBackups() {
    try {
      const keys = await this.backupStore.keys();
      const backupKeys = keys.filter(k => k.startsWith('backup_'));

      const backups = [];
      for (const key of backupKeys) {
        const backup = await this.backupStore.getItem(key);
        if (backup) {
          backups.push({
            id: key,
            ...backup
          });
        }
      }

      // 按时间倒序排序
      backups.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      return backups;
    } catch (error) {
      console.error('[BackupService] 获取备份列表失败:', error);
      return [];
    }
  }

  // 清理旧备份
  async cleanOldBackups() {
    try {
      const backups = await this.getAllBackups();

      // 保留最近10个备份
      const MAX_BACKUPS = 10;
      if (backups.length > MAX_BACKUPS) {
        const toDelete = backups.slice(MAX_BACKUPS);
        for (const backup of toDelete) {
          await this.backupStore.removeItem(backup.id);
          console.log(`[BackupService] 删除旧备份: ${backup.id}`);
        }
      }
    } catch (error) {
      console.error('[BackupService] 清理旧备份失败:', error);
    }
  }

  // 导出备份到文件
  async exportToFile(backupId) {
    try {
      const backup = backupId
        ? await this.backupStore.getItem(backupId)
        : await this.getLatestBackup();

      if (!backup) {
        throw new Error('没有可用的备份');
      }

      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json'
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lemon-backup-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
      a.click();
      URL.revokeObjectURL(url);

      return { success: true };
    } catch (error) {
      console.error('[BackupService] 导出备份失败:', error);
      return { success: false, error: error.message };
    }
  }

  // 从文件导入备份
  async importFromFile(file) {
    try {
      const text = await file.text();
      const backup = JSON.parse(text);

      if (!backup.data || !backup.data.themes || !backup.data.notes) {
        throw new Error('无效的备份文件格式');
      }

      // 保存为新备份
      const backupId = `backup_imported_${Date.now()}`;
      await this.backupStore.setItem(backupId, {
        ...backup,
        type: 'imported',
        importedAt: new Date().toISOString()
      });

      return { success: true, backupId, backup };
    } catch (error) {
      console.error('[BackupService] 导入备份失败:', error);
      return { success: false, error: error.message };
    }
  }
}

// 创建单例
const backupService = new BackupService();

export default backupService;
