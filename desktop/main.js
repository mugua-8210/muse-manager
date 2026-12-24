const { app, BrowserWindow, WebContentsView, ipcMain, shell, session } = require('electron');
const path = require('path');

let win;
const views = new Map(); // accountId -> WebContentsView
let activeId = null;
const SIDEBAR = 260;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// 登录相关域名：弹窗必须留在应用内、且用当前账号的 session partition 打开，
// 否则登录态会落到系统浏览器或别的账号空间里。
const IN_APP_HOSTS = [
  'muse.ai',        // 含子域，如 agent.muse.ai
  'meta.ai',          // 含子域，如 agent.meta.ai
  'accounts.google.com',
  'appleid.apple.com',
  'login.microsoftonline.com'
];
function isInAppUrl(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return IN_APP_HOSTS.some(h => host === h || host.endsWith('.' + h));
  } catch (_) {
    return false;
  }
}

function layout() {
  if (!win) return;
  const [w, h] = win.getContentSize();
  for (const [id, view] of views) {
    view.setBounds({ x: SIDEBAR, y: 0, width: Math.max(0, w - SIDEBAR), height: h });
    view.setVisible(id === activeId);
  }
}

// 给某个 webContents 装弹窗处理：登录相关域名在应用内新窗口打开（继承 partition），
// 其他外链才交给系统浏览器。
function attachWindowOpenHandler(webContents, partition) {
  webContents.setWindowOpenHandler(({ url }) => {
    if (isInAppUrl(url)) {
      const child = new BrowserWindow({
        width: 560, height: 760, title: 'Muse 登录',
        parent: win, autoHideMenuBar: true,
        webPreferences: {
          partition, // 关键：与当前账号共用同一登录空间
          contextIsolation: true,
          nodeIntegration: false
        }
      });
      child.webContents.setUserAgent(UA);
      attachWindowOpenHandler(child.webContents, partition); // 弹窗里再弹窗同样处理
      child.loadURL(url);
    } else {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

function ensureView(id) {
  if (views.has(id)) return views.get(id);
  const partition = 'persist:muse-' + id; // 每个账号独立 cookie/登录空间，互不串号
  const view = new WebContentsView({
    webPreferences: {
      partition,
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  // 用普通 Chrome 的 UA，避免登录页把 Electron 当成不安全浏览器拦下
  view.webContents.setUserAgent(UA);
  attachWindowOpenHandler(view.webContents, partition);
  win.contentView.addChildView(view);
  views.set(id, view);
  view.webContents.loadURL('https://muse.ai');
  return view;
}

app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 1280, height: 840, title: 'Muse 管理台',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
  });
  win.loadFile('index.html');
  win.on('resize', layout);
});

ipcMain.handle('switch', (_e, id) => { activeId = id; ensureView(id); layout(); });
ipcMain.handle('reload', () => { const v = views.get(activeId); if (v) v.webContents.reload(); });
ipcMain.handle('remove-view', async (_e, id) => {
  const v = views.get(id);
  if (v) { win.contentView.removeChildView(v); v.webContents.close(); views.delete(id); }
  if (activeId === id) activeId = null;
  // 真正清掉该账号的登录空间（cookie/缓存），与界面提示一致
  try { await session.fromPartition('persist:muse-' + id).clearStorageData(); } catch (_) {}
  layout();
});
app.on('window-all-closed', () => app.quit());
