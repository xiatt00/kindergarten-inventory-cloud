# 外網版使用方式

## 方案 A：臨時公開連結
1. 啟動本機整套系統：
   - `00_使用入口/正式啟動_直接用.command`
2. 再執行：
   - `06_雲端版骨架/backend/start_public_tunnel.command`
3. 取得 `localhost.run` 提供的公開網址
4. 這個網址可直接打開首頁，因為後端已內建前端頁面

## 方案 B：Render 固定正式網址

這一版已整理成可直接部署到 Render 的單一服務架構：
- 前端靜態頁面由 FastAPI 一起提供
- API、Google 試算表同步、比價 API 都在同一個服務
- Render 使用 Postgres 保存正式資料
- 第一次啟動時，如果資料庫為空，會自動從 Google 試算表初始化資料

### 建議做法
1. 將這個 `backend` 資料夾獨立放到 GitHub 儲存庫根目錄
2. 在 Render 使用 Blueprint 或 New + Blueprint 匯入 `render.yaml`
3. Render 會自動建立：
   - `kindergarten-inventory-cloud` Web Service
   - `kindergarten-inventory-db` Postgres
4. 等待部署完成
5. 用 Render 提供的固定網址開啟系統

### 關鍵環境變數
- `GOOGLE_SHEET_ID`
- `DATABASE_URL` 由 Render Postgres 自動注入

### 上線後驗證
- `/health`
- `/api/google-sheet/status`
- `/api/dashboard`

## 目前結構
- 後端 API
- Google 試算表同步
- 比價 API
- 前端靜態頁面
- Render Blueprint
- Render Postgres

都已整合在同一個正式部署路徑裡。
