const { app, BrowserWindow, session } = require('electron');

let win;
app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = { ...details.requestHeaders };
    // Set a normal Chrome UA, remove sec-ch-ua
    headers['User-Agent'] = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
    for (const key of Object.keys(headers)) {
      if (key.toLowerCase().startsWith('sec-ch-ua')) delete headers[key];
    }
    callback({ requestHeaders: headers });
  });

  win = new BrowserWindow({
    width: 800, height: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    }
  });

  win.webContents.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
  
  win.webContents.on('did-start-navigation', () => {
    win.webContents.executeJavaScript(`
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    `);
  });

  win.loadURL('https://accounts.google.com/');

  win.webContents.on('did-finish-load', () => {
    console.log('Page loaded');
    win.webContents.executeJavaScript(`
      setTimeout(() => {
        const input = document.querySelector('input[type="email"]');
        if (input) {
          input.value = 'testemail123456@gmail.com';
          const nextBtn = document.querySelector('#identifierNext button');
          if (nextBtn) nextBtn.click();
          console.log('Clicked next');
          
          setTimeout(() => {
            const errorText = document.body.innerText;
            if (errorText.includes('browser') || errorText.includes('secure') || errorText.includes('安全')) {
              console.log('FAILED_SECURE');
            } else {
              console.log('SUCCESS_PASSED_EMAIL');
            }
          }, 3000);
        }
      }, 2000);
    `);
  });
});
