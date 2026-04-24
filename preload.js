// preload.js v2 — 安全橋接層
// 新增：db (SQLite)、system (CPU/RAM) API

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {

  // ── PTY / Terminal ──────────────────────────
  pty: {
    spawn:    (opts) => ipcRenderer.invoke('pty:spawn', opts),
    write:    (data) => ipcRenderer.send('pty:write', data),
    resize:   (cols, rows) => ipcRenderer.send('pty:resize', { cols, rows }),
    onData:   (cb) => {
      const fn = (_, d) => cb(d);
      ipcRenderer.on('pty:data', fn);
      return () => ipcRenderer.removeListener('pty:data', fn);
    },
    onExit:   (cb) => {
      const fn = (_, code) => cb(code);
      ipcRenderer.on('pty:exit', fn);
      return () => ipcRenderer.removeListener('pty:exit', fn);
    },
  },

  // ── Claude / 同步操作 ───────────────────────
  claude: { launch: () => ipcRenderer.send('claude:launch') },
  sync:   { undo:   () => ipcRenderer.send('sync:undo') },

  // ── CPU / RAM 監控 ──────────────────────────
  system: {
    onStats: (cb) => {
      const fn = (_, stats) => cb(stats);
      ipcRenderer.on('system:stats', fn);
      return () => ipcRenderer.removeListener('system:stats', fn);
    },
  },

  // ── SQLite 資料庫 ───────────────────────────
  db: {
    // Session
    sessionEnsure: (opts)  => ipcRenderer.invoke('db:session:ensure', opts),
    sessionsList:  ()      => ipcRenderer.invoke('db:sessions:list'),
    sessionDelete: (opts)  => ipcRenderer.invoke('db:session:delete', opts),

    // 訊息
    messageSave:   (opts)  => ipcRenderer.invoke('db:message:save', opts),
    messagesGet:   (opts)  => ipcRenderer.invoke('db:messages:get', opts),

    // Undo
    undo:          (opts)  => ipcRenderer.invoke('db:undo', opts),
  },
  // ── 自訂視窗控制（Windows 無原生框架時使用）─────
  window: {
    minimize: () => ipcRenderer.send('win:minimize'),
    maximize: () => ipcRenderer.send('win:maximize'),
    close:    () => ipcRenderer.send('win:close'),
  },

});
