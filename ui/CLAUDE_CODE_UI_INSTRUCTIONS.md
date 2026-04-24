# 🎨 Ensemble AI — UI 改版指令（給 Claude Code 執行）

## 任務概述
將現有的深色賽博龐克 UI 改成「亞麻白底 × 和菓子 Q 版可愛風」。
吉祥物組件已準備好，放在 `src/components/Mascots.jsx`，直接使用。

---

## Step 1：替換 global.css 色彩變數

將 `src/styles/global.css` 的 `:root` 色彩系統完全替換為以下內容：

```css
:root {
  /* ── 底色系統（亞麻白 × 和紙質感） */
  --bg-deep:      #FAF6F0;   /* 主背景：亞麻白 */
  --bg-surface:   #F5EFE6;   /* 面板底：奶油白 */
  --bg-card:      #FFFFFF;   /* 卡片白 */
  --bg-hover:     #FFF0E9;   /* 懸停：桃花粉 */

  /* ── Claude 色系（玫瑰粉） */
  --claude-primary: #E89CA1;
  --claude-glow:    #E89CA144;
  --claude-dim:     #D4777D;
  --claude-bg:      #FFF5F3;

  /* ── Gemini 色系（薄荷綠） */
  --gemini-a:    #8FC3A4;
  --gemini-b:    #6EA986;
  --gemini-c:    #E8C878;
  --gemini-glow: #8FC3A433;

  /* ── 文字 */
  --text-primary: #3D2B1F;
  --text-muted:   #9A7B65;
  --text-dim:     #C4A88A;
  --border:       #E8D8CC;
  --border-bright:#D4B89A;

  /* ── Q版配色 */
  --mochi-pink:   #FFF0EE;
  --mochi-mint:   #EDFAF3;
  --mochi-cream:  #FFFBEE;
  --mochi-lilac:  #F3EEFF;
  --paper:        #FFFDF9;
  --ink:          #3D2B1F;
  --ink-soft:     #7A5C4A;
  --ink-mute:     #B8A090;
  --ink-faint:    #EDE0D4;

  /* ── 字體 */
  --font-mono: 'JetBrains Mono', 'Cascadia Code', monospace;

  /* ── 緩動 */
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-smooth: cubic-bezier(0.4, 0, 0.2, 1);
}

/* 全域底色 */
html, body, #root {
  background: var(--bg-deep);
  color: var(--text-primary);
}
```

同時在 `global.css` 加入以下動畫（Q版吉祥物需要）：

```css
/* 吉祥物動畫 */
@keyframes bob {
  0%, 100% { transform: translateY(0); }
  50%       { transform: translateY(-5px); }
}
@keyframes breathe {
  0%, 100% { transform: scale(1); }
  50%       { transform: scale(1.04); }
}
@keyframes sway {
  0%, 100% { transform: rotate(0deg); }
  25%  { transform: rotate(-6deg); }
  75%  { transform: rotate(6deg); }
}
@keyframes blink {
  0%, 90%, 100% { transform: scaleY(1); }
  95% { transform: scaleY(0.1); }
}
@keyframes sparkle {
  0%, 100% { opacity: 1; transform: scale(1) rotate(0deg); }
  50%       { opacity: 0.6; transform: scale(1.3) rotate(20deg); }
}
.bob       { animation: bob 2.4s ease-in-out infinite; }
.breathe   { animation: breathe 3s ease-in-out infinite; }
.sway      { animation: sway 1.2s ease-in-out infinite; }
.blink-eye { animation: blink 4s ease-in-out infinite; }
.sparkle   { animation: sparkle 1.5s ease-in-out infinite; }
```

---

## Step 2：修改 ClaudeTerminal.jsx

**① 在檔案頂部加入 import：**
```js
import { MochiBun } from './Mascots';
```

**② 找到 `ClaudeAvatar` 函式，整個替換成：**
```jsx
function ClaudeAvatar({ state }) {
  // state 對照：idle | typing | thinking
  const mascotState = state === 'thinking' ? 'thinking'
                    : state === 'typing'   ? 'typing'
                    : 'idle';
  return (
    <div className="claude-avatar-wrap">
      <div className={state === 'thinking' ? 'sway' : 'breathe'}>
        <MochiBun size={48} state={mascotState} />
      </div>
      <div className="avatar-status-label">
        {state === 'thinking' && <span style={{color:'#E89CA1',fontSize:10,fontWeight:700}}>思考中…</span>}
        {state === 'typing'   && <span style={{color:'#D4777D',fontSize:10}}>輸入中</span>}
        {!state || state === 'idle' && <span style={{color:'#9A7B65',fontSize:10}}>Claude</span>}
      </div>
    </div>
  );
}
```

**③ 修改 `.claude-panel` 的背景色（在 JSX 的 className 或 inline style）：**
- 把 `background: var(--claude-bg)` 改成 `background: var(--mochi-cream)`
- Terminal 容器加上 `borderRadius: 16px` 和 `border: 1.5px solid var(--border)`

**④ 修改 xterm 主題色彩（在 `new Terminal({theme:...})` 裡）：**
```js
theme: {
  background:  '#FFFBEE',   // 奶油底
  foreground:  '#3D2B1F',   // 深棕文字
  cursor:      '#E89CA1',   // 玫瑰粉游標
  cursorAccent:'#FFFBEE',
  black:       '#EDE0D4',
  red:         '#D4777D',
  green:       '#6EA986',
  yellow:      '#C8963A',
  blue:        '#7A9EC0',
  magenta:     '#B07AAF',
  cyan:        '#5A9E9A',
  white:       '#3D2B1F',
  brightBlack: '#9A7B65',
  selectionBackground: '#E89CA133',
}
```

---

## Step 3：修改 GeminiPanel.jsx

**① 在頂部加入 import：**
```js
import { FutagoKuma } from './Mascots';
```

**② 找到 `GeminiSprite` 函式，整個替換成：**
```jsx
function GeminiSprite({ state }) {
  const mascotState = state === 'generating' ? 'thinking'
                    : state === 'injecting'  ? 'typing'
                    : 'idle';
  return (
    <div className="gemini-avatar-wrap">
      <div className={state === 'generating' ? 'sway' : 'bob'}>
        <FutagoKuma size={48} state={mascotState} />
      </div>
      <div className="avatar-status-label">
        {state === 'generating' && <span style={{color:'#6EA986',fontSize:10,fontWeight:700}}>生成中…</span>}
        {state === 'injecting'  && <span style={{color:'#8FC3A4',fontSize:10}}>注入中</span>}
        {state === 'idle'       && <span style={{color:'#9A7B65',fontSize:10}}>Gemini</span>}
      </div>
    </div>
  );
}
```

**③ Gemini webview 外層加上 Q版邊框：**

在 `<div className="webview-container">` 外面包一層：
```jsx
<div style={{
  position: 'relative',
  flex: 1,
  borderRadius: 20,
  overflow: 'hidden',
  border: `2px solid ${state === 'generating' ? '#8FC3A4' : 'var(--border)'}`,
  transition: 'border-color 0.4s',
  boxShadow: state === 'generating'
    ? '0 0 20px rgba(143,195,164,0.3), inset 0 0 20px rgba(143,195,164,0.05)'
    : '0 2px 12px rgba(150,110,85,0.08)'
}}>
  {/* 原本的 webview-container 放這裡 */}
</div>
```

**④ 面板底色：**
- `gemini-panel` 背景改成 `var(--mochi-mint)`

---

## Step 4：修改 app.css 通用樣式

**替換 `.panel-header` 和 `.app-header` 的背景：**
```css
.app-header {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  backdrop-filter: blur(8px);
}
.claude-header {
  background: var(--mochi-cream);
  border-bottom: 1px solid #F1D8CC;
}
.gemini-header {
  background: var(--mochi-mint);
  border-bottom: 1px solid #C8E6D4;
}
```

**替換 `.action-btn`：**
```css
.action-btn {
  padding: 5px 12px;
  border-radius: 20px;
  border: 1.5px solid var(--border);
  background: var(--bg-card);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 700;
  font-family: 'Nunito', sans-serif;
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
  box-shadow: 0 2px 0 var(--ink-faint);
}
.action-btn:hover {
  background: var(--mochi-pink);
  border-color: var(--claude-primary);
  color: var(--claude-dim);
  transform: translateY(-2px);
  box-shadow: 0 4px 0 var(--ink-faint);
}
```

**替換 `.unified-input`：**
```css
.unified-input {
  flex: 1;
  background: var(--bg-card);
  border: 1.5px solid var(--border);
  border-radius: 20px;
  padding: 10px 16px;
  color: var(--text-primary);
  font-family: 'Nunito', sans-serif;
  font-size: 14px;
  font-weight: 600;
  resize: none;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
  box-shadow: inset 0 2px 4px rgba(150,110,85,0.06);
}
.unified-input:focus {
  border-color: var(--claude-primary);
  box-shadow: 0 0 0 3px rgba(232,156,161,0.2), inset 0 2px 4px rgba(150,110,85,0.06);
}
```

**替換 `.send-btn`：**
```css
.send-btn {
  padding: 10px 20px;
  border-radius: 20px;
  border: 1.5px solid #9CBF9A;
  background: var(--mochi-mint);
  color: #3E6A4E;
  font-size: 13px;
  font-weight: 800;
  font-family: 'Nunito', sans-serif;
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
  box-shadow: 0 3px 0 #9CBF9A;
}
.send-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 5px 0 #9CBF9A;
}
.send-btn:active {
  transform: translateY(1px);
  box-shadow: 0 1px 0 #9CBF9A;
}
```

**替換 `.sync-toolbar`：**
```css
.sync-toolbar {
  position: relative;
  background: var(--bg-surface);
  border-top: 1.5px solid var(--border);
  padding: 12px 18px 14px;
  flex-shrink: 0;
}
```

---

## Step 5：修改 App.jsx — AppHeader 管線樣式

找到 `.pipeline-indicator` 的 JSX，把節點樣式改為圓潤 pill 風格：

```jsx
// claude-node
<div className="pipe-node" style={{
  background: 'var(--mochi-pink)',
  border: '1.5px solid #F1C9C9',
  color: '#C4565C',
  padding: '4px 14px',
  borderRadius: 999,
  fontSize: 12,
  fontWeight: 700
}}>Claude</div>

// gemini-node  
<div className="pipe-node" style={{
  background: 'var(--mochi-mint)',
  border: '1.5px solid #C3DBBC',
  color: '#3E6A4E',
  padding: '4px 14px',
  borderRadius: 999,
  fontSize: 12,
  fontWeight: 700
}}>Gemini</div>
```

---

## Step 6：在 App.jsx 加入角落吉祥物裝飾（可選）

在 `return` 的最外層 `<div className="app-root">` 裡，`</main>` 之後加入：

```jsx
{/* 角落裝飾吉祥物（純視覺，不影響功能） */}
<div style={{
  position: 'fixed', left: 12, bottom: 72,
  zIndex: 0, pointerEvents: 'none', opacity: 0.7
}}>
  <div className="bob">
    <MochiBun size={38} state="idle" />
  </div>
</div>
```

記得在 `App.jsx` 頂部加：
```js
import { MochiBun, EnsembleLogo } from './components/Mascots';
```

並把 AppHeader 裡的 `<span className="app-logo">✦</span>` 替換成：
```jsx
<div className="bob"><EnsembleLogo size={36} /></div>
```

---

## 注意事項

1. `Mascots.jsx` 已放在 `src/components/Mascots.jsx`，直接 import 即可。
2. 不要刪除任何現有的功能邏輯，只改樣式和頭像組件。
3. xterm.js 的 CSS 檔案（`@xterm/xterm/css/xterm.css`）會有自己的樣式，
   Terminal 背景色需要同時改 `theme.background` 和 CSS 覆蓋：
   ```css
   .xterm-viewport { background: #FFFBEE !important; }
   ```
