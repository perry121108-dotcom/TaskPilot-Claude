# ✦ Ensemble AI — Q版多模聯動工作站

> 動態擴充容器架構 · Claude Code CLI + Gemini WebView · 本地運行 · 訂閱完整支援

---

## 🚀 快速開始

```bash
npm install
npm run rebuild   # 編譯原生模組（node-pty + better-sqlite3，必要）
npm run dev
```

---

## 🏗️ 系統架構

```
┌──────────────────────────────────────────────────────┐
│              Electron 主程序 (main.js)                │
│                                                        │
│  ┌────────────────┐   IPC    ┌──────────────────────┐ │
│  │   node-pty     │◄────────►│   React 渲染程序      │ │
│  │  (Claude CLI)  │          │   (動態面板容器)      │ │
│  └────────────────┘          └──────────┬───────────┘ │
│                                         │              │
│  ┌────────────────┐          ┌──────────▼───────────┐ │
│  │  better-sqlite3│◄────────►│  MODELS_CONFIG 驅動  │ │
│  │  (對話記錄)    │          │  ClaudeTerminal       │ │
│  └────────────────┘          │  GeminiPanel (webview)│ │
│                               └──────────────────────┘ │
│  ┌────────────────┐                                     │
│  │  os 模組       │──── CPU/RAM 監控 → 頭像表情        │
│  └────────────────┘                                     │
└──────────────────────────────────────────────────────┘
```

### 為何用 Electron `<webview>` 而非 `<iframe>`？

| 方案 | 可用 | 說明 |
|------|------|------|
| `<iframe>` | ❌ | `X-Frame-Options: DENY`，瀏覽器封鎖 |
| Puppeteer 爬蟲 | ⚠️ | 違反 ToS，不穩定 |
| Gemini API | ✅ | 合規但無 Advanced 訂閱功能 |
| **Electron webview** | ✅ | 獨立渲染程序，支援完整訂閱、登入持久化 |

---

## ★ 新增 AI 模型（核心功能）

**只需修改 `App.jsx` 中的 `MODELS_CONFIG`，其餘邏輯自動適配。**

```js
// src/App.jsx
const MODELS_CONFIG = [
  { id: 'claude', name: 'Claude', component: 'terminal' },
  { id: 'gemini', name: 'Gemini', component: 'webview'  },

  // ✅ 加入新 AI：只需新增一行
  { id: 'gpt4o',  name: 'GPT-4o', component: 'webview'  },
];
```

**自動適配的功能：**
- Pipeline 管線節點（標題列）
- 面板動態渲染（`COMPONENT_MAP` 對應組件）
- `handleSend` 派發邏輯（`/c`、`/g` 等指令自動對應模型 ID）
- `handleUndo` 遍歷所有面板觸發撤回
- 模型狀態管理（`modelStates` 物件動態初始化）

**`component` 類型說明：**

| 值 | 對應組件 | 發送方式 |
|----|----------|----------|
| `terminal` | `ClaudeTerminal` | `electronAPI.pty.write()` |
| `webview` | `GeminiPanel` | `panelRef.inject()` |

---

## ⌨️ 指令清單

在底部統一輸入框輸入以下指令：

| 指令 | 模式 | 說明 |
|------|------|------|
| `[直接輸入]` | **廣播** | 同時發送給所有模型 |
| `/c [內容]` 或 `/claude [內容]` | **定向** | 只發給 Claude |
| `/g [內容]` 或 `/gemini [內容]` | **定向** | 只發給 Gemini |
| `/flow [內容]` | **接力** | 先發給 Claude，Claude 完成後自動轉 Gemini |
| `/sync [內容]` | **廣播** | 等同於無前綴（廣播別名） |
| `/undo` | **撤回** | 同步撤回所有模型 + 刪除 DB 最後兩筆 |

### `/flow` 接力流程

```
用戶輸入 /flow [任務]
     │
     ├─ Claude CLI 執行任務
     │   (isHandoverPending = true)
     │
     ▼  claudeState: thinking → idle
     │
     └─ 自動抓取最後一筆 Claude 回覆
         ↓
        注入 Gemini（含固定前綴）+ autoSend
```

---

## 📁 專案結構

```
ensemble-ai/
├── main.js              # Electron 主程序（node-pty、SQLite、IPC、CPU/RAM 監控）
├── preload.js           # 安全橋接（contextBridge 暴露 electronAPI）
├── index.html           # HTML 入口
├── vite.config.js       # Vite 設定
├── package.json         # 含 better-sqlite3 + node-pty
└── src/
    ├── main.jsx         # React 入口
    ├── App.jsx          # ★ 動態擴充容器（v4）— MODELS_CONFIG 在此
    ├── components/
    │   ├── ClaudeTerminal.jsx   # xterm.js + node-pty 終端
    │   ├── GeminiPanel.jsx      # Electron webview + DOM 注入 + Session 持久化
    │   └── SyncToolbar.jsx      # 統一輸入列 + /指令選單
    ├── hooks/
    │   ├── useSession.js        # SQLite Session + 訊息管理 + undo
    │   └── useSystemStats.js    # CPU/RAM 監控 → 頭像表情對照
    └── styles/
        ├── global.css           # Q版主題、色彩變數、動畫
        └── app.css              # 版面佈局（Flex 動態等分）
```

### 版本狀態

| 檔案 | 版本 | 說明 |
|------|------|------|
| `App.jsx` | v4 | 動態擴充容器、三模式指令派發、Flow 接力 |
| `app.css` | v4 | Flex 動態等分、min-width 防擠壓 |
| `main.js` | v2 | SQLite + CPU/RAM 監控 + Session 管理 |
| `preload.js` | v2 | 暴露 db / system / pty API |
| `GeminiPanel.jsx` | v2 | partition 持久化 + 自動發送 + 選擇器容錯 |
| `useSession.js` | v2 | SQLite CRUD + undoLast |
| `useSystemStats.js` | v2 | CPU 差值法 + 表情對照 |
| 其他 6 個檔案 | v1 | 核心模組，無需更動 |

---

## ⚙️ DOM 注入原理

```js
// GeminiPanel 向 Gemini 輸入框注入文字的核心邏輯
const input = document.querySelector('rich-textarea .ql-editor');
input.focus();
document.execCommand('insertText', false, text);
input.dispatchEvent(new InputEvent('input', { bubbles: true }));
// autoSend: 點擊發送按鈕或模擬 Enter
submitBtn.click();
```

> ⚠️ Gemini 選擇器可能隨 Google UI 更新失效，可開啟 DevTools 重新定位。

---

## ⚠️ 注意事項

1. **node-pty + better-sqlite3** 需要原生編譯，跨平台需重新執行 `npm run rebuild`。
2. **Google 帳號**：首次開啟 webview 需手動登入，之後 `partition="persist:gemini"` 會保留 Cookie。
3. **Flow 接力**：依賴 `claudeState` 偵測，啟發式判斷 CLI 輸出中的 `$` 符號，複雜任務可能需要手動確認。
