// src/hooks/useSystemStats.js
// CPU / RAM 監控 Hook
// 回傳 stats 數值 + 對應的「頭像表情狀態」

import { useState, useEffect } from 'react';

/**
 * CPU / RAM 百分比 → 頭像表情對照表
 *
 * idle      : cpu < 30%  — 正常待命
 * working   : cpu 30-60% — 微微努力
 * stressed  : cpu 60-80% — 滿頭大汗
 * overloaded: cpu > 80%  — 冒煙爆頭
 */
function cpuToAvatarExpression(cpuPercent) {
  if (cpuPercent >= 80) return 'overloaded';
  if (cpuPercent >= 60) return 'stressed';
  if (cpuPercent >= 30) return 'working';
  return 'idle';
}

export function useSystemStats() {
  const [stats, setStats] = useState({
    cpuPercent: 0,
    memPercent: 0,
    totalMemGB: 0,
    freeMemGB:  0,
    expression: 'idle',  // 頭像表情
  });

  useEffect(() => {
    const api = window.electronAPI?.system;
    if (!api) return;

    const remove = api.onStats((s) => {
      setStats({
        ...s,
        expression: cpuToAvatarExpression(s.cpuPercent),
      });
    });

    return remove;
  }, []);

  return stats;
}
