import { useRef, useState, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { FutagoKuma } from './Mascots';

function GeminiSprite({ state }) {
  const mascotState = state === 'generating' ? 'thinking'
    : state === 'injecting' ? 'typing'
    : 'idle';

  return (
    <div className="gemini-avatar-wrap">
      <div className={state === 'generating' ? 'sway' : 'bob'}>
        <FutagoKuma size={48} state={mascotState} />
      </div>
      <div className="avatar-status-label">
        {state === 'generating' && <span style={{ color: '#6EA986', fontSize: 10, fontWeight: 700 }}>Generating</span>}
        {state === 'injecting' && <span style={{ color: '#8FC3A4', fontSize: 10 }}>Injecting</span>}
        {state === 'idle' && <span className="idle-indicator">Gemini</span>}
      </div>
    </div>
  );
}

const GEMINI_EVENT_PREFIX = '__ENSEMBLE_GEMINI__';

const INJECT_SCRIPT = (text, autoSend) => `
(async function() {
  const INPUT_SELECTORS = [
    'rich-textarea div[contenteditable="true"]',
    'rich-textarea p[contenteditable="true"]',
    'rich-textarea .ql-editor',
    'div[contenteditable="true"][role="textbox"]',
    'div[role="textbox"][contenteditable="true"]',
    'div[contenteditable="true"][aria-label]',
    '[data-test-id="text-input"]',
    '.input-area [contenteditable]',
    'p[contenteditable="true"]',
    'div[contenteditable="true"]',
    'textarea[aria-label]',
    'textarea'
  ];

  let inputEl = null;
  let matchedSelector = null;

  for (const selector of INPUT_SELECTORS) {
    const candidate = document.querySelector(selector);
    if (candidate && (candidate.offsetWidth > 0 || candidate.offsetHeight > 0)) {
      inputEl = candidate;
      matchedSelector = selector;
      break;
    }
  }

  if (!inputEl) {
    return {
      success: false,
      error: 'Gemini input not found',
      sample: document.body?.innerText?.slice(0, 160) || ''
    };
  }

  const prompt = ${JSON.stringify(text)};
  inputEl.focus();
  await new Promise(resolve => setTimeout(resolve, 80));

  let injected = false;

  try {
    const dataTransfer = new DataTransfer();
    dataTransfer.setData('text/plain', prompt);
    document.execCommand('selectAll', false, null);
    inputEl.dispatchEvent(new ClipboardEvent('paste', {
      clipboardData: dataTransfer,
      bubbles: true,
      cancelable: true
    }));
    injected = true;
  } catch (_) {}

  if (!injected || !(inputEl.innerText || inputEl.value || '').trim()) {
    try {
      inputEl.focus();
      document.execCommand('selectAll', false, null);
      document.execCommand('delete', false, null);
      document.execCommand('insertText', false, prompt);
      injected = true;
    } catch (_) {}
  }

  if (!injected || !(inputEl.innerText || inputEl.value || '').trim()) {
    if ('value' in inputEl) {
      inputEl.value = prompt;
    } else {
      inputEl.textContent = prompt;
    }
    injected = true;
  }

  inputEl.dispatchEvent(new InputEvent('input', {
    inputType: 'insertText',
    data: prompt,
    bubbles: true
  }));
  inputEl.dispatchEvent(new Event('change', { bubbles: true }));

  const result = { success: true, selector: matchedSelector };

  if (${autoSend}) {
    await new Promise(resolve => setTimeout(resolve, 350));

    const SEND_SELECTORS = [
      'button[data-test-id="send-button"]',
      'button[aria-label="Send message"]',
      'button[aria-label*="send" i]',
      'button[mattooltip*="send" i]',
      'button[aria-label*="submit" i]',
      '.send-button',
      'button[type="submit"]',
      'button svg[data-icon="send"]'
    ];

    let sent = false;

    for (const selector of SEND_SELECTORS) {
      const target = document.querySelector(selector);
      const button = target?.closest('button') ?? target;
      if (button && !button.disabled && button.offsetParent !== null) {
        button.click();
        sent = true;
        break;
      }
    }

    if (!sent) {
      inputEl.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true
      }));
      sent = true;
    }

    result.sent = sent;
  }

  return result;
})();
`;

const GeminiPanel = forwardRef(function GeminiPanel({ onStateChange, onMessage }, ref) {
  const webviewRef = useRef(null);
  const pendingInjectsRef = useRef([]);
  const lastResponseRef = useRef('');

  const [state, setState] = useState('idle');
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [zoom, setZoom] = useState(0.85);
  const [log, setLog] = useState([]);
  const [authStep, setAuthStep] = useState('idle');

  const updateState = useCallback((nextState) => {
    setState(nextState);
    onStateChange?.(nextState);
  }, [onStateChange]);

  const addLog = useCallback((message) => {
    setLog((prev) => [...prev.slice(-4), `${new Date().toLocaleTimeString()} ${message}`]);
  }, []);

  const applyZoom = useCallback((nextZoom) => {
    const clamped = Math.min(1.2, Math.max(0.4, nextZoom));
    setZoom(clamped);
    try {
      webviewRef.current?.setZoomFactor(clamped);
    } catch (_) {}
  }, []);

  const performInject = useCallback(async (text, { autoSend = false } = {}) => {
    updateState('injecting');
    addLog(`Injecting${autoSend ? ' + send' : ''}: ${text.slice(0, 30)}...`);

    try {
      const result = await window.electronAPI.gemini.inject(INJECT_SCRIPT(text, autoSend));
      if (result?.success) {
        addLog(`Injected via ${result.selector}${result.sent ? ' and sent' : ''}`);
      } else {
        addLog(`Inject failed: ${result?.error || 'unknown error'}`);
      }
      return result;
    } catch (error) {
      addLog(`Inject failed: ${error.message}`);
      return { success: false, error: error.message };
    } finally {
      updateState('idle');
    }
  }, [addLog, updateState]);

  const injectText = useCallback(async (text, options = {}) => {
    const prompt = text?.trim();
    if (!prompt) return { success: false, error: 'Empty prompt' };

    if (!isLoaded) {
      pendingInjectsRef.current.push({ text: prompt, options });
      addLog('Gemini is still loading, queued the prompt');
      return { success: true, queued: true };
    }

    return performInject(prompt, options);
  }, [addLog, isLoaded, performInject]);

  const triggerUndo = useCallback(async () => {
    addLog('Clearing Gemini input');
    try {
      await window.electronAPI.gemini.inject(`
        (function() {
          const stopBtn = document.querySelector('[data-test-id="stop-button"], button[aria-label*="stop" i]');
          if (stopBtn) stopBtn.click();
          const editors = document.querySelectorAll('[contenteditable="true"], [role="textbox"], textarea');
          editors.forEach((el) => {
            el.focus();
            document.execCommand('selectAll');
            document.execCommand('delete');
            if ('value' in el) el.value = '';
            else el.textContent = '';
          });
          return { stopped: !!stopBtn, cleared: editors.length };
        })();
      `);
      addLog('Input cleared');
    } catch (error) {
      addLog(`Clear failed: ${error.message}`);
    }
  }, [addLog]);

  useImperativeHandle(ref, () => ({
    inject: injectText,
    triggerUndo,
  }), [injectText, triggerUndo]);

  const handleOpenLogin = useCallback(async () => {
    setAuthStep('waiting');
    addLog('Opening Google login window');

    try {
      const result = await window.electronAPI?.auth?.openLoginWindow();
      if (result?.success) {
        addLog('Login completed, reloading Gemini');
        setAuthStep('success');
        setIsLoaded(false);
        setTimeout(() => webviewRef.current?.loadURL('https://gemini.google.com'), 500);
      } else {
        addLog(`Login failed: ${result?.error || 'unknown error'}`);
        setAuthStep('error');
      }
    } catch (error) {
      addLog(`Login failed: ${error.message}`);
      setAuthStep('error');
    }
  }, [addLog]);

  useEffect(() => {
    const webview = webviewRef.current;
    if (!webview) return undefined;

    const handleFinishLoad = () => {
      setIsLoaded(true);
      setLoadError(null);
      addLog('Gemini webview loaded');
      try {
        webview.setZoomFactor(zoom);
      } catch (_) {}
    };

    const handleFailLoad = (event) => {
      if (event.errorCode === -3) return;
      setLoadError(`Load failed [${event.errorCode}]`);
      addLog(`Load failed: ${event.errorDescription || 'unknown error'}`);
    };

    const handleDomReady = () => {
      try {
        webview.setZoomFactor(zoom);
      } catch (_) {}
      setIsLoaded(true);
      webview.insertCSS('html, body { height: 100% !important; overflow: auto !important; }').catch(() => {});
    };

    const handleNewWindow = (event) => {
      event.preventDefault();
      const url = event.url || event.detail?.url;
      if (url) webview.loadURL(url);
    };

    const handleConsoleMessage = (event) => {
      const message = event.message || '';
      if (!message.startsWith(GEMINI_EVENT_PREFIX)) return;

      try {
        const payload = JSON.parse(message.slice(GEMINI_EVENT_PREFIX.length));

        if (payload.type === 'ready') {
          setIsLoaded(true);
          addLog('Gemini observer attached');
          return;
        }

        if (payload.type === 'status') {
          updateState(payload.payload?.generating ? 'generating' : 'idle');
          return;
        }

        if (payload.type === 'response') {
          const text = payload.payload?.text?.trim();
          if (text && text !== lastResponseRef.current) {
            lastResponseRef.current = text;
            addLog(`Captured response: ${text.slice(0, 24)}...`);
            onMessage?.(text);
          }
          updateState(payload.payload?.generating ? 'generating' : 'idle');
        }
      } catch (_) {}
    };

    webview.addEventListener('did-finish-load', handleFinishLoad);
    webview.addEventListener('did-fail-load', handleFailLoad);
    webview.addEventListener('dom-ready', handleDomReady);
    webview.addEventListener('new-window', handleNewWindow);
    webview.addEventListener('console-message', handleConsoleMessage);

    return () => {
      webview.removeEventListener('did-finish-load', handleFinishLoad);
      webview.removeEventListener('did-fail-load', handleFailLoad);
      webview.removeEventListener('dom-ready', handleDomReady);
      webview.removeEventListener('new-window', handleNewWindow);
      webview.removeEventListener('console-message', handleConsoleMessage);
    };
  }, [addLog, onMessage, updateState, zoom]);

  useEffect(() => {
    if (!isLoaded || pendingInjectsRef.current.length === 0) return;

    const pending = [...pendingInjectsRef.current];
    pendingInjectsRef.current = [];

    (async () => {
      for (const item of pending) {
        await performInject(item.text, item.options);
      }
    })();
  }, [isLoaded, performInject]);

  // ── IPC polling 回應監聽（主程序 poller 的結果）──
  useEffect(() => {
    const api = window.electronAPI?.gemini;
    if (!api?.onResponse) return undefined;

    const unsubResponse = api.onResponse((data) => {
      const text = data.text?.trim();
      if (text && text !== lastResponseRef.current) {
        lastResponseRef.current = text;
        addLog(`回覆擷取: ${text.slice(0, 30)}...`);
        onMessage?.(text);
      }
      updateState('idle');
    });

    const unsubStatus = api.onStatus?.((data) => {
      updateState(data.generating ? 'generating' : 'idle');
    });

    return () => {
      unsubResponse?.();
      unsubStatus?.();
    };
  }, [addLog, onMessage, updateState]);

  useEffect(() => {
    if (!window.electronAPI?.auth?.onLoginSuccess) return undefined;

    const unbind = window.electronAPI.auth.onLoginSuccess(() => {
      addLog('Google login callback received, reloading Gemini');
      setAuthStep('success');
      setIsLoaded(false);
      setTimeout(() => webviewRef.current?.loadURL('https://gemini.google.com'), 500);
    });

    return unbind;
  }, [addLog]);

  return (
    <div className="panel gemini-panel">
      <div className={`gemini-border-glow ${state === 'generating' ? 'active' : ''}`} />

      <div className="panel-header gemini-header">
        <div className="panel-title-row">
          <GeminiSprite state={state} />
          <div className="panel-meta">
            <h2 className="panel-name gemini-gradient-text">
              Gemini <span className="version-tag" style={{ color: 'var(--gemini-a)' }}>WebView</span>
            </h2>
            <div className="panel-subtitle">Shared browser session and DOM injection bridge</div>
          </div>
        </div>

        <div className="panel-actions">
          {authStep === 'idle' || authStep === 'error' ? (
            <button
              className="action-btn action-btn-login"
              title="Open Google login for Gemini"
              onClick={handleOpenLogin}
            >
              Login Google
            </button>
          ) : authStep === 'waiting' ? (
            <button className="action-btn action-btn-login" disabled>
              Waiting Login
            </button>
          ) : (
            <button
              className="action-btn action-btn-login"
              style={{ background: '#2E7D32', color: '#fff' }}
              title="Logged in"
              onClick={handleOpenLogin}
            >
              Logged In
            </button>
          )}

          <button className="action-btn" title="Zoom out" onClick={() => applyZoom(zoom - 0.1)}>
            -
          </button>
          <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', minWidth: 32, textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button className="action-btn" title="Zoom in" onClick={() => applyZoom(zoom + 0.1)}>
            +
          </button>
          <button
            className="action-btn action-btn-gemini"
            onClick={() => {
              setIsLoaded(false);
              webviewRef.current?.reload();
            }}
          >
            Reload
          </button>
          <button className="action-btn" onClick={() => webviewRef.current?.openDevTools()}>
            DevTools
          </button>
        </div>
      </div>

      <div className="webview-wrapper">
        <div
          className="webview-border-box"
          style={{
            borderColor: state === 'generating' ? 'var(--gemini-a)' : 'var(--border)',
            boxShadow: state === 'generating'
              ? '0 0 20px rgba(143,195,164,0.3), inset 0 0 20px rgba(143,195,164,0.05)'
              : '0 2px 12px rgba(150,110,85,0.08)'
          }}
        >
          <webview
            ref={webviewRef}
            src="https://gemini.google.com"
            className="gemini-webview"
            partition="persist:gemini"
            allowpopups="true"
            useragent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
          />

          {!isLoaded && (
            <div className="webview-loading">
              <span className="loading-star">*</span>
              <p>Loading Gemini...</p>
              {loadError ? (
                <p className="loading-hint" style={{ color: 'var(--gemini-b)' }}>
                  {loadError}
                </p>
              ) : (
                <p
                  className="loading-hint"
                  style={{
                    fontSize: '13px',
                    color: '#1558D6',
                    background: '#E8F0FE',
                    padding: '10px 15px',
                    borderRadius: '8px',
                    border: '1px solid #ADC6FF'
                  }}
                >
                  If Gemini is not logged in yet, use the login button above first.
                </p>
              )}
            </div>
          )}

          {log.length > 0 && (
            <div className="inject-log">
              {log.map((entry, index) => (
                <div key={index} className="log-line">{entry}</div>
              ))}
            </div>
          )}

          <div className={`connection-badge ${isLoaded ? 'connected' : 'disconnected'}`}>
            <span className="badge-dot" />
            {isLoaded ? 'Session Connected' : 'Connecting...'}
          </div>
        </div>
      </div>
    </div>
  );
});

export default GeminiPanel;
