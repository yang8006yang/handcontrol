# Chrome 擴充功能安裝說明

## 已完成的功能

✅ **manifest.json** - 擴充功能設定檔
✅ **background.ts** - 背景服務腳本（處理分頁通訊）
✅ **content.ts** - 內容腳本（注入到網頁執行操作）
✅ **popup.html / popup.ts** - 彈出視窗（手勢偵測介面）
✅ **MediaPipe 手勢辨識** - 完整的手勢識別系統

## 安裝步驟

### 1. 載入擴充功能到 Chrome

1. 打開 Chrome 瀏覽器
2. 在網址列輸入：`chrome://extensions/`
3. 開啟右上角的「開發人員模式」
4. 點擊「載入未封裝項目」
5. 選擇專案的 **`dist`** 資料夾
6. 擴充功能圖示會出現在工具列

### 2. 使用擴充功能

1. 點擊工具列的擴充功能圖示（綠色手掌）
2. 允許攝影機權限
3. 點擊「啟動手勢控制」按鈕
4. 攝影機會開始偵測你的手勢
5. 在任何分頁都可以使用手勢控制！

## 支援的手勢

| 手勢 | 功能 |
|------|------|
| 👌 **Pinch（捏合）** | 點擊當前位置 |
| 👈 **Swipe Left** | 向左移動游標 |
| 👉 **Swipe Right** | 向右移動游標 |
| 👆 **Swipe Up** | 向上滾動頁面 |
| 👇 **Swipe Down** | 向下滾動頁面 |
| ✋ **Open Palm** | 停止/重置 |
| ✊ **Fist** | 切換模式 |
| ☝️ **Point** | 精確控制模式 |

## 工作原理

```
┌──────────────┐
│ Popup 視窗   │
│ (偵測手勢)   │
└──────┬───────┘
       │
       │ 手勢訊息
       ↓
┌──────────────┐
│ Background   │ ←→ Chrome Tabs API
│ Service      │
└──────┬───────┘
       │
       │ 轉發手勢
       ↓
┌──────────────┐
│ Content      │
│ Script       │ → 執行頁面操作
│ (各分頁)     │   (點擊/滾動/移動)
└──────────────┘
```

## 檔案結構

```
dist/
├── manifest.json           # 擴充功能設定
├── popup.html             # 彈出視窗 UI
├── icons/                 # 擴充功能圖示
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── src/
    ├── background.js      # 背景服務（已編譯）
    ├── content.js         # 內容腳本（已編譯）
    └── popup.js           # 彈出視窗邏輯（已編譯）
```

## 開發指令

```bash
# 建置擴充功能
npm run build:extension

# 監看模式（自動重建）
npm run watch:extension

# 建置網頁版本
npm run build:web
```

## 疑難排解

### 問題：攝影機無法啟動
- 確認瀏覽器有攝影機權限
- 檢查是否有其他程式佔用攝影機

### 問題：手勢無法控制其他分頁
- 確認已啟動手勢控制
- 重新載入目標分頁
- 檢查 content script 是否正常注入

### 問題：擴充功能無法載入
- 確認載入的是 `dist` 資料夾
- 檢查 manifest.json 是否正確
- 查看 Chrome 擴充功能頁面的錯誤訊息

## 權限說明

- **activeTab** - 存取當前分頁
- **tabs** - 管理瀏覽器分頁
- **storage** - 儲存設定
- **scripting** - 注入腳本到網頁
- **<all_urls>** - 在所有網頁運行

## 技術架構

- **TypeScript** - 程式語言
- **MediaPipe Hands** - 手勢偵測
- **Chrome Extension Manifest V3** - 擴充功能規格
- **Parcel** - 打包工具
