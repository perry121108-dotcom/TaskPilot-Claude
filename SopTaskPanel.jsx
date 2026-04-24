// SopTaskPanel.jsx — Claude SOP 任務追蹤面板
import { useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { MochiBun } from './Mascots';

export const SOP_PHASES = [
  { id: 'discovery',    label: '探索', en: 'Discovery',    icon: '🔍', color: '#6B9FD4' },
  { id: 'blueprinting', label: '規劃', en: 'Blueprinting', icon: '📐', color: '#9B7FD4' },
  { id: 'execution',    label: '執行', en: 'Execution',    icon: '⚡', color: '#6EA986' },
  { id: 'validation',   label: '驗證', en: 'Validation',   icon: '✅', color: '#C9A84C' },
];

const STATUS_CYCLE  = ['📋', '⏳', '🔄', '✅'];
const STATUS_LABELS = { '📋': '待辦', '⏳': '進行中', '🔄': '審查中', '✅': '完成' };

const SOP_HINTS = {
  discovery:    '提出 3-5 個釐清問題，確認業務邏輯與限制後再動工',
  blueprinting: '更新 TASK.md 與 PROJECT_RULES.md，反映和 Claude 達成的共識',
  execution:    '每次只執行一項任務，完成前不得跳過驗證步驟',
  validation:   '執行測試腳本或完成 3 步 QA 清單，確認後才能標記完成',
};

let _uid = 10;

function AddTaskRow({ priority, onAdd }) {
  const [active, setActive] = useState(false);
  const [text, setText] = useState('');

  const submit = () => {
    if (text.trim()) { onAdd(text.trim(), priority); setText(''); setActive(false); }
  };

  if (!active) {
    return (
      <button className="add-task-btn" onClick={() => setActive(true)}>
        ＋ 新增任務
      </button>
    );
  }

  return (
    <div className="add-task-row">
      <input
        autoFocus
        className="add-task-input"
        placeholder={`新增 ${priority} 任務…`}
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') submit();
          if (e.key === 'Escape') { setText(''); setActive(false); }
        }}
      />
      <button className="btn-ok" onClick={submit}>✓</button>
      <button className="btn-x"  onClick={() => { setText(''); setActive(false); }}>✕</button>
    </div>
  );
}

function TaskRow({ task, onCycle, onRemove, onSend }) {
  const done = task.status === '✅';
  return (
    <div className={`task-row${done ? ' task-done' : ''}`}>
      <button
        className="task-status-btn"
        title={STATUS_LABELS[task.status]}
        onClick={() => onCycle(task.id)}
      >
        {task.status}
      </button>
      <span className="task-text">{task.text}</span>
      <div className="task-row-btns">
        <button className="task-send-btn" title="傳給 Claude 執行" onClick={() => onSend(task)}>▶</button>
        <button className="task-del-btn"  title="刪除"              onClick={() => onRemove(task.id)}>✕</button>
      </div>
    </div>
  );
}

const SopTaskPanel = forwardRef(function SopTaskPanel({ phase, onPhaseChange, onTaskSend }, ref) {
  const [tasks, setTasks] = useState([
    { id: 1, text: '初始化專案結構與依賴安裝',   priority: 'P0', status: '📋' },
    { id: 2, text: '核心邏輯模組開發與單元測試', priority: 'P0', status: '📋' },
    { id: 3, text: '實作主要 UI 組件',           priority: 'P1', status: '📋' },
    { id: 4, text: '整合驗證機制',               priority: 'P1', status: '📋' },
  ]);

  const addTask = useCallback((text, priority = 'P1') => {
    setTasks(prev => [...prev, { id: _uid++, text, priority, status: '📋' }]);
  }, []);

  const cycleStatus = useCallback((id) => {
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t;
      const i = STATUS_CYCLE.indexOf(t.status);
      return { ...t, status: STATUS_CYCLE[(i + 1) % STATUS_CYCLE.length] };
    }));
  }, []);

  const removeTask = useCallback((id) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  const sendTask = useCallback((task) => {
    const cur = SOP_PHASES.find(p => p.id === phase);
    const prompt = `[${task.priority} · ${cur?.label ?? phase}階段] 請執行：${task.text}`;
    onTaskSend?.(prompt);
    cycleStatus(task.id);
  }, [phase, onTaskSend, cycleStatus]);

  useImperativeHandle(ref, () => ({
    inject: (text, opts = {}) => {
      addTask(text, opts.priority || 'P1');
      return { success: true };
    },
    triggerUndo: () => setTasks(prev => prev.length ? prev.slice(0, -1) : prev),
  }), [addTask]);

  const p0    = tasks.filter(t => t.priority === 'P0');
  const p1    = tasks.filter(t => t.priority === 'P1');
  const done  = tasks.filter(t => t.status === '✅').length;
  const total = tasks.length;
  const cur   = SOP_PHASES.find(p => p.id === phase) ?? SOP_PHASES[0];

  return (
    <div className="panel sop-panel">
      {/* Header */}
      <div className="panel-header sop-header">
        <div className="panel-title-row">
          <div className="gemini-avatar-wrap">
            <div className="bob"><MochiBun size={44} state="idle" /></div>
            <div className="avatar-status-label">
              <span style={{ color: 'var(--sop-gold)', fontSize: 10, fontWeight: 700 }}>SOP</span>
            </div>
          </div>
          <div className="panel-meta">
            <h2 className="panel-name">
              Claude <span className="version-tag sop-tag">工作台</span>
            </h2>
            <div className="panel-subtitle">SOP 任務追蹤 · 標準作業流程管理</div>
          </div>
        </div>

        <div className="panel-actions">
          <div className="sop-progress" title={`${done} / ${total} 完成`}>
            <div className="sop-progress-track">
              <div
                className="sop-progress-fill"
                style={{ width: total ? `${(done / total) * 100}%` : '0%' }}
              />
            </div>
            <span className="sop-progress-label">{done}/{total}</span>
          </div>
        </div>
      </div>

      {/* Phase tracker */}
      <div className="phase-track">
        {SOP_PHASES.map(p => (
          <button
            key={p.id}
            className={`phase-step${phase === p.id ? ' phase-active' : ''}`}
            style={phase === p.id
              ? { borderColor: p.color, color: p.color, background: p.color + '18' }
              : {}}
            onClick={() => onPhaseChange?.(p.id)}
            title={p.en}
          >
            <span className="phase-icon">{p.icon}</span>
            <span className="phase-label">{p.label}</span>
          </button>
        ))}
      </div>

      {/* Task board */}
      <div className="task-board">
        {/* P0 */}
        <div className="task-section">
          <div className="task-sec-hdr p0-hdr">
            <span className="pri-badge p0-badge">P0</span>
            <span>基礎 · 關鍵任務</span>
            <span className="sec-count">{p0.filter(t => t.status === '✅').length}/{p0.length}</span>
          </div>
          {p0.map(t => (
            <TaskRow key={t.id} task={t}
              onCycle={cycleStatus} onRemove={removeTask} onSend={sendTask} />
          ))}
          <AddTaskRow priority="P0" onAdd={addTask} />
        </div>

        {/* P1 */}
        <div className="task-section">
          <div className="task-sec-hdr p1-hdr">
            <span className="pri-badge p1-badge">P1</span>
            <span>業務 · 排程任務</span>
            <span className="sec-count">{p1.filter(t => t.status === '✅').length}/{p1.length}</span>
          </div>
          {p1.map(t => (
            <TaskRow key={t.id} task={t}
              onCycle={cycleStatus} onRemove={removeTask} onSend={sendTask} />
          ))}
          <AddTaskRow priority="P1" onAdd={addTask} />
        </div>
      </div>

      {/* SOP hint bar */}
      <div className="sop-hint">
        <span className="sop-hint-icon">{cur.icon}</span>
        <span className="sop-hint-text">{SOP_HINTS[phase]}</span>
      </div>
    </div>
  );
});

export default SopTaskPanel;
