# 柠檬笔记 - 数据恢复指南

## 🚨 数据丢失问题排查

数据存储在浏览器的 IndexedDB 中，通常不会真正丢失。按以下步骤操作：

---

## 📋 步骤1: 检查数据是否存在

### 方法1: 使用数据检查工具（推荐）

1. 打开浏览器访问：`file:///D:/claude%20projects/%E6%9F%A0%E6%AA%AC/check-data.html`
2. 点击"检查数据"按钮
3. 查看数据统计信息

### 方法2: 使用浏览器开发者工具

1. 在柠檬应用中按 `F12` 打开开发者工具
2. 切换到 **Application** 标签（Chrome）或 **Storage** 标签（Firefox）
3. 在左侧找到 **IndexedDB**
4. 展开 **lemon** 数据库
5. 检查以下存储：
   - `themes` - 主题数据
   - `notes` - 笔记数据
   - `attachments` - 附件元数据

---

## 🔍 常见原因和解决方案

### 原因1: 不同的浏览器/用户配置

**症状**: 切换浏览器或用户配置后看不到数据

**解决方案**:
- IndexedDB 数据与浏览器和用户配置绑定
- 确保使用相同的浏览器和用户配置
- 如果数据在另一个浏览器：
  1. 在旧浏览器中打开 `check-data.html`
  2. 点击"导出数据"
  3. 在新浏览器中导入（需要导入功能）

### 原因2: 应用加载错误

**症状**: 应用打开但显示空白或错误

**解决方案**:
1. 检查浏览器控制台 (F12 → Console)
2. 查找红色错误信息
3. 刷新页面 (Ctrl+F5 强制刷新)
4. 清除浏览器缓存但**不要清除网站数据**

### 原因3: UI 渲染问题

**症状**: 数据存在但界面不显示

**解决方案**:
1. 检查控制台是否有 React 错误
2. 检查 Sidebar 组件是否正确渲染
3. 尝试创建新主题，看是否能显示

---

## 💾 数据导出（备份）

### 自动备份

应用有自动备份功能：
- 备份位置：`用户文档/柠檬笔记备份/`
- 备份频率：每30分钟
- 备份保留：最近7天

### 手动导出

1. 打开 `check-data.html`
2. 点击"检查数据"
3. 点击"导出数据"
4. 保存 JSON 文件到安全位置

---

## 🔧 紧急恢复步骤

### 如果数据检查工具显示有数据但应用不显示：

#### 步骤1: 检查控制台错误

```bash
# 在应用中按 F12，查看 Console 标签
# 截图或复制所有红色错误信息
```

#### 步骤2: 验证数据服务

在浏览器控制台运行：

```javascript
// 检查 localforage
console.log('localforage:', window.localforage);

// 手动获取主题
const themeStore = localforage.createInstance({
  name: 'lemon',
  storeName: 'themes',
});
themeStore.getItem('all').then(themes => {
  console.log('主题数据:', themes);
});

// 手动获取笔记
const noteStore = localforage.createInstance({
  name: 'lemon',
  storeName: 'notes',
});
noteStore.getItem('all').then(notes => {
  console.log('笔记数据:', notes);
});
```

#### 步骤3: 清除应用缓存（保留数据）

1. 在应用中按 F12
2. 右键点击刷新按钮
3. 选择"清空缓存并硬性重新加载"
4. **不要**清除 IndexedDB 数据

---

## 📂 查找备份文件

### Windows 备份位置

```
C:\Users\你的用户名\Documents\柠檬笔记备份\
```

### 备份文件格式

```
lemon-backup-YYYY-MM-DD-HH-mm-ss.json
```

### 查看备份内容

使用文本编辑器（VS Code、记事本等）打开 `.json` 文件。

---

## 🔄 从备份恢复（手动）

**警告**: 这将覆盖当前数据！

### 使用浏览器控制台恢复

1. 打开应用，按 F12
2. 在控制台粘贴以下代码（替换 `backupData` 为你的备份数据）：

```javascript
// 1. 准备备份数据（从 JSON 文件复制）
const backupData = {
  themes: [ /* 你的主题数据 */ ],
  notes: [ /* 你的笔记数据 */ ],
  attachments: [ /* 你的附件数据 */ ]
};

// 2. 创建存储实例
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

// 3. 恢复数据
async function restoreData() {
  try {
    await themeStore.setItem('all', backupData.themes);
    console.log('✅ 主题已恢复:', backupData.themes.length);

    await noteStore.setItem('all', backupData.notes);
    console.log('✅ 笔记已恢复:', backupData.notes.length);

    await attachmentStore.setItem('all', backupData.attachments);
    console.log('✅ 附件已恢复:', backupData.attachments.length);

    alert('数据恢复成功！请刷新页面。');
    location.reload();
  } catch (error) {
    console.error('❌ 恢复失败:', error);
    alert('恢复失败，请检查控制台错误信息');
  }
}

// 4. 执行恢复
restoreData();
```

---

## 🛡️ 预防数据丢失

### 定期备份

1. 每周手动导出一次数据
2. 保存到云盘（OneDrive、Google Drive 等）
3. 检查自动备份是否正常工作

### 避免清除浏览器数据

- 清除缓存时**不要**勾选"Cookie 和其他网站数据"
- 不要使用浏览器的"清除浏览数据"功能清除全部
- 使用隐私模式时数据不会保存

### 使用稳定的浏览器配置

- 不要频繁切换浏览器
- 不要使用隐私/无痕模式
- 保持浏览器登录状态

---

## 📞 获取帮助

如果以上方法都无法解决问题：

1. 导出当前状态的错误信息（控制台截图）
2. 运行 `check-data.html` 并截图结果
3. 提供以下信息：
   - 使用的浏览器和版本
   - 最后一次正常使用的时间
   - 做了什么操作后数据丢失
   - 是否切换了浏览器或用户配置

---

## ⚡ 快速诊断命令

在应用控制台运行此命令进行快速诊断：

```javascript
(async function diagnose() {
  console.log('=== 柠檬笔记数据诊断 ===');

  const stores = [
    { name: 'themes', store: localforage.createInstance({ name: 'lemon', storeName: 'themes' }) },
    { name: 'notes', store: localforage.createInstance({ name: 'lemon', storeName: 'notes' }) },
    { name: 'attachments', store: localforage.createInstance({ name: 'lemon', storeName: 'attachments' }) }
  ];

  for (const { name, store } of stores) {
    try {
      const data = await store.getItem('all') || [];
      console.log(`✅ ${name}: ${data.length} 条记录`);
      if (data.length > 0) {
        console.log(`   首条: ${JSON.stringify(data[0]).substring(0, 100)}...`);
      }
    } catch (error) {
      console.error(`❌ ${name}: 读取失败`, error);
    }
  }

  console.log('=== 诊断完成 ===');
})();
```

---

**最后更新**: 2026-03-31
