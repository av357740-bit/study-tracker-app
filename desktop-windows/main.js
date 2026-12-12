const { app, BrowserWindow, Tray, Menu, Notification, shell, ipcMain, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const DEFAULT_APP_URL = process.env.STUDY_TRACKER_URL || 'https://prstudytracker.ai.studio/#home';
const APP_ORIGIN = (() => {
  try { return new URL(DEFAULT_APP_URL).origin; } catch (_) { return 'https://prstudytracker.ai.studio'; }
})();

let mainWindow = null;
let tray = null;
let isQuitting = false;

// Ensure Windows Toast Notifications display proper App Name
if (process.platform === 'win32') {
  app.setAppUserModelId('com.studytracker.desktop');
}

// Single-instance guard: focusing existing window instead of opening duplicates
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function getIconPath() {
  const candidates = [
    path.join(__dirname, 'build', 'icon.png'),
    path.join(__dirname, '..', 'public', 'icon-512.png'),
    path.join(__dirname, '..', 'public', 'icon-192.png')
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function isInternalOrAuthUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.origin === APP_ORIGIN) {
      // Exam portal opens externally in browser just like Android LinkRouter
      if (u.pathname.startsWith('/portal')) return false;
      return true;
    }
    const host = u.hostname.toLowerCase();
    // Allow Google / Firebase auth popups & redirects seamlessly
    if (
      host.endsWith('google.com') ||
      host.endsWith('googleapis.com') ||
      host.endsWith('gstatic.com') ||
      host.endsWith('firebaseapp.com') ||
      host.endsWith('ai.studio') ||
      host.endsWith('run.app')
    ) {
      return true;
    }
    return false;
  } catch (_) {
    return false;
  }
}

function showOfflineFallback(win) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Study Tracker - Offline</title>
  <style>
    body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#05041A;color:#E5EAF5;font-family:"Segoe UI",system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
    .card{max-width:420px;background:#0F172A;border:1px solid #1E293B;border-radius:18px;padding:28px;box-shadow:0 20px 50px rgba(0,0,0,.45)}
    h1{font-size:20px;margin:0 0 10px}
    p{font-size:14px;color:#94A3B8;line-height:1.6;margin:0 0 20px}
    button{background:#4F46E5;color:#fff;border:0;border-radius:12px;padding:12px 24px;font-size:14px;font-weight:700;cursor:pointer}
    button:hover{background:#4338CA}
  </style></head><body><div class="card">
    <h1>इंटरनेट कनेक्शन नहीं है</h1>
    <p>Study Tracker लाइव सर्वर से जुड़ नहीं पाया। कृपया इंटरनेट चालू करें और दोबारा प्रयास करें।</p>
    <button onclick="window.location.href='${DEFAULT_APP_URL}'">दोबारा कोशिश करें (Retry)</button>
  </div></body></html>`;
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
}

function getBoundsFile() {
  return path.join(app.getPath('userData'), 'window-bounds.json');
}

function loadSavedBounds() {
  try {
    const raw = fs.readFileSync(getBoundsFile(), 'utf8');
    const b = JSON.parse(raw);
    if (b && typeof b.width === 'number' && typeof b.height === 'number' && b.width >= 420 && b.height >= 620) {
      return b;
    }
  } catch (_) {}
  return { width: 1260, height: 820 };
}

function saveWindowBounds(win) {
  try {
    if (!win || win.isDestroyed() || win.isMinimized()) return;
    const b = win.getBounds();
    fs.writeFileSync(getBoundsFile(), JSON.stringify({ x: b.x, y: b.y, width: b.width, height: b.height }), 'utf8');
  } catch (_) {}
}

function createWindow() {
  const iconPath = getIconPath();
  const savedBounds = loadSavedBounds();
  mainWindow = new BrowserWindow({
    x: typeof savedBounds.x === 'number' ? savedBounds.x : undefined,
    y: typeof savedBounds.y === 'number' ? savedBounds.y : undefined,
    width: savedBounds.width || 1260,
    height: savedBounds.height || 820,
    minWidth: 420,
    minHeight: 620,
    title: 'Study Tracker',
    backgroundColor: '#05041A',
    icon: iconPath,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true
    }
  });

  let saveBoundsTimer = null;
  const scheduleBoundsSave = () => {
    if (saveBoundsTimer) clearTimeout(saveBoundsTimer);
    saveBoundsTimer = setTimeout(() => saveWindowBounds(mainWindow), 350);
  };
  mainWindow.on('resize', scheduleBoundsSave);
  mainWindow.on('move', scheduleBoundsSave);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // External links open in user's default browser; internal & auth links stay inside app
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isInternalOrAuthUrl(url)) {
      return { action: 'allow' };
    }
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('data:') || isInternalOrAuthUrl(url)) return;
    if (/^https?:\/\//i.test(url)) {
      event.preventDefault();
      shell.openExternal(url).catch(() => {});
    }
  });

  mainWindow.webContents.on('did-fail-load', (_ev, errorCode, _desc, _url, isMainFrame) => {
    if (isMainFrame && errorCode !== -3) {
      showOfflineFallback(mainWindow);
    }
  });

  // Allow Alt+Left for SPA Back and F5 / Ctrl+R for Reload
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.alt && input.key === 'ArrowLeft') {
      event.preventDefault();
      mainWindow.webContents
        .executeJavaScript('window.__stHandleNativeBackV230 && window.__stHandleNativeBackV230()')
        .catch(() => {});
    } else if (input.key === 'F5' || ((input.control || input.meta) && input.key.toLowerCase() === 'r')) {
      event.preventDefault();
      mainWindow.webContents.reload();
    }
  });

  // Keep running quietly in System Tray when user closes window so ClassMate Timer alerts still fire
  mainWindow.on('close', (event) => {
    saveWindowBounds(mainWindow);
    if (!isQuitting && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.loadURL(DEFAULT_APP_URL);
}

function createTray() {
  try {
    const iconPath = getIconPath();
    if (!iconPath) return;
    const img = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
    tray = new Tray(img);
    tray.setToolTip('Study Tracker — Live Sync & ClassMate Timer');
    const menu = Menu.buildFromTemplate([
      {
        label: 'Open Study Tracker',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          }
        }
      },
      {
        label: 'ClassMate Study Timer',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
            mainWindow.webContents.executeJavaScript("window.navigateTo && window.navigateTo('classmate')").catch(() => {});
          }
        }
      },
      {
        label: 'Exams & Private Jobs',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
            mainWindow.webContents.executeJavaScript("window.navigateTo && window.navigateTo('exams')").catch(() => {});
          }
        }
      },
      { type: 'separator' },
      {
        label: 'Always on Top (Timer Mode)',
        type: 'checkbox',
        checked: false,
        click: (menuItem) => {
          if (mainWindow) {
            mainWindow.setAlwaysOnTop(Boolean(menuItem.checked));
          }
        }
      },
      {
        label: 'Reload App',
        click: () => {
          if (mainWindow) mainWindow.loadURL(DEFAULT_APP_URL);
        }
      },
      {
        label: 'Quit Study Tracker',
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ]);
    tray.setContextMenu(menu);
    tray.on('click', () => {
      if (!mainWindow) return;
      if (mainWindow.isVisible()) {
        mainWindow.focus();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch (_) {
    tray = null;
  }
}

ipcMain.on('st:notify', (_ev, payload) => {
  try {
    const title = String(payload?.title || 'Study Tracker');
    const body = String(payload?.body || '');
    const iconPath = getIconPath();
    if (Notification.isSupported()) {
      const n = new Notification({ title, body, icon: iconPath });
      n.on('click', () => {
        if (mainWindow) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
        }
      });
      n.show();
    }
  } catch (_) {}
});

ipcMain.on('st:open-external', (_ev, url) => {
  try {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
  } catch (_) {}
});

ipcMain.on('st:exit', () => {
  isQuitting = true;
  app.quit();
});

app.whenReady().then(() => {
  createWindow();
  createTray();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else if (mainWindow) mainWindow.show();
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
