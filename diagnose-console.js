// 柠檬数据诊断脚本
// 在浏览器控制台中运行此脚本

(async function diagnose() {
  console.log('🍋 开始诊断柠檬数据...\n');

  // 创建 localforage 实例
  const themeStore = localforage.createInstance({
    name: 'lemon',
    storeName: 'themes'
  });

  const noteStore = localforage.createInstance({
    name: 'lemon',
    storeName: 'notes'
  });

  try {
    // 检查主题
    const themes = await themeStore.getItem('all') || [];
    console.log(`📁 主题数量: ${themes.length}`);
    console.log('主题列表:', themes);

    // 检查笔记
    const notes = await noteStore.getItem('all') || [];
    console.log(`\n📝 笔记总数: ${notes.length}`);
    console.log('笔记列表:', notes);

    // 按主题分组
    if (notes.length > 0) {
      console.log('\n📊 按主题分组:');
      const notesByTheme = {};
      notes.forEach(note => {
        if (!notesByTheme[note.theme_id]) {
          notesByTheme[note.theme_id] = [];
        }
        notesByTheme[note.theme_id].push(note);
      });

      for (const [themeId, themeNotes] of Object.entries(notesByTheme)) {
        const theme = themes.find(t => t.id == themeId);
        console.log(`\n  主题: ${theme ? theme.name : '未知'} (ID: ${themeId})`);
        console.log(`  笔记数: ${themeNotes.length}`);
        themeNotes.forEach(note => {
          console.log(`    - ${note.title || '无标题'} (ID: ${note.id})`);
        });
      }
    }

    // 检查是否有孤立的笔记（主题不存在）
    const orphanNotes = notes.filter(note =>
      !themes.find(t => t.id === note.theme_id)
    );
    if (orphanNotes.length > 0) {
      console.warn(`\n⚠️ 发现 ${orphanNotes.length} 篇孤立笔记（主题已被删除）:`);
      orphanNotes.forEach(note => {
        console.warn(`  - ${note.title || '无标题'} (主题ID: ${note.theme_id})`);
      });
    }

    console.log('\n✅ 诊断完成');

  } catch (error) {
    console.error('❌ 诊断失败:', error);
  }
})();
