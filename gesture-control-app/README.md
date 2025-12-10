# 手勢控制 Chrome 擴充功能

使用攝影機手勢控制瀏覽器操作的 Chrome 擴充功能。

## 功能特色

- 🤚 使用攝影機即時偵測手部動作
- 🎯 基於 MediaPipe Hands 的精確手部骨架追蹤
- 🔄 支援多種手勢操作
- 🖱️ 虛擬滑鼠游標控制
- 📱 跨分頁手勢控制

## 支援的手勢

| 手勢 | 說明 | 功能 |
|------|------|------|
| 👌 **Pinch** | 拇指和食指靠近（捏合） | 模擬點擊 |
| ✊ **Fist** | 握拳（所有手指彎曲） | 切換模式 |
| ✋ **Open Palm** | 張開手掌（所有手指伸直） | 停止動作 |
| 👈 **Swipe Left** | 手快速向左移動 | 向左移動游標 / 上一頁 |
| 👉 **Swipe Right** | 手快速向右移動 | 向右移動游標 / 下一頁 |
| 👆 **Swipe Up** | 手快速向上移動 | 向上滾動 |
| 👇 **Swipe Down** | 手快速向下移動 | 向下滾動 |

## 安裝方式

### 開發模式安裝

1. **Clone 專案**
   ```bash
   git clone <repository-url>
   cd gesture-control-app
   ```

2. **安裝依賴**
   ```bash
   npm install
   ```

3. **建置擴充功能**
   ```bash
   npm run build:extension
   ```

4. **載入到 Chrome**
   - 開啟 Chrome 瀏覽器
   - 前往 `chrome://extensions/`
   - 開啟右上角的「開發人員模式」
   - 點擊「載入未封裝項目」
   - 選擇專案中的 `dist` 資料夾

## 使用方法

### ✅ 現在支援背景運行

使用 Offscreen Document API，**現在可以關閉 popup 視窗**，手勢偵測會在背景持續運行！

1. **啟動手勢控制**
   - 點擊瀏覽器工具列上的擴充功能圖示
   - 點擊「啟動手勢控制」按鈕
   - 允許攝影機權限（首次使用）
   - **可以關閉 popup 視窗** - 偵測會繼續運行

2. **查看攝影機預覽**
   - 彈出視窗會顯示攝影機畫面
   - 綠色骨架表示手部已被偵測到
   - 不同顏色的節點代表不同手指：
     - 🔴 紅色：手腕
     - 💜 紫色：拇指
     - 💙 青色：食指
     - 💛 黃色：中指
     - 🧡 橙色：無名指
     - 💗 粉色：小指

3. **執行手勢**
   - 將手放在攝影機前
   - 確保光線充足
   - 做出手勢動作
   - 手勢會在任何開啟的分頁中生效

4. **停止手勢控制**
   - 點擊擴充功能圖示
   - 點擊「停止手勢控制」按鈕

## 技術架構

### 核心技術

- **TypeScript** - 類型安全的程式語言
- **MediaPipe Hands** - Google 的手部追蹤 ML 模型
- **Chrome Extension Manifest V3** - 最新版擴充功能架構
- **Parcel** - 零配置打包工具

### 專案結構

```
gesture-control-app/
├── src/
│   ├── popup.ts           # 彈出視窗邏輯
│   ├── background.ts      # 背景服務
│   ├── content.ts         # 注入網頁的腳本
│   ├── camera/
│   │   └── camera.ts      # 攝影機控制
│   ├── models/
│   │   └── handpose.ts    # MediaPipe Hands 整合
│   ├── recognizer/
│   │   └── gestureRecognizer.ts  # 手勢識別邏輯
│   ├── controller/
│   │   └── mouseController.ts    # 滑鼠控制
│   ├── ui/
│   │   └── overlay.ts     # 虛擬游標 UI
│   └── types/
│       └── index.ts       # TypeScript 類型定義
├── popup.html             # 彈出視窗 HTML
├── manifest.json          # 擴充功能配置
├── icons/                 # 圖示資源
├── dist/                  # 建置輸出目錄
└── package.json           # 專案配置
```

## 開發指令

```bash
# 安裝依賴
npm install

# 建置擴充功能
npm run build:extension

# 清理建置檔案（如需要）
rm -rf dist/ .parcel-cache/
```

## 手勢識別原理

### 1. 手部偵測
- 使用 MediaPipe Hands 偵測 21 個手部關鍵點
- 關鍵點包含：手腕、每根手指的 4 個關節

### 2. 手勢分類

#### 靜態手勢
- **Pinch**: 計算拇指尖和食指尖的距離 < 0.05
- **Fist**: 至少 3 根手指彎曲（指尖 Y > 指節 Y）且拇指彎曲
- **Open Palm**: 所有手指伸直（指尖 Y < 指節 Y）

#### 動態手勢
- **Swipe**: 追蹤手掌中心位置，檢測移動速度 > 1.5
- 根據 X/Y 方向判斷 Left/Right/Up/Down

### 3. 防抖動機制
- 相同手勢 300ms 內只觸發一次
- 避免誤觸和重複執行

## 瀏覽器相容性

- ✅ Google Chrome 88+
- ✅ Microsoft Edge 88+
- ⚠️ 需要攝影機權限
- ⚠️ 無法在特殊頁面使用（chrome://、about: 等）

## 隱私說明

- ✅ 所有影像處理在本地進行
- ✅ 不會上傳任何攝影機畫面
- ✅ 不會儲存任何影像資料
- ✅ 僅使用 MediaPipe 進行即時手部追蹤

## 效能優化

- 使用 MediaPipe Lite 模型（modelComplexity: 0）
- 50ms 幀處理間隔（20 FPS）
- Canvas 大小優化（避免過度計算）
- 動態注入 Content Script（減少記憶體使用）

## 已知限制

1. **Chrome 版本要求**: 需要 Chrome 109 或更新版本（支援 Offscreen Document API）
2. **光線條件**: 需要充足的光線才能準確偵測手部
3. **背景環境**: 複雜背景可能影響偵測準確度
4. **手的位置**: 手需要在攝影機視野範圍內
5. **特殊頁面**: 無法在 chrome:// 等系統頁面使用
6. **效能影響**: 持續使用攝影機會增加 CPU/電池消耗

## 故障排除

### 攝影機無法啟動
- 檢查瀏覽器是否有攝影機權限
- 確認沒有其他應用程式佔用攝影機
- 重新載入擴充功能

### 手部無法偵測
- 確保光線充足
- 將手移到攝影機中央
- 調整手的角度和距離
- 檢查攝影機畫面是否清晰

### 手勢無法執行
- 確認已啟動手勢控制
- 檢查目標網頁是否為特殊頁面
- 重新整理網頁後再試

### 效能問題
- 關閉不需要的分頁
- 降低瀏覽器縮放比例
- 確保電腦資源充足

## 授權條款

MIT License

## 更新日誌

### v1.0.0 (2025-12-10)
- ✨ 初始版本發布
- 🎯 整合 MediaPipe Hands 模型
- 🤚 支援 7 種基礎手勢
- 🖱️ 虛擬游標控制
- 📱 跨分頁手勢操作
- 🎨 即時手部骨架顯示
