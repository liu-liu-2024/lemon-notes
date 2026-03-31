/* global localforage */
/**
 * 数据迁移工具：从 IndexedDB 迁移到 Electron Store
 *
 * 运行方式：在应用中打开控制台，运行此脚本
 */

async function migrateData() {
  console.log('🔄 开始数据迁移...\n');

  try {
    // 1. 从 IndexedDB 读取数据
    console.log('📖 从 IndexedDB 读取数据...');

    const themeStore = localforage.createInstance({
      name: 'lemon',
      storeName: 'themes',
    });

    const noteStore = localforage.createInstance({
      name: 'lemon',
      storeName: 'notes',
    });

    const attachmentStore = localforage.createInstance({
      name: 'lemon',
      storeName: 'attachments',
    });

    const aiModelStore = localforage.createInstance({
      name: 'lemon',
      storeName: 'ai_models',
    });

    const apiKeyStore = localforage.createInstance({
      name: 'lemon',
      storeName: 'api_keys',
    });

    const aiConversationStore = localforage.createInstance({
      name: 'lemon',
      storeName: 'ai_conversations',
    });

    const themes = await themeStore.getItem('all') || [];
    const notes = await noteStore.getItem('all') || [];
    const attachments = await attachmentStore.getItem('all') || [];
    const ai_models = await aiModelStore.getItem('all') || [];
    const api_keys = await apiKeyStore.getItem('all') || [];
    const ai_conversations = await aiConversationStore.getItem('all') || [];

    console.log(`✅ 读取完成:`);
    console.log(`   - 主题: ${themes.length} 条`);
    console.log(`   - 笔记: ${notes.length} 条`);
    console.log(`   - 附件: ${attachments.length} 条`);
    console.log(`   - AI模型: ${ai_models.length} 条`);
    console.log(`   - API密钥: ${api_keys.length} 条`);
    console.log(`   - AI对话: ${ai_conversations.length} 条\n`);

    // 2. 准备迁移数据
    const migrationData = {
      themes,
      notes,
      attachments,
      ai_models,
      api_keys,
      ai_conversations,
      migratedAt: new Date().toISOString(),
      migratedFrom: 'IndexedDB',
      sourcePort: window.location.port,
    };

    // 3. 调用 Electron API 保存到文件系统
    console.log('💾 保存到 Electron Store...');

    if (!window.electronAPI?.data?.importAll) {
      throw new Error('Electron API 不可用，请确保在 Electron 应用中运行');
    }

    const result = await window.electronAPI.data.importAll(migrationData);

    if (result.success) {
      console.log('\n✅ 迁移成功！');
      console.log(`📁 数据已保存到: ${result.path || '用户数据目录'}`);

      // 4. 导出备份文件（以防万一）
      const backupData = JSON.stringify(migrationData, null, 2);
      const blob = new Blob([backupData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lemon-backup-before-migration-${Date.now()}.json`;
      link.click();

      console.log('💾 迁移前的备份已下载到"下载"文件夹\n');

      console.log('🎉 迁移完成！现在可以：');
      console.log('   1. 关闭应用');
      console.log('   2. 重启应用（数据将从 Electron Store 加载）');
      console.log('   3. 验证数据是否完整');

      return {
        success: true,
        data: migrationData,
      };
    } else {
      throw new Error(result.error || '保存失败');
    }

  } catch (error) {
    console.error('\n❌ 迁移失败:', error);
    console.error('请检查：');
    console.error('   1. 是否在 Electron 应用中运行');
    console.error('   2. preload.js 是否正确配置');
    console.error('   3. main.js 是否注册了数据 API');

    return {
      success: false,
      error: error.message,
    };
  }
}

// 导出函数供外部调用
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { migrateData };
} else {
  // 浏览器环境，直接执行
  window.migrateData = migrateData;
  console.log('💡 数据迁移工具已加载');
  console.log('💡 在控制台运行: migrateData()');
}
