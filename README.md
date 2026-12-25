# MONEY光光

給美光員工的個人理財工具（個人製作，和美光公司無關）。純靜態網頁，資料存在 Supabase。

- `index.html`、`app.css`：畫面
- `app.js`：分頁、表單、動畫
- `model.js`：所有計算（淨資產、貸款、ESPP、RSU、所得稅、試算、健檢）
- `charts.js`：圖表
- `db.js`、`config.js`：連線。`config.js` 裡的金鑰是公開金鑰，資料由資料庫的 RLS 規則保護
- `media/recap.mp4`：年度回顧背景，用 Blender 算圖

不要把任何人的帳務資料放進這個資料夾。
