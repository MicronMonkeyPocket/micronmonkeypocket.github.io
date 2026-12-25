# MONEY光光

給美光員工的個人理財工具（個人製作，和美光公司無關）。純靜態網頁，資料存在 Supabase。

- `index.html`、`app.css`：畫面
- `app.js`：分頁、表單、動畫
- `model.js`：所有計算（淨資產、貸款、ESPP、RSU、所得稅、試算、健檢）
- `charts.js`：圖表
- `demo.js`：預覽模式的虛構資料，不連資料庫
- `setup.js`：新手引導的 6 題 AI 指示，以及讀取、核對 AI 產生的 JSON
- `db.js`、`config.js`：連線。`config.js` 裡的金鑰是公開金鑰，資料由資料庫的 RLS 規則保護
- `lock.js`：開啟時上鎖（密碼、Face ID），設定只存在裝置上
- `banks.js`：發卡機構名單
- `sw.js`：離線快取和通知
- `media/tree-*.mp4`：年度回顧四種結局，用 Blender 算圖

每日報價、歷史股價、股利、機構目標價、通知和每月備份由 Supabase 的排程處理。

不要把任何人的帳務資料放進這個資料夾。

## 發布新版

三個地方的版本號要一起加 1：`config.js` 的 `VER`、`sw.js` 的 `ledger-N`、`v.json` 的 `v`。`v.json` 的 `note` 是使用者看到的更新說明（40 字內）。開著舊版的人會看到「有新版本」的提示。
