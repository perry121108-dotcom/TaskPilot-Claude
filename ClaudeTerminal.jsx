// ClaudeTerminal.jsx v3
// Q版麻糬兔 吉祥物 + forwardRef + xterm 亮色主題

import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import '@xterm/xterm/css/xterm.css';
import { MochiBun } from './Mascots';

// ── Q版 Claude 頭像（使用吉祥物） ────────────────
function ClaudeAvatar({ state }) {
  const mascotState = state === 'thinking' ? 'thinking'
                    : state === 'typing'   ? 'typing'
                    : 'idle';
  return (
    <div className="claude-avatar-wrap">
      <div className={state === 'thinking' ? 'sway' : 'breathe'}>
        <MochiBun size={48} state={mascotState} />
      </div>
      <div className="avatar-status-label">
        {state === 'thinking' && (
          <span className="thinking-indicator">
            思考中
            <span className="dot" style={{ animationDelay: '0ms' }}>.</span>
            <span className="dot" style={{ animationDelay: '200ms' }}>.</span>
            <span className="dot" style={{ animationDelay: '400ms' }}>.</span>
          </span>
        )}
        {state === 'typing'   && <span className="typing-indicator">輸入中...</span>}
        {(!state || state === 'idle') && <span className="idle-indicator">Claude</span>}
      </div>
    </div>
  );
}

// ── 主組件（forwardRef，暴露 inject / triggerUndo）────
// 去除 ANSI 跳脫碼
const ANSI_REGEX = /\x1b\[[0-9;?]*[mGKHFABCDEFGnJuhlr]|\x1b[()][AB0-9]|\x1b=/g;
const stripAnsi = (s) => s.replace(ANSI_REGEX, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

const ClaudeTerminal = forwardRef(function ClaudeTerminal({ onStateChange, onMessage, cpuExpression }, ref) {
  const termRef         = useRef(null);
  const xtermRef        = useRef(null);
  const fitAddonRef     = useRef(null);
  const outputBufRef    = useRef('');
  const wasBusyRef      = useRef(false);
  const [claudeState, setClaudeState] = useState('idle');
  const [isReady, setIsReady]         = useState(false);

  const updateState = useCallback((state) => {
    const busy = state === 'thinking' || state === 'typing';
    // Claude 從 busy → idle：flush 輸出到 onMessage
    if (wasBusyRef.current && !busy) {
      const content = outputBufRef.current.trim();
      if (content) {
        onMessage?.(content);
        outputBufRef.current = '';
      }
    }
    wasBusyRef.current = busy;
    setClaudeState(state);
    onStateChange?.(state);
  }, [onStateChange, onMessage]);

  // 暴露給 App.jsx 的 API（保持與 GeminiPanel 介面一致）
  useImperativeHandle(ref, () => ({
    inject: (text) => {
      // Claude 是 PTY，直接寫入
      window.electronAPI?.pty.write(text + '\r');
    },
    triggerUndo: () => {
      window.electronAPI?.sync.undo();
    },
  }));

  useEffect(() => {
    if (!termRef.current || xtermRef.current) return;

    // ── 初始化 xterm.js（亮色和菓子主題）─────────
    const xterm = new Terminal({
      fontFamily: '"JetBrains Mono", "Cascadia Code", "Fira Code", monospace',
      fontSize: 13,
      lineHeight: 1.55,
      cursorBlink: true,
      cursorStyle: 'block',
      copyOnSelect: true,
      theme: {
        background:    '#FFFBEE',   // 奶油底
        foreground:    '#3D2B1F',   // 深棕文字
        cursor:        '#E89CA1',   // 玫瑰粉游標
        cursorAccent:  '#FFFBEE',
        black:         '#EDE0D4',
        red:           '#D4777D',
        green:         '#6EA986',
        yellow:        '#C8963A',
        blue:          '#7A9EC0',
        magenta:       '#B07AAF',
        cyan:          '#5A9E9A',
        white:         '#3D2B1F',
        brightBlack:   '#9A7B65',
        brightBlue:    '#5A8AAF',
        brightGreen:   '#4A8A66',
        brightYellow:  '#A87830',
        brightRed:     '#C05060',
        brightMagenta: '#9060A0',
        brightCyan:    '#3A7A78',
        brightWhite:   '#1A0C06',
        selectionBackground: 'rgba(232,156,161,0.20)',
      },
      allowProposedApi: true,
      scrollback: 5000,
    });

    const fitAddon     = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    xterm.loadAddon(fitAddon);
    xterm.loadAddon(webLinksAddon);
    xterm.open(termRef.current);
    fitAddon.fit();

    xtermRef.current   = xterm;
    fitAddonRef.current = fitAddon;

    // ── 歡迎畫面 ─────────────────────────────
    xterm.writeln('\x1b[91m╔══════════════════════════════════════════╗\x1b[0m');
    xterm.writeln('\x1b[91m║  \x1b[1;33mTaskPilot Claude\x1b[0m\x1b[91m  🌸  Claude Terminal  ║\x1b[0m');
    xterm.writeln('\x1b[91m╚══════════════════════════════════════════╝\x1b[0m');
    xterm.writeln('');
    xterm.writeln('\x1b[90m  輸入 \x1b[33mclaude\x1b[90m 啟動 AI 對話，或使用下方快捷鍵。\x1b[0m');
    xterm.writeln('');

    // ── 連接 node-pty ─────────────────────────
    const api = window.electronAPI?.pty;

    if (api) {
      const { cols, rows } = xterm;
      api.spawn({ cols, rows }).then(({ pid }) => {
        if (pid) setIsReady(true);
      });

      const removeDataListener = api.onData((data) => {
        xterm.write(data);
        outputBufRef.current += stripAnsi(data);
        // 啟發式狀態偵測
        if (data.includes('⠋') || data.includes('⠙') || data.includes('⠸') ||
            data.includes('⠴') || data.includes('⠦') || data.includes('Thinking')) {
          updateState('thinking');
        } else if (data.includes('\x1b[?25h') || /\$\s*$/.test(data) || />\s*$/.test(data)) {
          updateState('idle');
        }
      });

      // Ctrl+C：有選取 → 複製，無選取 → 送 SIGINT
      // Ctrl+V：從系統剪貼板貼上
      xterm.attachCustomKeyEventHandler((e) => {
        if (e.ctrlKey && e.key === 'c') {
          if (xterm.hasSelection()) {
            navigator.clipboard.writeText(xterm.getSelection()).catch(() => {});
            return false;
          }
          return true; // 無選取 → 照常送 \x03
        }
        if (e.ctrlKey && e.key === 'v') {
          navigator.clipboard.readText().then((text) => {
            if (text) api.write(text);
          }).catch(() => {});
          return false;
        }
        return true;
      });

      xterm.onData((data) => {
        api.write(data);
        updateState('typing');
      });

      const removeExitListener = api.onExit((code) => {
        xterm.writeln(`\r\n\x1b[33m[PTY 已退出，代碼: ${code}]\x1b[0m`);
        updateState('idle');
      });

      return () => {
        removeDataListener?.();
        removeExitListener?.();
        xterm.dispose();
        xtermRef.current = null;
      };
    } else {
      // 非 Electron 環境：模擬模式
      xterm.writeln('\x1b[33m  [模擬模式] 非 Electron 環境，PTY 不可用。\x1b[0m');
      xterm.writeln('\x1b[90m  這是 UI 預覽，在 Electron 中執行以啟動真實 CLI。\x1b[0m\r\n');
      xterm.write('$ ');
      xterm.onData((d) => {
        xterm.write(d);
        if (d === '\r') xterm.write('\n$ ');
      });
      setIsReady(true);
      return () => { xterm.dispose(); xtermRef.current = null; };
    }
  }, []);

  // 視窗 Resize → fitAddon
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (fitAddonRef.current && xtermRef.current) {
        fitAddonRef.current.fit();
        const { cols, rows } = xtermRef.current;
        window.electronAPI?.pty.resize(cols, rows);
      }
    });
    if (termRef.current) ro.observe(termRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="panel claude-panel">
      {/* 面板標題列 */}
      <div className="panel-header claude-header">
        <div className="panel-title-row">
          <ClaudeAvatar state={claudeState} />
          <div className="panel-meta">
            <h2 className="panel-name" style={{ color: 'var(--claude-dim)' }}>
              Claude <span className="version-tag" style={{ color: 'var(--claude-primary)' }}>CLI</span>
            </h2>
            <div className="panel-subtitle">Terminal · node-pty</div>
          </div>
        </div>
        {/* 快捷操作 */}
        <div className="panel-actions">
          <button
            className="action-btn"
            onClick={() => window.electronAPI?.claude.launch()}
            title="啟動 claude"
          >▶ 啟動</button>
          <button
            className="action-btn action-btn-danger"
            onClick={() => window.electronAPI?.pty.write('\x03')}
            title="Ctrl+C 中斷"
          >⏹ 中斷</button>
          <button
            className="action-btn"
            title="複製選取文字（或先選取再點）"
            onClick={() => {
              const sel = xtermRef.current?.getSelection();
              if (sel) {
                navigator.clipboard.writeText(sel).catch(() => {});
              }
            }}
          >📋 複製</button>
        </div>
      </div>

      {/* xterm 容器 */}
      <div className="terminal-container" ref={termRef} />

      {/* CRT 掃描線疊層（裝飾用） */}
      <div className="crt-overlay" aria-hidden="true" />

      {/* 連線狀態指示燈 */}
      <div className={`connection-badge ${isReady ? 'connected' : 'disconnected'}`}>
        <span className="badge-dot" />
        {isReady ? 'PTY 已連線' : '等待連線...'}
      </div>
    </div>
  );
});

export default ClaudeTerminal;
