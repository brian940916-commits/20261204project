# Aero 產品與詢價整合平台（SPA App Shell 版）

將 Jack（產品展示）與 Merry（客戶詢價 + 共用後台）重構為 **單一平台共用 App Shell + Hash SPA Router**。

## 重構與整理內容
- **共用 App Shell**：`frontend/index.html` 與 `frontend/css/style.css` 提供統一的 Header、導覽列、User Panel 與 Toast 通知。
- **SPA Router 與模組化視圖**：
  - `frontend/js/router.js`：Hash 路由（`#/products`、`#/inquiry`、`#/admin`）
  - `frontend/js/state.js`：共用登入狀態與 `localStorage` 持久化的「詢價暫存清單」
  - `frontend/js/views/products.js`：Module 01 產品展示、分類與關鍵字篩選、WebP 圖片、詢價暫存清單
  - `frontend/js/views/inquiry.js`：Module 02 客戶詢價單、含運數量試算、暫存清單快速帶入、詢價單狀態追蹤
  - `frontend/js/views/admin.js`：Module 03 共用後台管理（需 `admin` 權限），支援定價更新、商品上下架與詢價單回覆
- **已修正項目**：
  - 修正 `User Panel` 登入 API 欄位錯誤（`account` → `username`），解決 422 錯誤並補齊錯誤提示。
  - 修正採購數量試算與輸入驗證，避免非正整數造成金額異常。
  - 移除舊版 MPA 多餘頁面（`inquiry.html`、`admin.html`）與舊腳本，保留 `/inquiry.html`、`/admin.html` 後端重導至對應 SPA 路由。

## 技術架構
- **Frontend**: 原生 HTML / CSS / ES Modules（SPA，無 Build Step）
- **Backend**: Python / FastAPI（`Router -> Service -> Repository` 分層）
- **Database**: PostgreSQL（讀取 `.env` 中的 `DATABASE_URL`，未設定時自動使用記憶體暫存模式）

## 啟動方式
```powershell
cd Week13課堂範例2\backend
uvicorn app.main:app --reload --port 8000
```
啟動後開啟瀏覽器前往：`http://127.0.0.1:8000/`

預設共用帳號：
- `jack` / `aero123`（admin）
- `merry` / `aero123`（admin）
- `guest` / `guest123`（customer）
