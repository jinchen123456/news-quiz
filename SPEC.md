# 時事解毒室 — 專案規格文件

## 專案概覽

**名稱**：時事解毒室（News Quiz）  
**定位**：天下雜誌每週時事測驗遊戲，每週五題單選題，測試讀者對當週重要新聞的掌握程度  
**網址**：https://jinchen123456.github.io/news-quiz/  
**Repository**：https://github.com/jinchen123456/news-quiz  
**部署方式**：GitHub Pages（push to `main` 後自動部署，約 1 分鐘生效）

---

## 技術架構

| 層級 | 技術 |
|------|------|
| 前端 | 純 HTML + CSS + Vanilla JS（無框架） |
| 資料儲存 | 靜態 JSON 檔（題目）＋ localStorage（個人紀錄） |
| 後端 | 無（100% 靜態網站） |
| 部署 | GitHub Pages |

---

## 檔案結構

```
news-quiz/
├── index.html              # 主 HTML，定義四個畫面結構
├── quiz.js                 # 所有互動邏輯
├── style.css               # 所有樣式（CSS 變數統一管理色系）
└── data/
    ├── index.json          # 週次清單（新增一週只需在此加一筆）
    ├── weekly_quiz_2026-W24.json  # W24 題目
    └── weekly_quiz_2026-W25.json  # W25 題目（最新）
```

---

## 畫面流程

```
screen-home（首頁）
  └─ 點選週次 → screen-quiz（作答）
       └─ 完成所有題目 → screen-result（結果）
            └─ 點「查看紀錄」→ screen-history（歷史）
                 └─ 點「返回」→ screen-home
```

---

## 資料格式

### `data/index.json`
控制哪些週次出現在首頁列表，**陣列第一筆會被標示為「本週最新」**。

```json
{
  "weeks": [
    {
      "week": "2026-W25",
      "label": "2026 年 6 月第 4 週",
      "date": "2026-06-15",
      "file": "weekly_quiz_2026-W25.json"
    }
  ]
}
```

### `data/weekly_quiz_YYYY-WXX.json`
每週題目檔，`answer` 為正確選項的字母（A/B/C/D）。

```json
{
  "week": "2026-W25",
  "generated_at": "2026-06-15T00:00:00",
  "questions": [
    {
      "id": 1,
      "type": "multiple_choice",
      "category": "財經",
      "question": "題目文字",
      "options": ["選項A", "選項B", "選項C", "選項D"],
      "answer": "C",
      "explanation": "解析文字"
    }
  ]
}
```

### localStorage（個人紀錄）
key：`news-quiz-history`，值為陣列，每筆為一次完成紀錄。

```json
[
  {
    "week": "2026-W25",
    "label": "2026 年 6 月第 4 週",
    "score": 80,
    "total": 100,
    "correct": 4,
    "date": "2026-06-22T08:00:00.000Z",
    "results": [
      { "question": "題目文字", "category": "財經", "correct": true }
    ]
  }
]
```

---

## 每週更新流程（人工）

1. 收集 6～8 篇本週重要文章
2. 用 AI 生成題目（見下方 Prompt 範本）
3. 建立 `data/weekly_quiz_YYYY-WXX.json`（複製既有格式填入）
4. 在 `data/index.json` 陣列**最前面**新增該週資訊
5. Push 到 GitHub，約 1 分鐘後自動上線

### 出題 AI Prompt 範本

```
以下是本週 7 篇新聞文章全文，請從中挑選 5 篇出題。
輸出格式為 JSON，符合以下結構：
- id（1-5）
- category（分類：財經／國際／產業／科技／政治）
- question（題目）
- options（四個選項，陣列，A 在前）
- answer（正確答案字母 A/B/C/D）
- explanation（解析：說明正確答案，並點出每個錯誤選項的常見誤解）

要求：
1. 分類盡量多元（至少涵蓋 3 個不同分類）
2. 錯誤選項需混入文章真實細節，不能一眼看出
3. 解析需點出「容易混淆的地方」，而非只重述正確答案

=== 文章 1：標題 ===
（全文）

=== 文章 2：標題 ===
（全文）
```

---

## 遊戲規則

| 項目 | 規格 |
|------|------|
| 每週題數 | 5 題 |
| 每題分數 | 20 分（滿分 100） |
| 每題時限 | 20 秒 |
| 計時器 | SVG 圓環倒數，10 秒變黃、5 秒變紅 |
| 超時處理 | 自動判錯，顯示正確答案與解析 |
| 重複作答 | 允許，以最新一次成績覆蓋紀錄 |

### 評分等級

| 分數 | 等級 |
|------|------|
| 100 | 🏆 完全解毒！資訊免疫力滿點 |
| 80+ | 🌟 優秀！假訊息在你面前無所遁形 |
| 60+ | 📚 不錯！繼續保持閱讀好習慣 |
| 40+ | 📰 加油！假訊息正在趁隙而入 |
| 0+  | 💡 需要補強！本週解毒不完全 |

---

## 色彩系統（CSS 變數）

```css
--red:        #C8161D   /* 主色，天下雜誌紅 */
--red-light:  rgba(200, 22, 29, 0.07)
--red-border: rgba(200, 22, 29, 0.3)
--bg:         #F4F4F4   /* 頁面背景 */
--card:       #FFFFFF   /* 卡片背景 */
--border:     #E0E0E0
--text:       #1A1A1A
--muted:      #767676   /* 次要文字 */
--correct:    #2E7D32   /* 答對綠 */
--radius:     6px
```

---

## 待優化項目（建議清單）

### 高優先
- [ ] **跨用戶分數分佈**：目前個人紀錄僅存本機，無法與他人比較。建議串接 Firebase Firestore（免費）或 Supabase，在結果頁顯示「你贏過了 X% 的玩家」
- [ ] **W25 題目上線**：`weekly_quiz_2026-W25.json` 目前為草稿，需確認題目後推上 GitHub
- [ ] **後台出題介面**：目前需手動編輯 JSON，可建立簡單網頁表單自動產生正確格式

### 中優先
- [ ] **分享圖卡**：結果頁目前只有文字分享，加入 Canvas 生成圖卡（含分數、等級、週次）效果更好
- [ ] **連續挑戰提示**：若使用者連續幾週完成，顯示「連續 N 週解毒中」的 streak 標示
- [ ] **題目預覽**：歷史紀錄頁點進去可展開看各題答對/答錯詳情

### 低優先
- [ ] **動畫優化**：答對/答錯時加入更明顯的視覺回饋（confetti、震動）
- [ ] **離線支援**：加入 Service Worker，讓已載入的題目可離線作答
- [ ] **多語系**：目前全繁中，未來可考慮加入英文版入口

---

## 已知限制

1. **跨裝置無法同步**：localStorage 只存在單一瀏覽器，換裝置或清除快取會失去紀錄
2. **題目無法即時更新**：每次更新需手動 push，GitHub Pages 有約 1 分鐘延遲
3. **無防作弊機制**：答案存在前端 JSON，有心人可查看原始碼得知正確答案

---

## 聯絡 / 維護

- Repository：https://github.com/jinchen123456/news-quiz
- 每週更新負責人：jinchen@cw.com.tw
