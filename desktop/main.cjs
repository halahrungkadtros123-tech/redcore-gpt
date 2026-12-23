const { app, BrowserWindow, shell, dialog } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 47831;
const ORIGIN = `http://localhost:${PORT}`;
const SERVER_URL = 'https://pusat-bantuan-redcoregpt.vercel.app';
const ROOT = path.join(__dirname, '..');
const HTML_URL = 'https://raw.githubusercontent.com/halahrungkadtros123-tech/redcore-gpt/main/RedCoreGpt.html';

// Ambil HTML terbaru dari GitHub; kalau gagal pakai salinan terakhir, lalu bawaan EXE
async function latestHtml() {
  const cache = path.join(app.getPath('userData'), 'RedCoreGpt.html');
  const ok = t => t.length > 100000 && /<\/html>\s*$/i.test(t) && t.includes('RedCoreGpt');
  try {
    const r = await fetch(`${HTML_URL}?t=${Date.now()}`, { signal: AbortSignal.timeout(10000) });
    if (r.ok) {
      const t = await r.text();
      if (ok(t)) { fs.writeFileSync(cache, t); return t; }
    }
  } catch {}
  try {
    const t = fs.readFileSync(cache, 'utf8');
    if (ok(t)) return t;
  } catch {}
  return fs.readFileSync(path.join(ROOT, 'RedCoreGpt.html'), 'utf8');
}

// Google menolak login dari user agent yang menyebut Electron
app.userAgentFallback = app.userAgentFallback
  .replace(/ Electron\/\S+/i, '')
  .replace(/ redcoregpt[^\/ ]*\/\S+/i, '');

// Sajikan aplikasi lewat http://localhost (Google tidak mendukung file://)
function startServer() {
  const server = http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    const file = url === '/' || url === '/RedCoreGpt.html' ? 'RedCoreGpt.html'
      : url === '/config.json' ? 'config.json' : null;
    if (!file) { res.writeHead(404); return res.end(); }
    const isHtml = file.endsWith('.html');
    const load = isHtml ? latestHtml() : fs.promises.readFile(path.join(ROOT, file), 'utf8');
    load.then(data => {
      // Tanpa ini rcBase() akan mengira localhost adalah server
      if (isHtml) data = data.replace(/<head[^>]*>/i, m => `${m}<script>window.RC_SERVER_URL=${JSON.stringify(SERVER_URL)};</script>`);
      res.writeHead(200, {
        'Content-Type': (isHtml ? 'text/html' : 'application/json') + '; charset=utf-8',
        'Referrer-Policy': 'no-referrer-when-downgrade',
        'Cache-Control': 'no-store'
      });
      res.end(data);
    }).catch(() => { res.writeHead(500); res.end(); });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, 'localhost', resolve);
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 760,
    minHeight: 600,
    show: false,
    backgroundColor: '#101014',
    autoHideMenuBar: true,
    title: 'RedCoreGpt',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  win.once('ready-to-show', () => win.show());
  win.loadURL(`${ORIGIN}/`);

  win.webContents.setWindowOpenHandler(({ url }) => {
    // Popup login Google harus dibuka di dalam aplikasi
    if (url.startsWith('https://accounts.google.com/')) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 500, height: 650, autoHideMenuBar: true } };
    }
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(ORIGIN) && /^https:\/\//i.test(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
  app.whenReady().then(async () => {
    try { await startServer(); } catch (e) {
      dialog.showErrorBox('RedCoreGpt', `Port ${PORT} tidak bisa dipakai: ${e.message}`);
      return app.quit();
    }
    createWindow();
  });
}

app.on('window-all-closed', () => app.quit());
