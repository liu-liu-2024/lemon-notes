const {
  app,
  BrowserWindow,
  Menu,
  ipcMain,
  shell,
  dialog,
  desktopCapturer,
  screen,
  protocol,
  net,
} = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { execFile } = require('child_process');
const { generateText } = require('./src/services/aiService.cjs');
const { lookupBibliography } = require('./src/services/bibliographyLookup.cjs');
const { acquireSingleInstanceLock } = require('./src/utils/singleInstance.cjs');

// Electron Store 数据服务
const {
  themeService,
  noteService,
  attachmentService,
  aiModelService,
  apiKeyService,
  aiConversationService,
  dataService,
} = require('./src/services/dataService.electron');

// 安全配置：禁用不安全的功能
app.commandLine.appendSwitch('disable-features', 'OutOfBlinkCors');

// 必须在 app.whenReady() 之前注册自定义协议（用于在笔记中嵌入图片）
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'lemon',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

let mainWindow;
const hasSingleInstanceLock = acquireSingleInstanceLock(app, () => mainWindow);

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    title: '柠檬',
    webPreferences: {
      // 安全配置
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    // 窗口配置
    frame: true,
    resizable: true,
    minimizable: true,
    maximizable: true,
    closable: true,
  });

  // 开发环境加载 Vite 服务器，生产环境加载构建文件
  if (process.env.NODE_ENV === 'development') {
    // 尝试多个端口，直到找到可用的 Vite 服务器
    const tryPorts = async () => {
      // 优先尝试端口 3000（数据存储在此端口）
      const portsToTry = [3000, 3001, 3002, 5173, 5174, 5175];

      for (const port of portsToTry) {
        const url = `http://localhost:${port}`;
        try {
          await mainWindow.loadURL(url);
          console.log(`✅ Successfully loaded from: ${url}`);
          mainWindow.webContents.openDevTools();
          return;
        } catch (_err) {
          console.log(`❌ Port ${port} not available, trying next...`);
        }
      }
      console.error('❌ Could not find Vite dev server on any port');
    };

    tryPorts();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  // 安全：阻止导航到外部链接
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('http://localhost') && !url.startsWith('file://')) {
      event.preventDefault();
    }
  });

  // 安全：阻止打开新窗口
  mainWindow.webContents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });
}

function buildAppMenu(statusLabel) {
  const sendAction = (action) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('menu-action', action);
    }
  };

  const template = [
    {
      label: 'File',
      submenu: [{ role: 'quit' }],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'AI 对话',
      click: () => sendAction('open-ai'),
    },
    {
      label: '网页抓取',
      click: () => sendAction('open-web-crawl'),
    },
    {
      label: 'AI 模型',
      click: () => sendAction('open-model-manager'),
    },
    {
      label: statusLabel,
      enabled: false,
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'close' }],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: '关于柠檬',
              message: '柠檬',
              detail: `版本 ${app.getVersion()}`,
            });
          },
        },
      ],
    },
  ];

  return Menu.buildFromTemplate(template);
}

app.whenReady().then(() => {
  if (!hasSingleInstanceLock) return;
  // 注册 lemon:// 协议，用于从 userData/attachments 目录提供文件
  protocol.handle('lemon', (request) => {
    const url = new URL(request.url);
    const parts = url.pathname.split('/').filter(Boolean);
    const noteId = parts[0] ? decodeURIComponent(parts[0]) : '';
    const fileName = parts[1] ? decodeURIComponent(parts[1]) : '';
    if (
      !['img', 'attachment'].includes(url.hostname) ||
      !/^\d+$/.test(noteId) ||
      !fileName ||
      path.basename(fileName) !== fileName
    ) {
      return new Response('Not found', { status: 404 });
    }
    const filePath = path.join(
      app.getPath('userData'),
      'attachments',
      noteId,
      fileName
    );
    if (!fs.existsSync(filePath)) {
      return new Response('Not found', { status: 404 });
    }
    return net.fetch(pathToFileURL(filePath).toString());
  });

  createWindow();
  Menu.setApplicationMenu(buildAppMenu('0 个主题'));

  ipcMain.on('menu:update-status', (event, status) => {
    Menu.setApplicationMenu(buildAppMenu(status));
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC 通信示例
ipcMain.handle('app:getVersion', () => {
  return app.getVersion();
});

// 附件文件操作相关
function getAttachmentsDir(noteId) {
  const dir = path.join(app.getPath('userData'), 'attachments', String(noteId));
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function sanitizeFileName(name) {
  // eslint-disable-next-line no-control-regex
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').substring(0, 255);
}

function isPathSafe(filePath) {
  const attachmentsRoot = path.join(app.getPath('userData'), 'attachments');
  const resolved = path.resolve(filePath);
  return resolved.startsWith(attachmentsRoot);
}

ipcMain.handle(
  'attachment:saveFile',
  async (event, { noteId, fileName, content, isBase64 }) => {
    try {
      const dir = getAttachmentsDir(noteId);
      const safeName = sanitizeFileName(fileName);
      const filePath = path.join(dir, safeName);

      if (isBase64) {
        const base64Data = content.replace(/^data:[^;]+;base64,/, '');
        fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
      } else {
        fs.writeFileSync(filePath, content, 'utf-8');
      }

      const stats = fs.statSync(filePath);
      return { success: true, filePath, fileSize: stats.size };
    } catch (error) {
      console.error('attachment:saveFile error:', error);
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle(
  'attachment:saveEmbedImage',
  async (event, { noteId, fileName, content, isBase64 }) => {
    try {
      const dir = getAttachmentsDir(noteId);
      const safeName = sanitizeFileName(fileName);
      const filePath = path.join(dir, safeName);

      if (isBase64) {
        const base64Data = content.replace(/^data:[^;]+;base64,/, '');
        fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
      } else {
        fs.writeFileSync(filePath, content, 'utf-8');
      }

      const lemonUrl = `lemon://img/${encodeURIComponent(String(noteId))}/${encodeURIComponent(safeName)}`;
      return { success: true, lemonUrl };
    } catch (error) {
      console.error('attachment:saveEmbedImage error:', error);
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle('attachment:readFile', async (event, { filePath, asBase64 }) => {
  try {
    if (!isPathSafe(filePath)) {
      return { success: false, error: '不允许访问该路径' };
    }
    if (!fs.existsSync(filePath)) {
      return { success: false, error: '文件不存在' };
    }
    if (asBase64) {
      const buffer = fs.readFileSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const mimeMap = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
      };
      const mime = mimeMap[ext] || 'application/octet-stream';
      const base64 = `data:${mime};base64,${buffer.toString('base64')}`;
      return { success: true, content: base64 };
    } else {
      const content = fs.readFileSync(filePath, 'utf-8');
      return { success: true, content };
    }
  } catch (error) {
    console.error('attachment:readFile error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('attachment:deleteFile', async (event, { filePath }) => {
  try {
    if (!isPathSafe(filePath)) {
      return { success: false, error: '不允许访问该路径' };
    }
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return { success: true };
  } catch (error) {
    console.error('attachment:deleteFile error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('attachment:deleteByNoteId', async (event, { noteId }) => {
  try {
    const dir = path.join(
      app.getPath('userData'),
      'attachments',
      String(noteId)
    );
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    return { success: true };
  } catch (error) {
    console.error('attachment:deleteByNoteId error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('attachment:openFile', async (event, { filePath }) => {
  try {
    if (!isPathSafe(filePath)) {
      return { success: false, error: '不允许访问该路径' };
    }
    if (!fs.existsSync(filePath)) {
      return { success: false, error: '文件不存在' };
    }
    await shell.openPath(filePath);
    return { success: true };
  } catch (error) {
    console.error('attachment:openFile error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  'attachment:saveToDownloads',
  async (event, { filePath, defaultName }) => {
    try {
      if (!isPathSafe(filePath)) {
        return { success: false, error: '不允许访问该路径' };
      }
      if (!fs.existsSync(filePath)) {
        return { success: false, error: '文件不存在' };
      }
      const result = await dialog.showSaveDialog(mainWindow, {
        defaultPath: path.join(
          app.getPath('downloads'),
          defaultName || path.basename(filePath)
        ),
      });
      if (result.canceled) {
        return { success: false, error: 'canceled' };
      }
      fs.copyFileSync(filePath, result.filePath);
      return { success: true, savedPath: result.filePath };
    } catch (error) {
      console.error('attachment:saveToDownloads error:', error);
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle('attachment:extractPdfText', async (event, { filePath }) => {
  try {
    if (!isPathSafe(filePath)) {
      return { success: false, error: '不允许访问该路径' };
    }
    if (!fs.existsSync(filePath)) {
      return { success: false, error: '文件不存在' };
    }

    // Write Python script to a temp file to avoid shell escaping issues
    const tmpDir = app.getPath('temp');
    const scriptPath = path.join(tmpDir, 'lemon_pdf_extract.py');
    const scriptContent = `import sys, json, os, io, re

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

pdf_path = sys.argv[1]
if not os.path.exists(pdf_path):
    print(json.dumps({"success": False, "error": "File not found: " + pdf_path}))
    sys.exit(0)

try:
    try:
        from pypdf import PdfReader
    except ImportError:
        from PyPDF2 import PdfReader

    reader = PdfReader(pdf_path)
    pages = []
    metadata = reader.metadata or {}
    metadata_title = str(metadata.get('/Title') or '').strip()
    visual_title = ''
    for i, page in enumerate(reader.pages):
        try:
            if i == 0:
                spans = []
                def collect_span(fragment, _cm, tm, _font, font_size):
                    cleaned = ' '.join(str(fragment or '').split())
                    if cleaned:
                        spans.append({"text": cleaned, "size": float(font_size or 0), "y": float(tm[5] if tm else 0)})
                try:
                    text = page.extract_text(visitor_text=collect_span) or ''
                except TypeError:
                    text = page.extract_text() or ''
                page_height = float(page.mediabox.height or 0)
                abstract_index = next((index for index, span in enumerate(spans) if re.match(r'^(?:abstract|摘\\s*要)(?:\\s*[—-])?', span["text"], re.I)), len(spans))
                front_matter_spans = spans[:abstract_index]
                title_spans = [span for span in front_matter_spans if len(span["text"]) >= 3 and span["y"] >= page_height * 0.68]
                if title_spans:
                    max_size = max(span["size"] for span in title_spans)
                    fragments = [span["text"] for span in title_spans if span["size"] >= max_size * 0.9]
                    visual_title = ' '.join(fragments).strip()
                    visual_title = re.sub(r'(?<=[\\u4e00-\\u9fff])\\s+(?=[\\u4e00-\\u9fff])', '', visual_title)
            else:
                text = page.extract_text() or ''
        except Exception:
            text = ''
        if text.strip():
            pages.append({"page": i + 1, "text": text})
    result = {"success": True, "title": metadata_title or visual_title, "pages": pages, "total_pages": len(reader.pages)}
    print(json.dumps(result, ensure_ascii=False))
except Exception as e:
    print(json.dumps({"success": False, "error": str(e)}, ensure_ascii=False))
`;
    fs.writeFileSync(scriptPath, scriptContent, 'utf-8');

    // Try python commands in order
    const pythonCommands =
      process.platform === 'win32'
        ? ['python', 'python3', 'py']
        : ['python3', 'python'];

    const tryPython = (cmds) => {
      return new Promise((resolve) => {
        const tryNext = (index) => {
          if (index >= cmds.length) {
            resolve({
              success: false,
              error:
                'PDF 文本提取失败：未找到 Python，请确认已安装 Python 和 pypdf 库',
            });
            return;
          }
          execFile(
            cmds[index],
            [scriptPath, filePath],
            {
              timeout: 60000,
              maxBuffer: 10 * 1024 * 1024,
              env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
            },
            (error, stdout, stderr) => {
              if (error) {
                console.error(
                  `PDF extract with ${cmds[index]} failed:`,
                  error.message
                );
                tryNext(index + 1);
                return;
              }
              try {
                const parsed = JSON.parse(stdout);
                resolve(parsed);
              } catch (_e) {
                console.error(
                  `PDF extract parse failed:`,
                  stdout.substring(0, 500),
                  stderr.substring(0, 500)
                );
                resolve({
                  success: false,
                  error:
                    'PDF 解析输出异常: ' + (stderr || stdout).substring(0, 200),
                });
              }
            }
          );
        };
        tryNext(0);
      });
    };

    return await tryPython(pythonCommands);
  } catch (error) {
    console.error('attachment:extractPdfText error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('attachment:pickAndSave', async (event, { noteId }) => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '选择附件文件',
      properties: ['openFile', 'multiSelections'],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, error: 'canceled' };
    }

    const saved = [];
    for (const srcPath of result.filePaths) {
      const originalName = path.basename(srcPath);
      const safeName = sanitizeFileName(originalName);
      const dir = getAttachmentsDir(noteId);
      const destPath = path.join(dir, safeName);
      fs.copyFileSync(srcPath, destPath);
      const stats = fs.statSync(destPath);
      const ext = path.extname(safeName).toLowerCase();
      const imageExts = [
        '.png',
        '.jpg',
        '.jpeg',
        '.gif',
        '.webp',
        '.svg',
        '.bmp',
      ];
      let fileType = 'application/octet-stream';
      if (imageExts.includes(ext)) {
        const mimeMap = {
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.gif': 'image/gif',
          '.webp': 'image/webp',
          '.svg': 'image/svg+xml',
          '.bmp': 'image/bmp',
        };
        fileType = mimeMap[ext] || fileType;
      } else if (['.md', '.txt'].includes(ext)) {
        fileType = ext === '.md' ? 'text/markdown' : 'text/plain';
      } else if (ext === '.pdf') {
        fileType = 'application/pdf';
      }
      saved.push({
        fileName: safeName,
        filePath: destPath,
        fileSize: stats.size,
        fileType,
      });
    }
    return { success: true, files: saved };
  } catch (error) {
    console.error('attachment:pickAndSave error:', error);
    return { success: false, error: error.message };
  }
});

// 截图相关 IPC（自定义截图窗口）
let screenshotOverlayWindow = null;

ipcMain.handle('screenshot:startCapture', (_event) => {
  // eslint-disable-next-line no-async-promise-executor
  return new Promise(async (resolve) => {
    try {
      const primaryDisplay = screen.getPrimaryDisplay();
      const { width, height } = primaryDisplay.bounds;
      const scaleFactor = primaryDisplay.scaleFactor;

      // 捕获当前屏幕为缩略图（物理像素大小，保证高分辨率）
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: {
          width: Math.round(width * scaleFactor),
          height: Math.round(height * scaleFactor),
        },
      });

      if (!sources || sources.length === 0) {
        resolve({ success: false, error: '未找到屏幕源，请检查屏幕录制权限' });
        return;
      }

      const dataUrl = sources[0].thumbnail.toDataURL();

      // 隐藏主窗口
      mainWindow.hide();

      // 创建全屏透明覆盖窗口
      screenshotOverlayWindow = new BrowserWindow({
        x: primaryDisplay.bounds.x,
        y: primaryDisplay.bounds.y,
        width,
        height,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        movable: false,
        fullscreen: process.platform !== 'win32',
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: false,
          preload: path.join(__dirname, 'screenshot-overlay-preload.js'),
        },
      });

      if (process.platform === 'win32') {
        screenshotOverlayWindow.setAlwaysOnTop(true, 'screen-saver');
      }

      screenshotOverlayWindow.loadFile(
        path.join(__dirname, 'screenshot-overlay.html')
      );

      screenshotOverlayWindow.once('ready-to-show', () => {
        screenshotOverlayWindow.show();
        screenshotOverlayWindow.focus();
        screenshotOverlayWindow.webContents.send('screenshot:data', {
          dataUrl,
          width,
          height,
          scaleFactor,
        });
      });

      // 接收截图结果（选区确认或取消）
      const onResult = (evt, result) => {
        ipcMain.removeListener('screenshot:result', onResult);
        if (screenshotOverlayWindow && !screenshotOverlayWindow.isDestroyed()) {
          screenshotOverlayWindow.close();
          screenshotOverlayWindow = null;
        }
        mainWindow.show();
        mainWindow.focus();
        resolve(result);
      };
      ipcMain.once('screenshot:result', onResult);

      screenshotOverlayWindow.on('closed', () => {
        screenshotOverlayWindow = null;
      });
    } catch (error) {
      if (screenshotOverlayWindow && !screenshotOverlayWindow.isDestroyed()) {
        screenshotOverlayWindow.close();
        screenshotOverlayWindow = null;
      }
      mainWindow.show();
      mainWindow.focus();
      resolve({ success: false, error: error.message });
    }
  });
});

// 网页抓取 IPC（使用隐藏 BrowserWindow，支持 SPA 动态渲染）
ipcMain.handle('web:fetchUrl', async (event, { url }) => {
  const TIMEOUT_MS = 20000;
  const RENDER_DELAY_MS = 2000;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { success: false, error: '无效的 URL 格式' };
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { success: false, error: '只支持 http/https 链接' };
  }

  return new Promise((resolve) => {
    let settled = false;
    let win = null;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (win && !win.isDestroyed()) win.destroy();
      win = null;
      resolve(result);
    };

    const timer = setTimeout(() => {
      finish({ success: false, error: '请求超时，请检查网络或目标网站' });
    }, TIMEOUT_MS);

    try {
      win = new BrowserWindow({
        show: false,
        width: 1280,
        height: 800,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          javascript: true,
          // 独立分区，与主应用 session 隔离
          partition: 'webcrawl',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      return resolve({ success: false, error: `创建窗口失败: ${err.message}` });
    }

    win.webContents.on('did-finish-load', () => {
      // 等待 JS 框架完成渲染（React/Vue 等异步渲染）
      setTimeout(async () => {
        if (settled) return;
        try {
          const { title, text } = await win.webContents.executeJavaScript(`
            (() => {
              const title = document.title || '';
              let text = (document.body && document.body.innerText) || '';
              text = text.replace(/\\s{3,}/g, '\\n\\n').trim();
              if (text.length > 20000) {
                text = text.substring(0, 20000) + '\\n\\n...(内容已截断)';
              }
              return { title, text };
            })()
          `);
          finish({
            success: true,
            title: title || parsed.hostname,
            content: text,
            url,
          });
        } catch (err) {
          finish({ success: false, error: `内容提取失败: ${err.message}` });
        }
      }, RENDER_DELAY_MS);
    });

    win.webContents.on(
      'did-fail-load',
      (e, errorCode, errorDescription, _validatedURL, isMainFrame) => {
        if (!isMainFrame) return;
        finish({ success: false, error: `页面加载失败: ${errorDescription}` });
      }
    );

    win
      .loadURL(url, {
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      })
      .catch((err) => {
        finish({ success: false, error: `加载失败: ${err.message}` });
      });
  });
});

ipcMain.handle('bibliography:lookup', async (_event, { doi, title } = {}) => {
  const controllers = [];
  const requestJson = async (url) => {
    const controller = new AbortController();
    controllers.push(controller);
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'Lemon bibliography lookup' },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  };

  try {
    return await lookupBibliography({ doi, title }, requestJson);
  } finally {
    controllers.forEach((controller) => controller.abort());
  }
});

ipcMain.handle('bibliography:save', async (_event, { content, defaultName } = {}) => {
  try {
    const safeName = String(defaultName || 'references.bib').replace(/[\\/:*?"<>|]/g, '_');
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: path.join(app.getPath('downloads'), safeName.endsWith('.bib') ? safeName : `${safeName}.bib`),
      filters: [{ name: 'BibTeX', extensions: ['bib'] }],
    });
    if (result.canceled || !result.filePath) return { success: false, error: 'canceled' };
    fs.writeFileSync(result.filePath, String(content || ''), 'utf8');
    return { success: true, savedPath: result.filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('bibliography:openScholar', async (_event, { query } = {}) => {
  const url = `https://scholar.google.com/scholar?q=${encodeURIComponent(String(query || ''))}`;
  await shell.openExternal(url);
  return { success: true };
});

// AI 生成相关 IPC
ipcMain.handle('ai:generateText', async (event, params) => {
  try {
    // 验证参数
    if (!params || typeof params !== 'object') {
      return {
        success: false,
        error: '无效的参数',
      };
    }

    // 调用 AI 服务
    const result = await generateText(params);
    return result;
  } catch (error) {
    console.error('AI generation error:', error);
    return {
      success: false,
      error: '生成失败，请稍后重试',
    };
  }
});

// ============================================
//   Electron Store 数据管理 IPC 处理器
// ============================================

// 数据导入导出
ipcMain.handle('data:import-all', async (event, data) => {
  try {
    dataService.importAll(data);
    return { success: true, path: dataService.getStorePath() };
  } catch (error) {
    console.error('Data import error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('data:export-all', async () => {
  try {
    return dataService.exportAll();
  } catch (error) {
    console.error('Data export error:', error);
    return { error: error.message };
  }
});

ipcMain.handle('data:get-path', async () => {
  try {
    return dataService.getStorePath();
  } catch (error) {
    console.error('Get path error:', error);
    return null;
  }
});

// 主题管理
ipcMain.handle('theme:create', async (event, name) => {
  try {
    return themeService.create(name);
  } catch (error) {
    console.error('Theme create error:', error);
    return null;
  }
});

ipcMain.handle('theme:get-all', async () => {
  try {
    return themeService.getAll();
  } catch (error) {
    console.error('Theme get all error:', error);
    return [];
  }
});

ipcMain.handle('theme:get-by-id', async (event, id) => {
  try {
    return themeService.getById(id);
  } catch (error) {
    console.error('Theme get by id error:', error);
    return null;
  }
});

ipcMain.handle('theme:update', async (event, id, updates) => {
  try {
    return themeService.update(id, updates);
  } catch (error) {
    console.error('Theme update error:', error);
    return null;
  }
});

ipcMain.handle('theme:delete', async (event, id) => {
  try {
    return themeService.delete(id);
  } catch (error) {
    console.error('Theme delete error:', error);
    return false;
  }
});

// 笔记管理
ipcMain.handle('note:create', async (event, themeId, title) => {
  try {
    return noteService.create(themeId, title);
  } catch (error) {
    console.error('Note create error:', error);
    return null;
  }
});

ipcMain.handle('note:get-all', async () => {
  try {
    return noteService.getAll();
  } catch (error) {
    console.error('Note get all error:', error);
    return [];
  }
});

ipcMain.handle('note:get-by-id', async (event, id) => {
  try {
    return noteService.getById(id);
  } catch (error) {
    console.error('Note get by id error:', error);
    return null;
  }
});

ipcMain.handle('note:get-by-theme', async (event, themeId) => {
  try {
    return noteService.getByThemeId(themeId);
  } catch (error) {
    console.error('Note get by theme error:', error);
    return [];
  }
});

ipcMain.handle('note:update', async (event, id, updates) => {
  try {
    return noteService.update(id, updates);
  } catch (error) {
    console.error('Note update error:', error);
    return null;
  }
});

ipcMain.handle('note:delete', async (event, id) => {
  try {
    return noteService.delete(id);
  } catch (error) {
    console.error('Note delete error:', error);
    return false;
  }
});

// 附件元数据管理
ipcMain.handle('attachment-meta:create', async (event, noteId, attachment) => {
  try {
    return attachmentService.create(noteId, attachment);
  } catch (error) {
    console.error('Attachment meta create error:', error);
    return null;
  }
});

ipcMain.handle('attachment-meta:get-all', async () => {
  try {
    return attachmentService.getAll();
  } catch (error) {
    console.error('Attachment meta get all error:', error);
    return [];
  }
});

ipcMain.handle('attachment-meta:get-by-note', async (event, noteId) => {
  try {
    return attachmentService.getByNoteId(noteId);
  } catch (error) {
    console.error('Attachment meta get by note error:', error);
    return [];
  }
});

ipcMain.handle('attachment-meta:update', async (event, id, updates) => {
  try {
    return attachmentService.update(id, updates);
  } catch (error) {
    console.error('Attachment meta update error:', error);
    return null;
  }
});

ipcMain.handle('attachment-meta:delete', async (event, id) => {
  try {
    return attachmentService.delete(id);
  } catch (error) {
    console.error('Attachment meta delete error:', error);
    return false;
  }
});

// AI 模型配置
ipcMain.handle('ai-model:get-all', async () => {
  try {
    return aiModelService.getAll();
  } catch (error) {
    console.error('AI model get all error:', error);
    return [];
  }
});

ipcMain.handle('ai-model:save', async (event, models) => {
  try {
    aiModelService.save(models);
    return { success: true };
  } catch (error) {
    console.error('AI model save error:', error);
    return { success: false, error: error.message };
  }
});

// API 密钥
ipcMain.handle('api-key:get-all', async () => {
  try {
    return apiKeyService.getAll();
  } catch (error) {
    console.error('API key get all error:', error);
    return [];
  }
});

ipcMain.handle('api-key:save', async (event, keys) => {
  try {
    apiKeyService.save(keys);
    return { success: true };
  } catch (error) {
    console.error('API key save error:', error);
    return { success: false, error: error.message };
  }
});

// AI 对话历史
ipcMain.handle('conversation:get-all', async () => {
  try {
    return aiConversationService.getAll();
  } catch (error) {
    console.error('Conversation get all error:', error);
    return [];
  }
});

ipcMain.handle('conversation:save', async (event, conversations) => {
  try {
    aiConversationService.save(conversations);
    return { success: true };
  } catch (error) {
    console.error('Conversation save error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('conversation:get-by-note', async (event, noteId) => {
  try {
    return aiConversationService.getByNoteId(noteId);
  } catch (error) {
    console.error('Conversation get by note error:', error);
    return [];
  }
});

console.log('✅ Electron Store 数据服务已加载');
