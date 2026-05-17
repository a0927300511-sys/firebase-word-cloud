# Firebase 即時文字雲

這是一個 Firebase Hosting + Cloud Firestore 的即時文字雲網頁。

## 功能

- 使用者輸入關鍵字後寫入 `wordcloud_words` collection。
- Firestore `onSnapshot` 即時更新所有開啟中的頁面。
- 依提交次數調整文字大小。
- Firestore rules 僅開放 `wordcloud_words` collection，其餘路徑全部拒絕。

## Firebase 專案

- Project ID: `my-teaching-tools-d8cda`
- Web App: `word-cloud`
- Firestore database: `(default)`

## 本機啟動

```powershell
npx.cmd -y firebase-tools@latest serve --only hosting
```

## 部署

```powershell
npx.cmd -y firebase-tools@latest deploy --only firestore:rules,hosting
```

## 安全注意

此範例為教學互動工具，允許任何人讀取與提交 `wordcloud_words`。正式活動若需防濫用，建議加入匿名登入、活動代碼、App Check 或伺服器端驗證。
