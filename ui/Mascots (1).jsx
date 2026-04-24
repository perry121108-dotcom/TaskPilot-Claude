// src/components/Mascots.jsx
// 原創吉祥物：Claude = 麻糬雲朵兔 (MochiBun)；Gemini = 雙子星小熊 (FutagoKuma)
// 全部為 SVG，Q 版圓潤和菓子風

// ── 麻糬雲朵兔（Claude） ──────────────────────
export function MochiBun({ size = 56, state = 'idle', accent = '#E89CA1' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id="mb-body" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FFF0E9" />
        </radialGradient>
        <radialGradient id="mb-blush" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F9B7B7" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#F9B7B7" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 陰影 */}
      <ellipse cx="50" cy="92" rx="26" ry="3.5" fill="#D7AFA0" opacity="0.25" />

      {/* 耳朵 */}
      <g className={state === 'thinking' ? 'sway' : ''} style={{ transformOrigin: '50% 70%' }}>
        <path d="M32 28 Q28 10 38 8 Q46 8 44 26 Z" fill="url(#mb-body)" stroke="#E2BEA9" strokeWidth="1.5" />
        <path d="M36 22 Q34 14 40 13 Q44 14 42 22 Z" fill="#FBD5D8" />
        <path d="M68 28 Q72 10 62 8 Q54 8 56 26 Z" fill="url(#mb-body)" stroke="#E2BEA9" strokeWidth="1.5" />
        <path d="M64 22 Q66 14 60 13 Q56 14 58 22 Z" fill="#FBD5D8" />
      </g>

      {/* 身體 */}
      <ellipse cx="50" cy="58" rx="30" ry="28" fill="url(#mb-body)" stroke="#E2BEA9" strokeWidth="1.8" />

      {/* 腮紅 */}
      <ellipse cx="32" cy="62" rx="6" ry="3.5" fill="url(#mb-blush)" />
      <ellipse cx="68" cy="62" rx="6" ry="3.5" fill="url(#mb-blush)" />

      {/* 眼睛 */}
      {state !== 'thinking' ? (
        <g>
          <g className="blink-eye" style={{ transformOrigin: '40px 54px' }}>
            <ellipse cx="40" cy="54" rx="2.4" ry="3.2" fill="#5A3E2E" />
            <circle cx="40.8" cy="52.8" r="0.8" fill="#fff" />
          </g>
          <g className="blink-eye" style={{ transformOrigin: '60px 54px', animationDelay: '0.1s' }}>
            <ellipse cx="60" cy="54" rx="2.4" ry="3.2" fill="#5A3E2E" />
            <circle cx="60.8" cy="52.8" r="0.8" fill="#fff" />
          </g>
        </g>
      ) : (
        <g>
          <path d="M36 54 Q40 50 44 54" stroke="#5A3E2E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M56 54 Q60 50 64 54" stroke="#5A3E2E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* 嘴巴 */}
      {state === 'idle' && (
        <path d="M47 63 Q50 66 53 63" stroke="#5A3E2E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      )}
      {state === 'typing' && (
        <ellipse cx="50" cy="64" rx="2" ry="2.5" fill="#5A3E2E" />
      )}
      {state === 'thinking' && (
        <path d="M47 65 Q50 62 53 65" stroke="#5A3E2E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      )}

      {/* thinking 時頭上小星星 */}
      {state === 'thinking' && (
        <g className="sparkle" style={{ transformOrigin: '50px 12px' }}>
          <path d="M50 6 L51.2 10 L55 11 L51.2 12 L50 16 L48.8 12 L45 11 L48.8 10 Z" fill={accent} />
        </g>
      )}

      {/* 小項圈點綴 */}
      <circle cx="50" cy="82" r="2" fill={accent} />
    </svg>
  );
}

// ── 雙子星小熊（Gemini） ──────────────────────
export function FutagoKuma({ size = 56, state = 'idle', accent = '#8FC3A4' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id="fk-body" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#FFFDF4" />
          <stop offset="100%" stopColor="#F4EFE0" />
        </radialGradient>
        <radialGradient id="fk-blush" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5C4A8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#F5C4A8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 陰影 */}
      <ellipse cx="50" cy="92" rx="26" ry="3.5" fill="#B8B096" opacity="0.25" />

      {/* 熊耳 */}
      <circle cx="30" cy="28" r="8" fill="url(#fk-body)" stroke="#C9B99A" strokeWidth="1.5" />
      <circle cx="30" cy="28" r="4" fill="#F6E4CF" />
      <circle cx="70" cy="28" r="8" fill="url(#fk-body)" stroke="#C9B99A" strokeWidth="1.5" />
      <circle cx="70" cy="28" r="4" fill="#F6E4CF" />

      {/* 雙子星 */}
      <g className="bob" style={{ transformOrigin: '50px 14px' }}>
        <path d="M42 18 L43 14 L44 18 L48 19 L44 20 L43 24 L42 20 L38 19 Z" fill={accent} opacity="0.9" />
        <path d="M56 14 L57 11 L58 14 L61 15 L58 16 L57 19 L56 16 L53 15 Z" fill="#E8C878" opacity="0.9" />
      </g>

      {/* 身體 */}
      <ellipse cx="50" cy="58" rx="30" ry="28" fill="url(#fk-body)" stroke="#C9B99A" strokeWidth="1.8" />

      {/* 腮紅 */}
      <ellipse cx="32" cy="62" rx="6" ry="3.5" fill="url(#fk-blush)" />
      <ellipse cx="68" cy="62" rx="6" ry="3.5" fill="url(#fk-blush)" />

      {/* 眼睛 */}
      {state !== 'thinking' ? (
        <g>
          <g className="blink-eye" style={{ transformOrigin: '40px 54px', animationDelay: '0.3s' }}>
            <ellipse cx="40" cy="54" rx="2.4" ry="3.2" fill="#4A3A2A" />
            <circle cx="40.8" cy="52.8" r="0.8" fill="#fff" />
          </g>
          <g className="blink-eye" style={{ transformOrigin: '60px 54px', animationDelay: '0.45s' }}>
            <ellipse cx="60" cy="54" rx="2.4" ry="3.2" fill="#4A3A2A" />
            <circle cx="60.8" cy="52.8" r="0.8" fill="#fff" />
          </g>
        </g>
      ) : (
        <g>
          <path d="M36 54 Q40 50 44 54" stroke="#4A3A2A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M56 54 Q60 50 64 54" stroke="#4A3A2A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* 鼻子 */}
      <ellipse cx="50" cy="59" rx="1.6" ry="1.2" fill="#8A6A52" />

      {/* 嘴巴 */}
      {state === 'idle' && (
        <path d="M46 63 Q50 67 54 63" stroke="#4A3A2A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      )}
      {state === 'typing' && (
        <ellipse cx="50" cy="65" rx="2" ry="2.5" fill="#4A3A2A" />
      )}
      {state === 'thinking' && (
        <path d="M47 65 Q50 62 53 65" stroke="#4A3A2A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      )}

      {/* thinking 小雲朵 */}
      {state === 'thinking' && (
        <g className="sparkle" style={{ transformOrigin: '76px 30px' }}>
          <circle cx="76" cy="30" r="3" fill="#EDE4F5" stroke="#CFC0DD" strokeWidth="1" />
          <circle cx="80" cy="28" r="2" fill="#EDE4F5" stroke="#CFC0DD" strokeWidth="1" />
        </g>
      )}

      {/* 領結 */}
      <path d="M50 82 L45 79 L45 85 Z" fill={accent} />
      <path d="M50 82 L55 79 L55 85 Z" fill={accent} />
      <circle cx="50" cy="82" r="1.4" fill="#FFF" />
    </svg>
  );
}

// ── Ensemble AI Logo ──────────────────────────
export function EnsembleLogo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      <defs>
        <linearGradient id="el-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE1DB" />
          <stop offset="100%" stopColor="#F9D1C4" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" fill="url(#el-bg)" stroke="#E8BFA9" strokeWidth="1.5" />
      <circle cx="18" cy="22" r="7" fill="#FFFDF9" stroke="#C9B99A" strokeWidth="1.4" />
      <circle cx="30" cy="26" r="7" fill="#E4F3E0" stroke="#9CBF9A" strokeWidth="1.4" />
      <path d="M24 14 L25 17 L28 18 L25 19 L24 22 L23 19 L20 18 L23 17 Z" fill="#E89CA1" />
      <circle cx="36" cy="15" r="1.5" fill="#E8C878" />
      <circle cx="12" cy="34" r="1.5" fill="#8FC3A4" />
    </svg>
  );
}
