# 柠檬笔记数据库修复指南

## 问题描述
错误信息：`unable to open database (14 sqlite_open returned null)`

这表示 Electron 的 IndexedDB 数据库损坏，无法打开。

## 解决方案

### 方案 1: 手动清除用户数据（推荐）

#### 步骤 1: 关闭柠檬应用
确保柠檬应用完全关闭（包括后台进程）。

#### 步骤 2: 找到用户数据目录
Windows 系统中，Electron 应用的用户数据通常位于：
```
C:\Users\你的用户名\AppData\Roaming\lemon-app
```

或者：
```
%APPDATA%\lemon-app
```

#### 步骤 3: 备份数据（重要！）
在删除之前，先备份整个 `lemon-app` 文件夹到其他位置。

#### 步骤 4: 清除数据库文件
删除以下文件夹（如果存在）：
- `IndexedDB`
- `Local Storage`
- `Session Storage`
- `databases`
- `GPUCache`
- `Cache`

**注意**：删除这些文件夹会清空所有本地数据，包括笔记！

#### 步骤 5: 重启应用
重新启动柠檬应用，数据库会自动重新初始化。

---

### 方案 2: 使用 Windows 命令清理

#### 步骤 1: 关闭柠檬应用

#### 步骤 2: 打开命令提示符（以管理员身份）

#### 步骤 3: 运行以下命令
```cmd
cd %APPDATA%\lemon-app
dir
```

查看文件夹内容，然后删除数据库相关文件夹：
```cmd
rmdir /s /q IndexedDB
rmdir /s /q "Local Storage"
rmdir /s /q "Session Storage"
rmdir /s /q databases
rmdir /s /q GPUCache
rmdir /s /q Cache
```

#### 步骤 4: 重启应用

---

### 方案 3: 完全重置（最彻底）

如果上述方法都不行，可以完全删除用户数据目录：

```cmd
cd %APPDATA%
rmdir /s /q lemon-app
```

然后重新启动应用，会创建全新的数据库。

---

## 预防措施

### 1. 定期备份
在应用中添加自动备份功能，定期导出数据到 JSON 文件。

### 2. 优雅关闭
确保应用正常关闭，避免强制结束进程。

### 3. 错误处理
在代码中添加数据库错误处理和自动恢复机制。

---

## 数据恢复

如果你在清理前备份了数据，可以尝试：

1. 从备份的 `IndexedDB` 文件夹中提取数据
2. 使用 IndexedDB 浏览器工具查看数据
3. 手动重建数据库

---

## 需要帮助？

如果问题仍然存在，请提供：
1. 完整的错误日志
2. 用户数据目录的文件列表
3. 操作系统版本
4. Electron 版本
