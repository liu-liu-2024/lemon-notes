// 测试数据服务
const localforage = require('localforage');

// 配置存储
const themeStore = localforage.createInstance({
  name: 'lemon-app',
  storeName: 'themes',
});

const noteStore = localforage.createInstance({
  name: 'lemon-app',
  storeName: 'notes',
});

async function testDataService() {
  console.log('=== 测试数据服务 ===\n');

  try {
    // 测试主题
    console.log('1. 获取所有主题:');
    const themes = await themeStore.getItem('all') || [];
    console.log(`   找到 ${themes.length} 个主题`);
    themes.forEach(theme => {
      console.log(`   - ${theme.name} (ID: ${theme.id})`);
    });

    // 测试笔记
    console.log('\n2. 获取所有笔记:');
    const notes = await noteStore.getItem('all') || [];
    console.log(`   找到 ${notes.length} 个笔记`);
    notes.forEach(note => {
      console.log(`   - ${note.title || '无标题'} (主题ID: ${note.theme_id})`);
    });

    // 测试创建主题
    console.log('\n3. 测试创建主题:');
    const newTheme = {
      id: Date.now(),
      name: '测试主题',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    themes.push(newTheme);
    await themeStore.setItem('all', themes);
    console.log('   ✓ 主题创建成功');

    // 验证
    const updatedThemes = await themeStore.getItem('all') || [];
    console.log(`   验证: 现在有 ${updatedThemes.length} 个主题`);

  } catch (error) {
    console.error('错误:', error);
  }
}

testDataService();
