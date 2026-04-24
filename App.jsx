import { useRef, useState, useCallback } from 'react';
import ClaudeTerminal from './ClaudeTerminal';
import SopTaskPanel, { SOP_PHASES } from './SopTaskPanel';
import SyncToolbar from './SyncToolbar';
import { useSystemStats } from './useSystemStats';
import { useSession } from './useSession';
import { EnsembleLogo } from './Mascots';
import './app.css';

function WinControls() {
  if (!window.electronAPI?.window) return null;

  return (
    <div className="win-controls">
      <button className="win-btn win-min" onClick={() => window.electronAPI.window.minimize()} title="Minimize">
        &#x2013;
      </button>
      <button className="win-btn win-max" onClick={() => window.electronAPI.window.maximize()} title="Maximize">
        &#x25A1;
      </button>
      <button className="win-btn win-close" onClick={() => window.electronAPI.window.close()} title="Close">
        ✕
      </button>
    </div>
  );
}

function SystemBar({ stats }) {
  const cpuColor = stats.cpuPercent >= 80 ? '#D4777D' : stats.cpuPercent >= 60 ? '#C8963A' : '#6EA986';
  const memColor = stats.memPercent >= 85 ? '#D4777D' : stats.memPercent >= 70 ? '#C8963A' : '#8FC3A4';

  return (
    <div className="system-bar">
      <div className="sys-metric">
        <span className="sys-label">CPU</span>
        <div className="sys-bar-track">
          <div className="sys-bar-fill" style={{ width: `${stats.cpuPercent}%`, background: cpuColor }} />
        </div>
        <span className="sys-value" style={{ color: cpuColor }}>{stats.cpuPercent}%</span>
      </div>

      <div className="sys-metric">
        <span className="sys-label">RAM</span>
        <div className="sys-bar-track">
          <div className="sys-bar-fill" style={{ width: `${stats.memPercent}%`, background: memColor }} />
        </div>
        <span className="sys-value" style={{ color: memColor }}>
          {(stats.totalMemGB - stats.freeMemGB).toFixed(1)} / {stats.totalMemGB}GB
        </span>
      </div>
    </div>
  );
}

function SessionSidebar({ sessions, currentId, onSwitch, onNew, onDelete }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className="session-toggle" onClick={() => setOpen((value) => !value)} title="Sessions">
        📚
      </button>

      {open && (
        <div className="session-sidebar">
          <div className="sidebar-header">
            <span>Sessions</span>
            <button className="sidebar-new-btn" onClick={onNew}>+ New</button>
          </div>

          <div className="session-list">
            {sessions.length === 0 && <div className="session-empty">No saved sessions</div>}

            {sessions.map((session) => (
              <div
                key={session.id}
                className={`session-item ${session.id === currentId ? 'active' : ''}`}
                onClick={() => {
                  onSwitch(session.id);
                  setOpen(false);
                }}
              >
                <div className="session-title">{session.title || 'Untitled session'}</div>
                <div className="session-date">
                  {new Date(session.updated_at * 1000).toLocaleDateString('zh-TW')}
                </div>
                <button
                  className="session-delete"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDelete(session.id);
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function AppHeader({
  stats,
  sessions,
  sessionId,
  onSwitchSession,
  onNewSession,
  onDeleteSession,
  sopPhase,
}) {
  const currentPhase = SOP_PHASES.find((phase) => phase.id === sopPhase) ?? SOP_PHASES[0];

  return (
    <header className="app-header">
      <div className="header-left">
        <div className="bob"><EnsembleLogo size={36} /></div>
        <h1 className="app-title">
          <span className="title-ensemble">TaskPilot</span>
          <span className="title-ai sop-gradient-text"> Claude</span>
        </h1>
        <span className="header-tagline">Claude SOP workspace</span>
      </div>

      <div className="header-center">
        <div className="pipeline-indicator">
          <div className="pipe-node claude-node">Claude</div>
          <div className="pipe-arrow">→</div>
          <div className="pipe-node sop-node" style={{ borderColor: currentPhase.color, color: currentPhase.color }}>
            {currentPhase.icon} {currentPhase.label}
          </div>
        </div>
      </div>

      <div className="header-right">
        <SystemBar stats={stats} />
        <SessionSidebar
          sessions={sessions}
          currentId={sessionId}
          onSwitch={onSwitchSession}
          onNew={onNewSession}
          onDelete={onDeleteSession}
        />
        <div
          className={`cpu-mood-dot mood-${stats.expression}`}
          title={`CPU: ${stats.cpuPercent}% | RAM: ${stats.memPercent}%`}
        />
        <WinControls />
      </div>
    </header>
  );
}

export default function App() {
  const sysStats = useSystemStats();
  const {
    sessionId,
    sessions,
    messages,
    saveMessage,
    switchSession,
    newSession,
    deleteSession,
    undoLast,
  } = useSession();

  const [claudeState, setClaudeState] = useState('idle');
  const [sopPhase, setSopPhase] = useState('discovery');

  const sopRef = useRef(null);

  const handleSend = useCallback((rawText) => {
    const text = rawText.trim();
    if (!text) return;

    if (/^\/discovery$/i.test(text)) {
      setSopPhase('discovery');
      return;
    }
    if (/^\/blueprinting$/i.test(text)) {
      setSopPhase('blueprinting');
      return;
    }
    if (/^\/execution$/i.test(text)) {
      setSopPhase('execution');
      return;
    }
    if (/^\/validation$/i.test(text)) {
      setSopPhase('validation');
      return;
    }

    const phaseMatch = text.match(/^\/phase\s+(\w+)/i);
    if (phaseMatch) {
      const phases = ['discovery', 'blueprinting', 'execution', 'validation'];
      const found = phases.find((phase) => phase.startsWith(phaseMatch[1].toLowerCase()));
      if (found) setSopPhase(found);
      return;
    }

    const taskMatch = text.match(/^\/(task|p1)\s+([\s\S]+)/i);
    if (taskMatch) {
      sopRef.current?.inject(taskMatch[2].trim(), { priority: 'P1' });
      return;
    }

    const p0Match = text.match(/^\/p0\s+([\s\S]+)/i);
    if (p0Match) {
      sopRef.current?.inject(p0Match[1].trim(), { priority: 'P0' });
      return;
    }

    if (/^\/claude$/i.test(text)) {
      window.electronAPI?.claude.launch();
      return;
    }

    if (/^\/stop$/i.test(text)) {
      window.electronAPI?.pty.write('\x03');
      return;
    }

    if (/^\/new$/i.test(text)) {
      newSession();
      return;
    }

    saveMessage({ model: 'user', content: text });
    window.electronAPI?.pty.write(`${text}\r`);
  }, [newSession, saveMessage]);

  const handleUndo = useCallback(async () => {
    window.electronAPI?.sync.undo();
    await undoLast(2);
  }, [undoLast]);

  const handleTaskSend = useCallback((prompt) => {
    saveMessage({ model: 'user', content: prompt });
    window.electronAPI?.pty.write(`${prompt}\r`);
  }, [saveMessage]);

  return (
    <div className="app-root">
      <AppHeader
        stats={sysStats}
        sessions={sessions}
        sessionId={sessionId}
        onSwitchSession={switchSession}
        onNewSession={newSession}
        onDeleteSession={deleteSession}
        sopPhase={sopPhase}
      />

      <main className="workspace">
        <ClaudeTerminal
          onStateChange={setClaudeState}
          onMessage={(content) => saveMessage({ model: 'claude', content })}
          cpuExpression={sysStats.expression}
        />
        <div className="workspace-divider" />
        <SopTaskPanel
          ref={sopRef}
          phase={sopPhase}
          onPhaseChange={setSopPhase}
          onTaskSend={handleTaskSend}
        />
      </main>

      <SyncToolbar
        onSend={handleSend}
        onUndo={handleUndo}
        claudeState={claudeState}
        sopPhase={sopPhase}
        messageCount={messages.length}
      />
    </div>
  );
}
