const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const os = require('os');

app.commandLine.appendSwitch('disable-features', 'WebAuthentication');

app.setAsDefaultProtocolClient('taskpilot-claude');
const gotTheLock = app.requestSingleInstanceLock();

let mainWindow;
let ptyProcess = null;
let db = null;
let sysMonitorTimer = null;

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (_, argv) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }

    const link = argv.find((arg) => arg.startsWith('taskpilot-claude://'));
    if (link) {
      mainWindow?.webContents.send('auth:deeplink', link);
    }
  });
}

function initDatabase() {
  try {
    const Database = require('better-sqlite3');
    const dbPath = path.join(app.getPath('userData'), 'taskpilot-claude.db');
    db = new Database(dbPath);

    db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id         TEXT    PRIMARY KEY,
        title      TEXT    DEFAULT 'New Session',
        created_at INTEGER DEFAULT (strftime('%s','now')),
        updated_at INTEGER DEFAULT (strftime('%s','now'))
      );

      CREATE TABLE IF NOT EXISTS messages (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id   TEXT    NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        model        TEXT    NOT NULL CHECK(model IN ('claude','gemini','user')),
        content      TEXT    NOT NULL,
        content_type TEXT    DEFAULT 'text',
        created_at   INTEGER DEFAULT (strftime('%s','now'))
      );

      CREATE INDEX IF NOT EXISTS idx_msg_session ON messages(session_id, id);
    `);

    console.log('SQLite initialized:', dbPath);
  } catch (error) {
    console.error('SQLite init failed:', error.message);
    db = null;
  }
}

function createWindow() {
  const isWin = process.platform === 'win32';
  const isMac = process.platform === 'darwin';

  mainWindow = new BrowserWindow({
    width: 1600,
    height: 960,
    minWidth: 1200,
    minHeight: 700,
    title: 'TaskPilot Claude',
    titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
    ...(isWin ? { frame: false } : {}),
    backgroundColor: '#FAF6F0',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
      sandbox: false,
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist/index.html'));
  }
}

function spawnClaudePty(cols = 80, rows = 24) {
  try {
    const pty = require('node-pty');
    const shellPath = os.platform() === 'win32' ? 'cmd.exe' : (process.env.SHELL || '/bin/bash');

    ptyProcess = pty.spawn(shellPath, [], {
      name: 'xterm-256color',
      cols,
      rows,
      cwd: os.homedir(),
      env: { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor', FORCE_COLOR: '3' },
    });

    ptyProcess.onData((data) => mainWindow?.webContents.send('pty:data', data));
    ptyProcess.onExit(({ exitCode }) => {
      ptyProcess = null;
      mainWindow?.webContents.send('pty:exit', exitCode);
    });

    console.log(`PTY started (PID: ${ptyProcess.pid})`);
  } catch (error) {
    console.error('node-pty failed:', error.message);
    setTimeout(() => {
      mainWindow?.webContents.send(
        'pty:data',
        '\r\n\x1b[31m[TaskPilot Claude]\x1b[0m node-pty is missing.\r\n\x1b[33m  npm install\x1b[0m\r\n\r\n'
      );
    }, 800);
  }
}

function startSystemMonitor() {
  let prevCpus = os.cpus();

  const getDeltaCpuPercent = () => {
    const cpus = os.cpus();
    let totalDiff = 0;
    let idleDiff = 0;

    cpus.forEach((cpu, index) => {
      const prev = prevCpus[index];
      const total = Object.values(cpu.times).reduce((a, b) => a + b, 0);
      const prevTotal = Object.values(prev.times).reduce((a, b) => a + b, 0);
      totalDiff += total - prevTotal;
      idleDiff += cpu.times.idle - prev.times.idle;
    });

    prevCpus = cpus;
    return totalDiff === 0 ? 0 : Math.round(((totalDiff - idleDiff) / totalDiff) * 100);
  };

  sysMonitorTimer = setInterval(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;

    const total = os.totalmem();
    const free = os.freemem();

    mainWindow.webContents.send('system:stats', {
      cpuPercent: getDeltaCpuPercent(),
      memPercent: Math.round(((total - free) / total) * 100),
      totalMemGB: +(total / 1024 ** 3).toFixed(1),
      freeMemGB: +(free / 1024 ** 3).toFixed(1),
    });
  }, 2000);
}

ipcMain.on('pty:write', (_, data) => ptyProcess?.write(data));
ipcMain.on('pty:resize', (_, { cols, rows }) => ptyProcess?.resize(cols, rows));
ipcMain.handle('pty:spawn', (_, { cols, rows }) => {
  if (!ptyProcess) spawnClaudePty(cols, rows);
  return { pid: ptyProcess?.pid ?? null };
});
ipcMain.on('claude:launch', () => ptyProcess?.write('claude\r'));

ipcMain.on('sync:undo', () => {
  if (ptyProcess) {
    ptyProcess.write('\x03');
    setTimeout(() => ptyProcess?.write('/undo\r'), 150);
  }
});

ipcMain.on('win:minimize', () => mainWindow?.minimize());
ipcMain.on('win:maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize();
  else mainWindow?.maximize();
});
ipcMain.on('win:close', () => mainWindow?.close());

ipcMain.handle('db:session:ensure', (_, { sessionId, title }) => {
  if (!db) return null;
  db.prepare('INSERT OR IGNORE INTO sessions (id, title) VALUES (?, ?)').run(sessionId, title || 'New Session');
  return db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
});

ipcMain.handle('db:message:save', (_, { sessionId, model, content, contentType }) => {
  if (!db) return null;
  const result = db.prepare(
    'INSERT INTO messages (session_id, model, content, content_type) VALUES (?, ?, ?, ?)'
  ).run(sessionId, model, content, contentType || 'text');
  db.prepare("UPDATE sessions SET updated_at = strftime('%s','now') WHERE id = ?").run(sessionId);
  return { id: result.lastInsertRowid };
});

ipcMain.handle('db:messages:get', (_, { sessionId, limit }) => {
  if (!db) return [];
  return db.prepare('SELECT * FROM messages WHERE session_id = ? ORDER BY id ASC LIMIT ?').all(sessionId, limit || 200);
});

ipcMain.handle('db:undo', (_, { sessionId, count }) => {
  if (!db) return { deleted: 0 };

  const amount = count || 2;
  const rows = db.prepare('SELECT id FROM messages WHERE session_id = ? ORDER BY id DESC LIMIT ?').all(sessionId, amount);
  if (!rows.length) return { deleted: 0 };

  const ids = rows.map((row) => row.id);
  const placeholders = ids.map(() => '?').join(',');
  const result = db.prepare(`DELETE FROM messages WHERE id IN (${placeholders})`).run(...ids);
  return { deleted: result.changes, undoneIds: ids };
});

ipcMain.handle('db:sessions:list', () => {
  if (!db) return [];
  return db.prepare('SELECT * FROM sessions ORDER BY updated_at DESC LIMIT 50').all();
});

ipcMain.handle('db:session:delete', (_, { sessionId }) => {
  if (!db) return null;
  db.prepare('DELETE FROM messages WHERE session_id = ?').run(sessionId);
  db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
  return true;
});

app.whenReady().then(() => {
  if (process.argv.includes('--dev')) process.env.NODE_ENV = 'development';
  initDatabase();
  createWindow();
  startSystemMonitor();
});

app.on('window-all-closed', () => {
  clearInterval(sysMonitorTimer);
  if (ptyProcess) ptyProcess.kill();
  db?.close();
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
