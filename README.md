# TaskPilot Claude

TaskPilot Claude 是一個個人化 AI 工作檯，用來把 Claude CLI、任務 SOP、session 記錄與桌面操作流程整合到同一個 Electron App 裡。

這個專案的重點不是做另一個聊天介面，而是把「怎麼讓 AI 穩定接任務、執行、留下紀錄、交棒」變成可重複的工作環境。

## 專案定位

TaskPilot Claude 是作品集中的 AI Agent / AI Workspace 展示專案，核心價值是：

- 讓 Claude CLI 在桌面 App 內以 terminal panel 運作。
- 使用 SQLite 保存 session 與操作紀錄。
- 透過 SOP 任務面板追蹤需求、執行狀態與交棒內容。
- 以 Electron WebView / panel 架構保留未來整合多 AI 介面的空間。
- 將個人開發流程產品化，從一次性對話變成可追蹤的任務工作流。

## 核心功能

- Claude terminal workspace：透過 `node-pty` 在 App 內操作 Claude CLI。
- Session persistence：使用 SQLite 保存任務與對話紀錄。
- SOP task panel：把任務拆解、狀態、交棒與驗證流程固定下來。
- Multi-panel workspace：React panel 架構可擴充更多 AI 或工具視圖。
- Desktop packaging：以 Electron 打包成可安裝桌面應用。

## 技術架構

- Desktop: Electron
- UI: React + Vite
- Terminal bridge: node-pty
- Storage: better-sqlite3
- Automation surface: Electron WebView / IPC
- Packaging: electron-builder

## 快速開始

```bash
npm install
npm run rebuild
npm run dev
```

## CI 驗證

目前 GitHub Actions 先驗證 renderer build：

```bash
npx vite build
```

完整 Electron package build 仍建議在本機執行，因為 `node-pty` 與 `better-sqlite3` 需要依平台重建 native module。

## 作品集展示重點

這個專案在履歷與 GitHub 上應該強調：

1. 它是個人 AI 工作檯，不只是多模型聊天 UI。
2. 它把 Claude CLI、任務 SOP、session history 與桌面操作整合成一個可長期使用的工作環境。
3. 它展示了 Electron、React、SQLite、node-pty、IPC 與 AI workflow 設計能力。

## 下一步

- 補上產品截圖與操作流程圖。
- 補上 SOP task panel 的展示案例。
- 整理 release build 與安裝說明。
- 把舊 Ensemble AI 命名與敘事完全清理為 TaskPilot Claude。
