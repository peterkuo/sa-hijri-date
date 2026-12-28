# sa-hijri-date 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。
- App 交付內容修改後先核對 origin/main，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs sa-hijri-date --strict` 與 `node ../webapp-kit/tools/stability-smoke.mjs sa-hijri-date`，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。

## 本專案特有規格與核准例外

- **(A) 類硬法規／硬格式地區限定（`SA`）**：
  - 地區代碼（ISO 3166-1 alpha-2）：`SA`（公開清單 `webApps` 須標記 `data-region="SA"` 與地區徽章）。
  - 依據沙烏地阿拉伯 KACST 官方烏姆庫拉曆（Umm al-Qura，1318–1500 AH）及沙烏地勞動部（MHRSD）《勞動法》皇家法令 M/51 第 84、85 條與 1438-01-01 AH 公務薪資改制打造；介面與結果區均附免責三要素與 `LAW_META.reviewDue` 跨年度警示機制。
- **介面語系豁免（Beta／(A) 類地區限定）**：
  - 依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品內文 UI 僅提供阿拉伯文（`ar`，支援完整 RTL 排版）與英文（`en`），其餘語系自動回退至 `en`（`ar-*` 回退至 `ar`）。
  - `tools/directory-names.json` 完整維護全部 18 語系簡短名稱並附註沙烏地阿拉伯／Hijri & Gregorian，供 `webApps` 公開清單批次收錄。
- **Beta 發表標記**：目前為 `v001 · Beta`（`version.js` 維持嚴格三位數 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。轉正前須通過 5 角色黑盒假人驗貨（Persona QA）並評估補齊全 18 語系 UI。
