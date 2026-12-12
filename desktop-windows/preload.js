const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('StudyTrackerDesktop', {
  isDesktop: true,
  platform: process.platform,
  version: '2.18.45',
  notify: (title, body) => {
    try {
      ipcRenderer.send('st:notify', {
        title: String(title || 'Study Tracker').slice(0, 140),
        body: String(body || '').slice(0, 320)
      });
      return true;
    } catch (_) {
      return false;
    }
  },
  exitApp: () => {
    try {
      ipcRenderer.send('st:exit');
    } catch (_) {}
  },
  openExternal: (url) => {
    try {
      const s = String(url || '').trim();
      if (/^https?:\/\//i.test(s)) {
        ipcRenderer.send('st:open-external', s);
        return true;
      }
    } catch (_) {}
    return false;
  }
});
