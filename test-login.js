const { app, BrowserWindow, session } = require('electron');

app.commandLine.appendSwitch('disable-features', 'WebAuthentication');
app.name = 'Google Chrome';

let win;
app.whenReady().then(() => {
  const filter = {
    urls: ['https://*.google.com/*', 'https://accounts.google.com/*']
  };

  session.defaultSession.webRequest.onBeforeSendHeaders(filter, (details, callback) => {
    // 徹底偽裝成 Firefox，移除所有 Chromium 專屬的 sec-ch-ua 標頭
    const headers = { ...details.requestHeaders };
    
    // 移除 Electron 特有
    delete headers['X-Frame-Options'];
    delete headers['Sec-Fetch-Mode'];
    
    // 移除 Chromium 的 Client Hint 標頭
    const keys = Object.keys(headers);
    for (const key of keys) {
      if (key.toLowerCase().startsWith('sec-ch-ua')) {
        delete headers[key];
      }
    }
    
    callback({ requestHeaders: headers });
  });

  win = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    }
  });

  // 使用 Firefox UA 繞過 Google 的 Chromium 安全檢查
  const FIREFOX_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0';
  win.webContents.userAgent = FIREFOX_UA;
  app.userAgentFallback = FIREFOX_UA;

  win.loadURL('https://accounts.google.com/signin/v2/identifier?service=lso&flowName=GlifWebSignIn&continue=https://gemini.google.com');
  
  win.webContents.on('did-finish-load', () => {
    console.log('Page loaded');
    // We will automatically enter a fake email and click next to see if we get blocked.
    win.webContents.executeJavaScript(`
      setTimeout(() => {
        const input = document.querySelector('input[type="email"]');
        if (input) {
          input.value = 'testemail@gmail.com';
          const nextBtn = document.querySelector('#identifierNext button');
          if (nextBtn) nextBtn.click();
          console.log('Clicked next');
        }
      }, 2000);
    `);
  });
});
