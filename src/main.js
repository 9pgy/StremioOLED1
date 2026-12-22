const { app, BrowserWindow, Menu, ipcMain, shell, nativeTheme, net, session } = require('electron');
const path = require('path');
const fs = require('fs');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win = null;
  const ALLOWED_HOSTS = new Set(['web.stremio.com', 'app.strem.io', 'www.stremio.com']);
  const EXT_PROTOS = new Set(['http:', 'https:', 'vlc:', 'stremio:', 'mpv:', 'potplayer:', 'intent:']);
  const bundleCode = fs.readFileSync(path.join(__dirname, 'bundle.js'), 'utf8');

  nativeTheme.themeSource = 'dark';
  Menu.setApplicationMenu(null);

  function openExternalSafe(raw) {
    try {
      const u = new URL(raw);
      if (EXT_PROTOS.has(u.protocol)) shell.openExternal(raw);
    } catch {}
  }

  ipcMain.handle('oled:fetch-img', async (event, rawUrl) => {
    try {
      const sender = event.senderFrame && event.senderFrame.url ? event.senderFrame.url : '';
      if (!sender.startsWith('https://web.stremio.com') || typeof rawUrl !== 'string') return null;
      const u = new URL(rawUrl);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
      const h = u.hostname.toLowerCase();
      if (
        h === 'localhost' || h === '::1' || h === '[::1]' || h.endsWith('.local') ||
        /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)
      ) return null;

      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      const res = await net.fetch(u.toString(), { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) return null;
      const ct = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!ct.startsWith('image/')) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length || buf.length > 5 * 1024 * 1024) return null;
      return `data:${ct};base64,${buf.toString('base64')}`;
    } catch {
      return null;
    }
  });

  function createWindow() {
    win = new BrowserWindow({
      width: 1360,
      height: 820,
      minWidth: 920,
      minHeight: 600,
      title: 'Stremio OLED',
      backgroundColor: '#000000',
      icon: path.join(__dirname, '..', 'assets', 'icon.png'),
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        devTools: false,
        spellcheck: false
      }
    });

    win.setMenuBarVisibility(false);
    const inject = () => {
      if (win && !win.isDestroyed()) win.webContents.executeJavaScript(bundleCode).catch(() => {});
    };

    win.webContents.on('dom-ready', inject);
    win.webContents.on('did-finish-load', inject);
    win.webContents.on('context-menu', (e) => e.preventDefault());
    win.webContents.on('before-input-event', (e, inp) => {
      if (inp.type !== 'keyDown') return;
      const k = (inp.key || '').toLowerCase();
      const c = inp.control || inp.meta;
      if (k === 'f12' || (c && inp.shift && ['i', 'j', 'c', 'k'].includes(k)) || (c && k === 'u')) {
        e.preventDefault();
      }
    });
    win.webContents.setWindowOpenHandler(({ url }) => {
      openExternalSafe(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, url) => {
      try {
        const u = new URL(url);
        if (u.protocol === 'https:' && ALLOWED_HOSTS.has(u.hostname)) return;
      } catch {}
      e.preventDefault();
      openExternalSafe(url);
    });

    win.loadURL('https://web.stremio.com/');
    win.on('closed', () => { win = null; });
  }

  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => {
      cb(['clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'media'].includes(perm));
    });
    createWindow();
  });

  app.on('window-all-closed', () => app.quit());
}
