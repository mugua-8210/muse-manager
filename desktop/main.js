const { app, BrowserWindow, WebContentsView, ipcMain, shell, session } = require('electron');
const path = require('path');

// 闲置休眠：每个账号单独设置时长（5/10/30 分钟、1 小时、永不，默认 10 分钟），
// 存在渲染进程的账号数据里，通过 IPC 发来；0 = 该账号永不休眠。
// 非当前账号闲置超过自己的设定就销毁页面释放内存；切回去自动重新加载，
// 登录状态在硬盘的 persist 分区里，不用重登。
const DEFAULT_SLEEP_MINUTES = 10;
const sleepMinutesById = new Map(); // accountId -> 分钟数（0=永不）
function sleepMsFor(id){
  const m = sleepMinutesById.has(id) ? sleepMinutesById.get(id) : DEFAULT_SLEEP_MINUTES;
  return m * 60 * 1000;
}

let win;
const views = new Map(); // accountId -> WebContentsView
const sleepTimers = new Map(); // accountId -> setTimeout 句柄
const sleeping = new Set(); // 已休眠的 accountId（view 已销毁，登录还在）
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

/* ---- 闲置休眠 ---- */
function notifySleepState(id) {
  if (win && !win.isDestroyed()) {
    win.webContents.send('sleep-state', { id, sleeping: sleeping.has(id) });
  }
}
function clearSleepTimer(id) {
  const t = sleepTimers.get(id);
  if (t) { clearTimeout(t); sleepTimers.delete(id); }
}
// 给非当前账号按它自己的设定（重新）开始闲置计时；当前账号永不休眠；设定 0=永不
function scheduleSleep(id) {
  clearSleepTimer(id);
  const ms = sleepMsFor(id);
  if (!ms || id === activeId || !views.has(id)) return;
  sleepTimers.set(id, setTimeout(() => sleepView(id), ms));
}
function sleepView(id) {
  clearSleepTimer(id);
  if (id === activeId) return; // 正在看的账号永不休眠
  const v = views.get(id);
  if (!v) return;
  win.contentView.removeChildView(v);
  v.webContents.close(); // 销毁页面释放内存；persist 分区的登录状态在硬盘上，不受影响
  views.delete(id);
  sleeping.add(id);
  notifySleepState(id);
  layout();
}
// 切回账号时唤醒：清休眠标记，ensureView 会重新创建页面并加载 muse.ai（登录保持）
function wakeView(id) {
  clearSleepTimer(id);
  if (sleeping.delete(id)) notifySleepState(id);
}

app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 1280, height: 840, title: 'Muse 管理台',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
  });
  win.loadFile('index.html');
  win.on('resize', layout);
});

ipcMain.handle('switch', (_e, id) => {
  activeId = id;
  wakeView(id);
  ensureView(id);
  // 切换时重置各账号闲置计时：当前账号不计时，其余从现在重新算
  for (const otherId of views.keys()) scheduleSleep(otherId);
  layout();
});
// 每账号休眠设置：minutes=0 该账号永不休眠。只重置该账号的计时，不影响其他账号；
// 已休眠的保持休眠，直到用户点开。
ipcMain.handle('set-account-sleep', (_e, id, minutes) => {
  const v = Number(minutes);
  sleepMinutesById.set(id, Number.isFinite(v) && v >= 0 ? v : DEFAULT_SLEEP_MINUTES);
  scheduleSleep(id);
  return sleepMinutesById.get(id);
});
ipcMain.handle('reload', () => { const v = views.get(activeId); if (v) v.webContents.reload(); });
ipcMain.handle('remove-view', async (_e, id) => {
  clearSleepTimer(id);
  sleeping.delete(id);
  sleepMinutesById.delete(id);
  const v = views.get(id);
  if (v) { win.contentView.removeChildView(v); v.webContents.close(); views.delete(id); }
  if (activeId === id) activeId = null;
  // 真正清掉该账号的登录空间（cookie/缓存），与界面提示一致
  try { await session.fromPartition('persist:muse-' + id).clearStorageData(); } catch (_) {}
  layout();
});
app.on('window-all-closed', () => app.quit());

// 自检用导出（不影响正常运行）
module.exports = { _test: { views, sleeping, sleepTimers, sleepView, scheduleSleep, wakeView,
  getActiveId: () => activeId, sleepMinutesById, sleepMsFor } };
