import { useRef, useState } from 'react';
import { SOP_PHASES } from './SopTaskPanel';

const SOP_COMMANDS = [
  { cmd: '/discovery', desc: '切換到需求探索階段', icon: 'DS' },
  { cmd: '/blueprinting', desc: '切換到藍圖規劃階段', icon: 'BP' },
  { cmd: '/execution', desc: '切換到執行階段', icon: 'EX' },
  { cmd: '/validation', desc: '切換到驗證階段', icon: 'QA' },
  { cmd: '/phase', desc: '快速切換 SOP 階段', icon: 'PH' },
  { cmd: '/task', desc: '新增一筆 P1 任務', icon: 'T1' },
  { cmd: '/p0', desc: '新增一筆 P0 高優先任務', icon: 'P0' },
  { cmd: '/p1', desc: '新增一筆 P1 一般任務', icon: 'P1' },
  { cmd: '/new', desc: '建立新的 Session', icon: 'NW' },
  { cmd: '/stop', desc: '停止目前 Claude 執行', icon: 'ST' },
  { cmd: '/undo', desc: '復原上一個動作', icon: 'UN' },
  { cmd: '/claude', desc: '重新啟動 Claude CLI', icon: 'CL' },
];

const CLAUDE_SLASH_COMMANDS = [
  { cmd: '/add-dir', desc: '加入更多可存取目錄', icon: 'AD' },
  { cmd: '/bug', desc: '回報錯誤或問題', icon: 'BG' },
  { cmd: '/clear', desc: '清除 Claude 畫面內容', icon: 'CR' },
  { cmd: '/compact', desc: '壓縮上下文與目前對話內容', icon: 'CP' },
  { cmd: '/config', desc: '查看或調整 Claude 設定', icon: 'CF' },
  { cmd: '/cost', desc: '查看 Token 使用資訊', icon: 'CT' },
  { cmd: '/doctor', desc: '執行環境診斷', icon: 'DR' },
  { cmd: '/exit', desc: '離開 Claude Code', icon: 'EX' },
  { cmd: '/help', desc: '查看 Claude 指令說明', icon: 'HP' },
  { cmd: '/ide', desc: '連接或查看 IDE 整合', icon: 'ID' },
  { cmd: '/init', desc: '初始化 CLAUDE.md', icon: 'IN' },
  { cmd: '/login', desc: '登入 Claude 帳號', icon: 'LG' },
  { cmd: '/logout', desc: '登出 Claude 帳號', icon: 'LO' },
  { cmd: '/memory', desc: '查看或管理記憶內容', icon: 'MM' },
  { cmd: '/mcp', desc: '查看 MCP 工具或伺服器狀態', icon: 'MC' },
  { cmd: '/model', desc: '切換 Claude 模型', icon: 'MD' },
  { cmd: '/permissions', desc: '查看或調整權限策略', icon: 'PM' },
  { cmd: '/pr_comments', desc: '檢視 PR 評論輔助流程', icon: 'PR' },
  { cmd: '/review', desc: '請 Claude 進行 review', icon: 'RV' },
  { cmd: '/status', desc: '查看目前會話與環境狀態', icon: 'SS' },
  { cmd: '/terminal-setup', desc: '初始化終端環境', icon: 'TS' },
  { cmd: '/usage', desc: '查看 Token 使用量、花費與限制', icon: 'UG' },
  { cmd: '/vim', desc: '切換 Vim 輸入模式', icon: 'VM' },
  { cmd: '/reset', desc: '重設目前對話上下文', icon: 'RS' },
  { cmd: '/rewind', desc: '倒回前幾個操作步驟', icon: 'RW' },
  { cmd: '/plan', desc: '先規劃步驟再執行', icon: 'PL' },
  { cmd: '/agents', desc: '管理或召喚多個子代理', icon: 'AG' },
  { cmd: '/debug', desc: '開啟除錯日誌與診斷資訊', icon: 'DB' },
  { cmd: '/copy', desc: '複製某一則 Claude 回覆內容', icon: 'CY' },
];

const CLAUDE_CLI_COMMANDS = [
  { cmd: 'claude -p "你的任務"', desc: '單次執行任務並直接輸出結果', icon: 'P' },
  { cmd: 'claude -c', desc: '延續這個專案上一次未完成的對話', icon: 'C' },
  { cmd: 'claude -r "ID"', desc: '透過 Session ID 恢復特定歷史對話', icon: 'R' },
  { cmd: 'claude auth status', desc: '檢查登入狀態與綁定帳號', icon: 'AU' },
];

const matchesCommand = (command, query) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  return (
    command.cmd.toLowerCase().startsWith(normalized) ||
    command.cmd.toLowerCase().includes(normalized) ||
    command.desc.toLowerCase().includes(normalized)
  );
};

function CommandColumn({ title, tone = '', commands, onPick, accentColor }) {
  return (
    <section className="slash-column">
      <div className={`slash-group-hdr ${tone}`}>{title}</div>
      <div className="slash-list">
        {commands.length === 0 ? (
          <div className="slash-empty">沒有符合的指令</div>
        ) : (
          commands.map((command) => (
            <button
              key={command.cmd}
              className={`slash-item ${tone === 'slash-group-claude' ? 'slash-item-claude' : ''}`}
              onClick={() => onPick(command.cmd)}
            >
              <span className="slash-icon">{command.icon}</span>
              <span className="slash-copy">
                <span className="slash-cmd" style={accentColor ? { color: accentColor } : undefined}>
                  {command.cmd}
                </span>
                <span className="slash-desc">{command.desc}</span>
              </span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}

export default function SyncToolbar({
  onSend,
  onUndo,
  claudeState,
  sopPhase,
  messageCount = 0,
}) {
  const [input, setInput] = useState('');
  const [showCommands, setShowCommands] = useState(false);
  const [undoAnimating, setUndoAnimating] = useState(false);
  const inputRef = useRef(null);

  const handleSend = (text) => {
    if (!text.trim()) return;

    if (text.trim() === '/undo') {
      triggerUndo();
      setInput('');
      return;
    }

    onSend?.(text);
    setInput('');
    setShowCommands(false);
    inputRef.current?.focus();
  };

  const handleInput = (event) => {
    const nextValue = event.target.value;
    setInput(nextValue);
    setShowCommands(nextValue.startsWith('/'));
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend(input);
    }

    if (event.key === 'Escape') {
      setShowCommands(false);
    }
  };

  const triggerUndo = () => {
    setUndoAnimating(true);
    onUndo?.();
    setTimeout(() => setUndoAnimating(false), 800);
  };

  const filteredSop = SOP_COMMANDS.filter((command) => matchesCommand(command, input));
  const filteredClaudeSlash = CLAUDE_SLASH_COMMANDS.filter((command) => matchesCommand(command, input));
  const filteredClaudeCli = showCommands
    ? CLAUDE_CLI_COMMANDS
    : CLAUDE_CLI_COMMANDS.filter((command) => matchesCommand(command, input));
  const hasAnyCommands = showCommands;

  const isBusy = claudeState === 'thinking' || claudeState === 'typing';
  const currentPhase = SOP_PHASES.find((phase) => phase.id === sopPhase) ?? SOP_PHASES[0];

  return (
    <div className="sync-toolbar">
      {undoAnimating && (
        <div className="undo-erase-anim" aria-hidden="true">復原中...</div>
      )}

      {hasAnyCommands && (
        <div className="slash-menu">
          <div className="slash-grid">
            <CommandColumn
              title="SOP 指令"
              commands={filteredSop}
              onPick={handleSend}
            />
            <CommandColumn
              title="Claude Slash 指令"
              tone="slash-group-claude"
              commands={filteredClaudeSlash}
              onPick={handleSend}
              accentColor="var(--claude-primary)"
            />
            <CommandColumn
              title="Claude CLI 啟動指令"
              tone="slash-group-cli"
              commands={filteredClaudeCli}
              onPick={handleSend}
              accentColor="var(--sop-dark)"
            />
          </div>
        </div>
      )}

      <div className="toolbar-inner">
        <div className="model-status-row">
          <div className={`status-pill claude-pill ${claudeState}`}>
            <span className="pill-dot" />
            Claude {claudeState === 'thinking' ? '思考中' : claudeState === 'typing' ? '輸入中' : '待命'}
          </div>

          <div
            className="status-pill sop-phase-pill"
            style={{
              borderColor: currentPhase.color,
              color: currentPhase.color,
              background: `${currentPhase.color}12`,
            }}
          >
            {currentPhase.icon} {currentPhase.label}
          </div>

          {messageCount > 0 && (
            <div className="status-pill" style={{ marginLeft: 'auto', opacity: 0.7 }}>
              {messageCount} 則訊息
            </div>
          )}
        </div>

        <div className="input-row">
          <textarea
            ref={inputRef}
            className="unified-input"
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="輸入訊息給 Claude，或輸入 / 打開推薦指令"
            rows={1}
          />

          <button
            className={`send-btn${isBusy ? ' busy' : ''}`}
            onClick={() => handleSend(input)}
            disabled={!input.trim()}
            title="送出 (Enter)"
          >
            {isBusy ? '處理中' : '送出'}
          </button>

          <button
            className={`undo-btn${undoAnimating ? ' animating' : ''}`}
            onClick={triggerUndo}
            title="復原"
          >
            復原
          </button>
        </div>

        <div className="toolbar-hint">
          <span>
            `Enter` 送出，`Shift+Enter` 換行，輸入 `/` 可打開左右分欄的推薦指令
          </span>
          <span className="sop-badge">Claude SOP</span>
        </div>
      </div>
    </div>
  );
}
