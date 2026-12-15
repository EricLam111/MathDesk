const { app, BrowserWindow, ipcMain, Menu, nativeImage, screen, Tray } = require('electron');
const { execFile } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const { loadStore, saveStorePatch } = require('./store.cjs');

const IS_DEV = Boolean(process.env.MATHDESK_DEV_URL);
const DEV_URL = process.env.MATHDESK_DEV_URL || 'http://127.0.0.1:5173';
const START_HIDDEN = process.argv.includes('--hidden') || process.argv.includes('--autostart');

const COLLAPSED_WIDTH = 52;
const COLLAPSED_HEIGHT = 128;
const EXPANDED_WIDTH = 540;
const EXPANDED_MAX_HEIGHT = 780;

let mainWindow = null;
let mainWindowLoadedMtime = 0;
let drawerWindow = null;
let tray = null;
let isQuitting = false;
let drawerExpanded = false;

function getAppUrl(query = '') {
  if (IS_DEV) return `${DEV_URL}${query}`;
  const htmlPath = path.join(__dirname, '..', 'dist', 'index.html');
  return `${pathToFileURL(htmlPath).toString()}${query}`;
}

function getTrayIcon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 44 44">
    <rect width="44" height="44" rx="10" fill="#10283d"/>
    <path d="M8 34V10M8 34h28" fill="none" stroke="#72c3bb" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M11 28c6.5 0 6.5-15 13-15s4.5 15 11 10.5" fill="none" stroke="#72c3bb" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="24" cy="13" r="3" fill="#d8a34b"/>
  </svg>`;
  return nativeImage.createFromDataURL(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
}

function positionDrawer(expanded) {
  if (!drawerWindow || drawerWindow.isDestroyed()) return;
  const { workArea } = screen.getPrimaryDisplay();
  const width = expanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH;
  const height = expanded
    ? Math.min(EXPANDED_MAX_HEIGHT, workArea.height - 48)
    : COLLAPSED_HEIGHT;
  const x = workArea.x + workArea.width - width;
  const y = workArea.y + Math.round((workArea.height - height) / 2);
  drawerWindow.setBounds({ x, y, width, height }, false);
}

function getDistMtime() {
  try {
    return fs.statSync(path.join(__dirname, '..', 'dist', 'index.html')).mtimeMs;
  } catch {
    return 0;
  }
}

function createMainWindow(initialView) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    const latestMtime = getDistMtime();
    if (!IS_DEV && latestMtime > mainWindowLoadedMtime) {
      mainWindowLoadedMtime = latestMtime;
      mainWindow.loadURL(getAppUrl());
    }
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    if (initialView) mainWindow.webContents.send('app:navigate', initialView);
    return mainWindow;
  }

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'MathDesk · 高等数学学习工作台',
    icon: getTrayIcon(),
    backgroundColor: '#f3f6f6',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindowLoadedMtime = getDistMtime();
  mainWindow.loadURL(getAppUrl());

  if (initialView) {
    mainWindow.webContents.once('did-finish-load', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app:navigate', initialView);
      }
    });
  }

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  return mainWindow;
}

function createDrawerWindow() {
  if (drawerWindow && !drawerWindow.isDestroyed()) {
    drawerWindow.showInactive();
    return drawerWindow;
  }

  const { workArea } = screen.getPrimaryDisplay();
  drawerWindow = new BrowserWindow({
    width: COLLAPSED_WIDTH,
    height: COLLAPSED_HEIGHT,
    x: workArea.x + workArea.width - COLLAPSED_WIDTH,
    y: workArea.y + Math.round((workArea.height - COLLAPSED_HEIGHT) / 2),
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  drawerWindow.setAlwaysOnTop(true, 'floating');
  drawerWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  drawerWindow.loadURL(getAppUrl('?window=quest'));

  drawerWindow.on('closed', () => {
    drawerWindow = null;
  });

  return drawerWindow;
}

function broadcastStoreUpdate(senderId, store) {
  for (const win of [mainWindow, drawerWindow]) {
    if (win && !win.isDestroyed() && win.webContents.id !== senderId) {
      win.webContents.send('store:updated', store);
    }
  }
}

function createTray() {
  tray = new Tray(getTrayIcon());
  tray.setToolTip('MathDesk · 高等数学学习工作台');
  const rebuildMenu = () => {
    const menu = Menu.buildFromTemplate([
      { label: '打开 MathDesk', click: () => createMainWindow() },
      {
        label: drawerExpanded ? '收起每日任务抽屉' : '展开每日任务抽屉',
        click: () => {
          if (!drawerWindow || drawerWindow.isDestroyed()) createDrawerWindow();
          drawerWindow.webContents.send('drawer:toggle-request');
        },
      },
      { type: 'separator' },
      {
        label: 'Windows 开机自启',
        type: 'checkbox',
        checked: getAutoStart(),
        click: (item) => {
          setAutoStart(item.checked);
          rebuildMenu();
        },
      },
      { type: 'separator' },
      {
        label: '退出 MathDesk',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(menu);
  };
  rebuildMenu();
  tray.on('double-click', () => createMainWindow());
}

function getLoginItemOptions() {
  const projectRoot = path.join(__dirname, '..');
  return {
    path: process.execPath,
    args: app.isPackaged ? ['--hidden'] : [projectRoot, '--hidden'],
  };
}

function getAutoStart() {
  return app.getLoginItemSettings(getLoginItemOptions()).openAtLogin;
}

function setAutoStart(enabled) {
  const opts = getLoginItemOptions();
  app.setLoginItemSettings({
    ...opts,
    openAtLogin: Boolean(enabled),
  });
  return getAutoStart();
}

function createDesktopShortcut() {
  return new Promise((resolve) => {
    const desktopDir = app.getPath('desktop');
    const shortcutPath = path.join(desktopDir, 'MathDesk.lnk');
    const projectRoot = path.join(__dirname, '..');
    const targetPath = process.execPath;
    const args = app.isPackaged ? '' : `"${projectRoot}"`;
    const psScript = `
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("${shortcutPath.replace(/"/g, '`"')}")
$Shortcut.TargetPath = "${targetPath.replace(/"/g, '`"')}"
$Shortcut.Arguments = '${args.replace(/'/g, "''")}'
$Shortcut.WorkingDirectory = "${projectRoot.replace(/"/g, '`"')}"
$Shortcut.Description = "MathDesk 高等数学学习工作台与每日任务"
$Shortcut.Save()
`;
    execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psScript], (err) => {
      if (err) resolve({ ok: false, path: shortcutPath, error: err.message });
      else resolve({ ok: true, path: shortcutPath });
    });
  });
}

function normalizeHttpBaseUrl(raw) {
  try {
    const parsed = new URL(String(raw || '').trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

async function pingLocalAi(config) {
  const baseUrl = normalizeHttpBaseUrl(config?.baseUrl);
  if (!baseUrl) {
    return { ok: false, models: [], error: 'Base URL 必须以 http:// 或 https:// 开头' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const headers = {};
    if (config?.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
    const res = await fetch(`${baseUrl}/models`, { method: 'GET', headers, signal: controller.signal });
    if (!res.ok) {
      return { ok: false, models: [], error: `HTTP ${res.status} ${res.statusText}` };
    }
    const data = await res.json();
    const models = Array.isArray(data?.data)
      ? data.data.map((m) => m?.id).filter((id) => typeof id === 'string')
      : [];
    return { ok: true, models };
  } catch (err) {
    return { ok: false, models: [], error: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

async function chatLocalAi(payload) {
  const baseUrl = normalizeHttpBaseUrl(payload?.baseUrl);
  if (!baseUrl) {
    return { ok: false, error: 'Base URL 必须以 http:// 或 https:// 开头' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (payload?.apiKey) headers.Authorization = `Bearer ${payload.apiKey}`;
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: payload?.model || 'qwen2.5:7b',
        messages: Array.isArray(payload?.messages) ? payload.messages : [],
        temperature: typeof payload?.temperature === 'number' ? payload.temperature : 0.3,
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { ok: false, error: `HTTP ${res.status}: ${text || res.statusText}` };
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      return { ok: false, error: '模型返回为空，请检查模型名称或服务端日志。' };
    }
    return { ok: true, content };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

async function embedLocalAi(payload) {
  const baseUrl = normalizeHttpBaseUrl(payload?.baseUrl);
  if (!baseUrl) {
    return { ok: false, error: 'Base URL 必须以 http:// 或 https:// 开头' };
  }
  const model = typeof payload?.model === 'string' ? payload.model.trim() : '';
  const input = Array.isArray(payload?.input) ? payload.input : [];
  if (!model || input.length === 0) {
    return { ok: false, error: '缺少 embedding 模型名称或输入文本' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (payload?.apiKey) headers.Authorization = `Bearer ${payload.apiKey}`;
    const res = await fetch(`${baseUrl}/embeddings`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ model, input }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { ok: false, error: `HTTP ${res.status}: ${text || res.statusText}` };
    }
    const data = await res.json();
    const rows = Array.isArray(data?.data) ? [...data.data] : [];
    rows.sort((a, b) => (a?.index ?? 0) - (b?.index ?? 0));
    const embeddings = rows
      .map((item) => item?.embedding)
      .filter((vec) => Array.isArray(vec));
    if (embeddings.length !== input.length) {
      return { ok: false, error: 'Embedding 返回向量数量不匹配' };
    }
    return { ok: true, embeddings };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    createMainWindow();
  });

  app.whenReady().then(() => {
    ipcMain.handle('store:load', () => loadStore(app.getPath('userData')));
    ipcMain.handle('store:savePatch', (event, patch) => {
      const next = saveStorePatch(app.getPath('userData'), patch);
      broadcastStoreUpdate(event.sender.id, next);
      return next;
    });

    ipcMain.handle('ai:ping', (_event, config) => pingLocalAi(config));
    ipcMain.handle('ai:chat', (_event, payload) => chatLocalAi(payload));
    ipcMain.handle('ai:embed', (_event, payload) => embedLocalAi(payload));

    ipcMain.handle('drawer:setExpanded', (_event, expanded) => {
      drawerExpanded = Boolean(expanded);
      positionDrawer(drawerExpanded);
      return drawerExpanded;
    });

    ipcMain.handle('drawer:toggle', () => {
      if (!drawerWindow || drawerWindow.isDestroyed()) createDrawerWindow();
      drawerWindow.webContents.send('drawer:toggle-request');
      return !drawerExpanded;
    });

    ipcMain.handle('app:openMain', (_event, view) => {
      createMainWindow(view);
      return true;
    });

    ipcMain.handle('app:getAutoStart', () => getAutoStart());
    ipcMain.handle('app:setAutoStart', (_event, enabled) => setAutoStart(enabled));
    ipcMain.handle('app:createDesktopShortcut', () => createDesktopShortcut());
    ipcMain.handle('app:getDefaultPaths', () => ({
      storePath: path.join(app.getPath('userData'), 'data.json'),
    }));

    createTray();
    if (!START_HIDDEN) {
      createMainWindow();
    }

    screen.on('display-metrics-changed', () => positionDrawer(drawerExpanded));
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });
}
