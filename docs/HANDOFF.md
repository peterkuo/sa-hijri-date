# sa-hijri-date 接手紀錄

## 施工前查核與適用條件

- **查核日期**：2026-12-28（第三期國家特化 App 全自動產線首建 `v001 · Beta`）
- **地區分類**：**(A) 類硬法規／硬格式地區限定** · 地區代碼（ISO 3166-1 alpha-2）：`SA`（Saudi Arabia）· 公開清單 `webApps` 標記 `data-region="SA"`。
- **適用範圍與豁免**：依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，Beta 期內文 UI 採阿拉伯文（`ar`，完整 `dir="rtl"`）＋英文（`en`），其餘語系自動回退 `en`（`ar-*` 回退 `ar`）；`tools/directory-names.json` 已完整填齊全部 18 語系公開名稱。
- **法規常數與免責**：`calc.js` 導出標準 `LAW_META`（`region: 'SA'`, `taxYear: '2025-2026'`, `effectiveFrom: '2025-01-01'`, `reviewDue: '2027-01-01'`, `authority: 'KACST (Umm al-Qura Calendar) & Saudi MHRSD (Labor Law Royal Decree M/51)'`），過 `reviewDue` 自動顯示低調黃色警示條 `#lawReviewBanner` 且保持開放試算；結果區與「？」均附免責三要素。
- **R053 分享歸類**：屬個人薪資與契約試算工具，將 `#shareBtn`（`data-role="share"`）收折於「？」頂端且不帶個人資料，主頁聚焦換算、試算與 A4 列印。

## 預覽與版本

- 目前版號：`v001`（畫面顯示 `v001 · Beta by TaiOne`，`version.js` 為 `const RELEASE = 'v001';`）。
- 歷史版本：首發 `v001 · Beta`，`history/index.json` 為 `[]`，`tools/blocked-versions.json` 為 `[]`。

## 獨立唯讀評審團 2.1 結果

- **最終分數**：**`95 / 100`**（Round 1: `93 / 100` → 修繕 3 項 P2 後 Round 2: **`95 / 100`**，**零 P0 / P1 / P2**）。
- **底線燈號**：R105 / R110 / R099 / R053 / R127 / R130 / R132 / R203 全數 **Pass**。

## 實測項目與結果

- `node tools/prepare-preview.mjs`：`Preview v001`（`offline.html` 與來源同步）。
- `node --test tools/verify.mjs`：**20 / 20 PASS**（含 `ar`/`en` 回退、單檔離線與精確白名單、`sw.js` 預快取、GoatCounter、18 語 `directory-names.json`、`LAW_META` 與 `reviewDue` 黃條門檻、烏姆庫拉 1318–1500 AH 往返、Art. 85 斷崖與整數 Halalas 運算）。
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs sa-hijri-date --strict`：**PASS（0 error, 0 warn）**。
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs sa-hijri-date`：**PASS（8 / 8 gates）**。
- 無頭 Edge CDP 實機量測（隔離 Context、`Browser.setDownloadBehavior: deny`）：
  - 桌機 `1280×800`（EN）：`headerH: 44px`、`shRatio: 1.18`、`overflowX: 0`
  - 手機 `390×844`（EN 3 分頁）：`headerH: 44px`、`shRatio: 1.00 / 1.00 / 1.49`、`overflowX: 0`
  - 手機 `390×844`（AR RTL）：`headerH: 44px`、`dir="rtl"`、`shRatio: 1.00 / 1.37`、`overflowX: 0`

## 發布狀態（GH 單線解耦）

- **目前狀態**：已完成乾淨本機 `git commit`（`main`）與 Local `catalog.mjs` 登記，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**（本開發對話依規範不執行 `gh repo create` 或 `git push`）。

## 18 語系一句話自然簡介草稿（`R040`）

| 語系 | 公開名稱 | 一句話自然簡介 |
| --- | --- | --- |
| `en` | Saudi Hijri & Gregorian | Convert Saudi Umm al-Qura Hijri and Gregorian dates and compare 354.37-day vs. 365.25-day contracts, salaries, and EOSB offline. |
| `zh-TW` | 沙烏地伊斯蘭曆與西曆換算 | 離線雙向換算沙烏地官方烏姆庫拉伊斯蘭曆與西曆，並對比 354.37 日與 365.25 日之合約、薪資與離職金日數差異。 |
| `zh-CN` | 沙特伊斯兰历与公历换算 | 离线双向换算沙特官方乌姆库拉伊斯兰历与公历，并对比 354.37 天与 365.25 天的合同、薪资及离职补偿差异。 |
| `ja` | サウジ・ヒジュラ暦＆西暦換算 | サウジ公式ウム・アルクラ暦と西暦をオフラインで相互変換し、354.37日と365.25日の契約・給与・退職金日数を比較。 |
| `ko` | 사우디 이슬람력·양력 변환기 | 사우디 공식 움 알쿠라 이슬람력과 양력을 오프라인으로 상호 변환하고 354.37일 대 365.25일 계약·급여·퇴직금 일수를 비교합니다. |
| `es` | Calendario Hijri y Gregoriano (Arabia Saudita) | Convierte fechas Umm al-Qura y gregorianas de Arabia Saudita y compara contratos, salarios y finiquito (354.37 vs 365.25 días) sin conexión. |
| `pt` | Calendário Hijri e Gregoriano (Arábia Saudita) | Converta datas Umm al-Qura e gregorianas da Arábia Saudita e compare contratos, salários e indenização (354,37 vs 365,25 dias) offline. |
| `fr` | Calendrier Hijri et Grégorien (Arabie saoudite) | Convertissez les dates Umm al-Qura et grégoriennes d'Arabie saoudite et comparez contrats, salaires et indemnités (354,37 vs 365,25 j) hors ligne. |
| `de` | Saudi-Arabien Hijri & Gregorian | Rechnet saudische Umm-al-Qura- und gregorianische Daten um und vergleicht 354,37- vs. 365,25-Tage-Verträge, Gehälter und Abfindung offline. |
| `it` | Calendario Hijri e Gregoriano (Arabia Saudita) | Converti date Umm al-Qura e gregoriane saudite e confronta contratti, stipendi e liquidazione (354,37 vs 365,25 giorni) offline. |
| `ru` | Саудовский календарь Хиджра и григорианский | Офлайн-конвертер саудовского календаря Умм аль-Кура и григорианских дат с расчётом разницы контрактов, зарплаты и выплат (354,37 и 365,25 дн.). |
| `tr` | Suudi Arabistan Hicri ve Miladi Takvim | Suudi Ümmü'l-Kura Hicri ve Miladi tarihlerini çevrimdışı dönüştürün; 354,37 ve 365,25 günlük sözleşme, maaş ve kıdem farklarını karşılaştırın. |
| `ar` | التقويم الهجري والميلادي السعودي | حوّل بين تقويم أم القرى والميلادي دون إنترنت وقارن عقود العمل والرواتب ومكافأة نهاية الخدمة (354.37 مقابل 365.25 يومًا). |
| `hi` | सऊदी हिजरी और ग्रेगोरियन कैलेंडर | सऊदी उम्म अल-क़ुरा हिजरी और ग्रेगोरियन तिथियां ऑफ़लाइन बदलें तथा 354.37 बनाम 365.25 दिन के अनुबंध, वेतन व ईओएसबी अंतर की तुलना करें। |
| `bn` | সৌদি হিজরি ও গ্রেগরিয়ান ক্যালেন্ডার | অফলাইনে সৌদি উম্মুল কুরা হিজরি ও গ্রেগরিয়ান তারিখ রূপান্তর করুন এবং ৩৫৪.৩৭ বনাম ৩৬৫.২৫ দিনের চুক্তি, বেতন ও গ্র্যাচুইটির পার্থক্য তুলনা করুন। |
| `id` | Kalender Hijriah & Masehi Saudi | Konversi tanggal Umm al-Qura dan Masehi Arab Saudi secara luring serta bandingkan kontrak, gaji, dan pesangon 354,37 vs 365,25 hari. |
| `vi` | Lịch Hijri & Dương lịch Ả Rập Xê Út | Quy đổi ngoại tuyến lịch Umm al-Qura và Dương lịch Ả Rập Xê Út, so sánh ngày công hợp đồng, lương và trợ cấp thôi việc (354,37 vs 365,25 ngày). |
| `th` | ปฏิทินฮิจเราะห์และสากล (ซาอุดีอาระเบีย) | แปลงวันที่ฮิจเราะห์อุมมุลกุรอและสากลของซาอุดีอาระเบียแบบออฟไลน์ พร้อมเทียบวันทำงาน ค่าจ้าง และค่าชดเชยเลิกจ้าง (354.37 กับ 365.25 วัน) |

## 下一步

- 由「GH 發布員」排隊建立 `peterkuo/sa-hijri-date` 倉、推送 `main`、啟用 Pages 與投遞 `directory-queue`。
- 未來摘除 `Beta` 轉正式版前：依 `PERSONA-QA.md` 執行 5 角色黑盒驗貨並補齊全 18 語系 UI。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-28T02:58:13.970Z
- **GitHub 儲存庫**：https://github.com/peterkuo/sa-hijri-date（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/sa-hijri-date/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs sa-hijri-date --sync --queue` 投遞至 `webApps` 待合批收錄。
