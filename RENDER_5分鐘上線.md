# Render 5 分鐘上線

這份資料夾已經是可直接上 GitHub 的 Render 正式部署包。

## 你要做的只有這些

1. 把這整個資料夾上傳成一個新的 GitHub repo 根目錄
2. 登入 Render
3. 點 `New +`
4. 選 `Blueprint`
5. 連接剛剛那個 GitHub repo
6. 匯入 `render.yaml`
7. 等待 Render 自動建立：
   - `kindergarten-inventory-cloud`
   - `kindergarten-inventory-db`
8. 部署完成後，打開 Render 給你的固定網址

## Render 會自動處理

- 建立 Web Service
- 建立 Postgres
- 將 `DATABASE_URL` 注入服務
- 啟動 FastAPI
- 第一次若資料庫為空，會自動從 Google 試算表初始化資料

## 上線後檢查

打開以下路徑確認：

1. `/health`
2. `/api/google-sheet/status`
3. `/api/dashboard`

如果這三個都正常，首頁就能正式使用。

## 目前綁定的 Google 試算表

- `https://docs.google.com/spreadsheets/d/17bM4E1clcJzy8550f2pzK5dyotMAONQlZwKw8kQIbJA/edit`

## 重要提醒

- 這份部署包已經不需要 `.venv`
- 也不需要本機 `kindergarten_inventory.db`
- 正式資料會存到 Render Postgres

