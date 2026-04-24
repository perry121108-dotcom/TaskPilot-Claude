// src/hooks/useSession.js
// SQLite Session + 訊息管理 Hook

import { useState, useEffect, useCallback, useRef } from 'react';

// 產生簡單的 session ID
const genId = () => `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export function useSession() {
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages]   = useState([]);
  const [sessions, setSessions]   = useState([]);
  const [isReady, setIsReady]     = useState(false);
  const sessionIdRef = useRef(null);

  // 同步 ref（避免閉包捕捉舊值）
  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);

  // ── 初始化：建立或恢復最近的 Session ──────────
  useEffect(() => {
    const init = async () => {
      const db = window.electronAPI?.db;
      if (!db) {
        // 非 Electron 環境：記憶體模式
        const id = genId();
        setSessionId(id);
        setIsReady(true);
        return;
      }

      // 取最近的 Session 列表
      const list = await db.sessionsList();
      setSessions(list);

      // 恢復最近的 Session，或建立新的
      let id;
      if (list.length > 0) {
        id = list[0].id;
      } else {
        id = genId();
        await db.sessionEnsure({ sessionId: id, title: '新對話' });
      }

      setSessionId(id);

      // 載入歷史訊息
      const history = await db.messagesGet({ sessionId: id });
      setMessages(history);
      setIsReady(true);
    };

    init();
  }, []);

  // ── 儲存訊息 ──────────────────────────────────
  const saveMessage = useCallback(async ({ model, content, contentType = 'text' }) => {
    const sid = sessionIdRef.current;
    if (!sid) return null;

    // 立即更新 UI
    const tempMsg = {
      id: `temp_${Date.now()}`,
      session_id: sid,
      model,
      content,
      content_type: contentType,
      created_at: Math.floor(Date.now() / 1000),
    };
    setMessages(prev => [...prev, tempMsg]);

    // 持久化到 SQLite
    const db = window.electronAPI?.db;
    if (!db) return tempMsg;

    const result = await db.messageSave({ sessionId: sid, model, content, contentType });
    if (result?.id) {
      // 用真實 ID 替換暫時 ID
      setMessages(prev => prev.map(m =>
        m.id === tempMsg.id ? { ...m, id: result.id } : m
      ));
    }
    return result;
  }, []);

  // ── Undo：移除 UI 最後幾筆 + 刪除 DB 記錄 ────
  const undoLast = useCallback(async (count = 2) => {
    const sid = sessionIdRef.current;
    if (!sid) return;

    // 先從 UI 移除
    setMessages(prev => prev.slice(0, Math.max(0, prev.length - count)));

    // 再從 DB 刪除
    const db = window.electronAPI?.db;
    if (db) {
      const result = await db.undo({ sessionId: sid, count });
      return result;
    }
  }, []);

  // ── 建立新 Session ────────────────────────────
  const newSession = useCallback(async (title) => {
    const id = genId();
    const db = window.electronAPI?.db;
    if (db) {
      await db.sessionEnsure({ sessionId: id, title: title || '新對話' });
      const list = await db.sessionsList();
      setSessions(list);
    }
    setSessionId(id);
    setMessages([]);
    return id;
  }, []);

  // ── 切換 Session ──────────────────────────────
  const switchSession = useCallback(async (id) => {
    const db = window.electronAPI?.db;
    if (db) {
      const history = await db.messagesGet({ sessionId: id });
      setMessages(history);
    } else {
      setMessages([]);
    }
    setSessionId(id);
  }, []);

  // ── 刪除 Session ──────────────────────────────
  const deleteSession = useCallback(async (id) => {
    const db = window.electronAPI?.db;
    if (db) {
      await db.sessionDelete({ sessionId: id });
      const list = await db.sessionsList();
      setSessions(list);

      // 如果刪的是當前 Session，切換到第一個
      if (id === sessionIdRef.current) {
        if (list.length > 0) {
          await switchSession(list[0].id);
        } else {
          await newSession();
        }
      }
    }
  }, [switchSession, newSession]);

  return {
    sessionId,
    messages,
    sessions,
    isReady,
    saveMessage,
    undoLast,
    newSession,
    switchSession,
    deleteSession,
  };
}
