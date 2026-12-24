# BugTri v0.1.0 — Chrome Web Store Listing Kit & Build-in-Public Launch Drafts

> **Status:** launch draft, not yet submitted or published. Everything below describes the v0.1.0 MVP exactly as implemented in this repository. Replace any `[repository URL]` placeholder only when a public repository actually exists. Never add a store link or social handle that is not yours.
>
> Chrome Web Store limits referenced here: item name ≤ 75 characters, short description ≤ 132 characters, detailed description ≤ 16,384 characters. Character counts are listed for the short copy and X drafts so they can be pasted without trimming.

## 0. Listing facts (shared across languages)

| Field | Value |
| --- | --- |
| Package / manifest name | `BugTri — Trilingual QA Bug Report Card` |
| Short name | `BugTri` |
| Version | `0.1.0` (v0.1 MVP) |
| Category | Developer Tools |
| Secondary audience / use case | Productivity, QA & testing, technical support |
| Price | Free |
| Ads / in-app purchases | None |
| Languages | 简体中文, English, 日本語 |
| Minimum Chrome version | 114 |
| Permissions | `activeTab`, `storage`, `sidePanel` only |
| Host permissions / content scripts | None |
| Data collection | None |
| Remote code | None |
| Network requests at runtime | None |
| Single purpose | Create and export a local, trilingual (ZH/EN/JA) QA bug report with an annotated/redacted screenshot. |

---

## 1. 简体中文商店文案

### 名称

`BugTri — 三语 QA 缺陷报告卡`

### 简短说明（≤ 132 字符）

`100% 本地的中/英/日三语 QA 缺陷报告卡：截图标注、马赛克遮挡敏感信息，一键输出 Jira、Backlog、Redmine、Slack 格式。`

### 详细说明

```text
同一个 Bug，不用再写三遍。

BugTri 是给 QA 工程师、对日外包测试、双语技术支持与 SaaS 实施工程师的 Chrome 侧边栏工具。它把截图标注、敏感信息遮挡和三语缺陷报告放进一个 100% 本地运行的界面，按 Jira / Backlog / Redmine / Slack 的原生格式直接复制或导出。

■ 能做什么
• 截图与标注：一键截取当前标签页，或上传图片 / 载入内置示例截图；矩形、箭头、文字标签、马赛克遮挡敏感信息；支持选择、拖动、删除、撤销、重做、清空；复制或下载 PNG。
• 真实马赛克：导出的 PNG 对姓名、邮箱、电话、令牌等区域做真实像素化，而不是可移除的半透明遮罩。
• 自动环境 + 结构化表单：自动填入 URL、页面标题、操作系统、浏览器版本、语言、时区、视口和 ISO 时间戳，全部可编辑；标题、严重程度、复现概率、可增删排序的复现步骤、预期结果、实际结果、备注。
• 36 张三语 QA 短语卡：6 个类别，覆盖 UI 交互、表单与输入法/全半角、网络/API/性能、权限/会话/安全、状态/数据一致性、复现率与排查；每张卡附易错点提示，一键插入当前语言的字段。
• 三语原生输出：中文使用「缺陷标题 / 复现步骤 / 预期结果 / 实际结果 / 复现概率 / 环境 / 严重程度」，英文使用 Summary / Steps to Reproduce / Expected Result / Actual Result / Frequency / Environment / Severity，日语使用 不具合概要 / 再現手順 / 期待結果 / 実際結果 / 発生頻度 / 環境 / 重要度。三语预览都可直接编辑。
• 四种平台格式：Jira 使用 Markdown 分节与环境列表；Backlog 使用精简 Markdown 标题和单行环境信息；Redmine 使用 Textile 友好的 h2. 标题与 # 步骤；Slack 使用加粗标签与紧凑项目符号，并转义 & < >。
• 本地草稿：文本自动保存到 chrome.storage.local，显示保存状态；重置草稿一键清空；损坏的草稿数据会安全回退。

■ 权限与隐私
• 仅申请 3 个权限：activeTab（点击图标后读取当前标签页并截图）、storage（本地保存文本草稿）、sidePanel（在侧边栏显示界面）。
• 不申请 <all_urls> 或任何 host_permissions，没有内容脚本。
• 100% 本地运行：没有账号、没有后端、没有分析统计、没有广告、没有远程字体或远程代码，运行时不发任何网络请求。
• 截图只在本机内存中处理，不写入草稿，不上传。

■ v0.1.0 说明
• 不提供机器翻译：三种语言分别撰写，BugTri 通过短语卡、易错点和三语可编辑预览降低负担。
• 截图与标注不跨会话保存；需要重新截取或载入。
• 需要 Chrome 114 或更高版本。

适合：对日/出海软件测试、QA 缺陷单撰写、技术支持升级工单、SaaS 实施问题反馈。
```

### 权限用途说明（隐私表单用）

| 权限 | 用途说明 |
| --- | --- |
| `activeTab` | 用户点击工具栏图标打开侧边栏后，临时读取当前标签页的 URL、标题、页面尺寸，并调用 `chrome.tabs.captureVisibleTab` 截取可见区域用于缺陷报告；不持续访问浏览历史，不注入内容脚本。 |
| `storage` | 使用 `chrome.storage.local` 在本机保存用户输入的文本草稿（表单、环境字段、输出预设、预览编辑），键名为 `bugtri.draft.v1`。 |
| `sidePanel` | 在 Chrome 侧边栏中显示 BugTri 界面。 |

其他回答：不收集或出售用户数据；不收集身份、健康、财务、认证、个人通信、位置、网页历史、用户活动或网站内容；不使用远程代码；不使用分析或广告；不向第三方传输数据。

---

## 2. English store listing

### Name

`BugTri — Trilingual QA Bug Report Card`

### Short description (≤ 132 characters)

`100% local ZH/EN/JA QA bug report card: annotate screenshots, mosaic PII, export for Jira, Backlog, Redmine or Slack.`

### Detailed description

```text
Write the same bug once for Chinese, English and Japanese — without sending your data anywhere.

BugTri is a Chrome side-panel tool for QA engineers, JP-facing offshore testers, bilingual technical support and SaaS implementation engineers. It combines screenshot annotation, PII redaction and trilingual bug reports in one 100% local workspace, with copy/export formats tailored to Jira, Backlog, Redmine and Slack.

WHAT IT DOES
• Screenshot & annotation: capture the visible tab, upload a local image, or load a built-in sample screenshot. Draw rectangles, arrows and text labels; mosaic names, emails, phone numbers or tokens. Select, drag and delete shapes; undo, redo, clear; copy or download PNG.
• Real pixelation: the exported PNG applies genuine pixelation to redacted regions — not a removable translucent overlay.
• Auto environment + structured form: URL, page title, OS, browser version, language, time zone, viewport and ISO timestamp are captured automatically and stay editable. Title, severity, frequency, ordered steps (add, remove, move up/down), expected result, actual result and notes.
• 36 trilingual QA phrase cards: six categories covering UI/interaction, forms/IME & full/half-width input, network/API/performance, auth/session/security, state/data consistency, and reproduction/triage. Each card includes a pitfall note and inserts into the active language with one click.
• Native trilingual output: Chinese uses 缺陷标题 / 复现步骤 / 预期结果 / 实际结果 / 复现概率 / 环境 / 严重程度; English uses Summary / Steps to Reproduce / Expected Result / Actual Result / Frequency / Environment / Severity; Japanese uses 不具合概要 / 再現手順 / 期待結果 / 実際結果 / 発生頻度 / 環境 / 重要度. Every language preview is directly editable.
• Four real output formats: Jira gets Markdown sections and environment bullets; Backlog gets compact Markdown headings with hard-break environment rows; Redmine gets Textile-friendly h2. headings and # steps; Slack gets bold mrkdwn labels, numbered steps, compact environment bullets and & < > escaping.
• Local draft: text is auto-saved to chrome.storage.local with a visible save status; reset the draft in one click; corrupted saved data falls back safely.

PERMISSIONS & PRIVACY
• Only three permissions: activeTab (read the current tab and capture it after you click the toolbar icon), storage (save your text draft locally) and sidePanel (show the UI in Chrome's side panel).
• No <all_urls>, no host_permissions, no content scripts.
• 100% local: no account, no backend, no analytics, no ads, no remote fonts or remote code, and zero network requests at runtime.
• Screenshots are processed in memory on your machine. They are not written into the draft and never uploaded.

V0.1.0 NOTES
• No machine translation: author each language separately with the help of phrase cards, pitfalls and editable trilingual previews.
• Screenshots and annotation history do not persist across sessions; capture or load again next time.
• Requires Chrome 114 or later.

Useful for: JP-facing and global software testing, QA bug filing, technical support escalations and SaaS implementation issue reports.
```

### Permission justification (privacy form)

| Permission | Justification |
| --- | --- |
| `activeTab` | After the user clicks the toolbar icon to open the side panel, read the active tab's URL, title and dimensions and call `chrome.tabs.captureVisibleTab` to capture the visible area for the bug report. No persistent browsing-history access and no content scripts. |
| `storage` | Save the user's text draft locally in `chrome.storage.local` under `bugtri.draft.v1` (form content, environment fields, output preset, preview edits). |
| `sidePanel` | Display the BugTri UI in Chrome's side panel. |

Other answers: no data collected or sold; no personally identifiable information, health, financial, authentication, personal communications, location, web history, user activity or website content collected; no remote code; no analytics or ads; no transfer of data to third parties.

---

## 3. 日本語ストア掲載文

### 名前

`BugTri — 3言語 QA 不具合レポートカード`

### 短い説明（132 文字以内）

`100% ローカルの中・英・日 3言語 QA 不具合レポートカード。スクショ注釈、個人情報モザイク、Jira / Backlog / Redmine / Slack 向け出力に対応。`

### 詳細説明

```text
同じ不具合を、中国語・英語・日本語で書き直すのはもう終わりにしましょう。

BugTri は、QA エンジニア、対日オフショアのテスト担当者、バイリンガルのテクニカルサポート、SaaS 導入支援エンジニアのための Chrome サイドパネルツールです。スクリーンショットの注釈、個人情報の隠蔽、3言語の不具合レポートを 100% ローカルの画面にまとめ、Jira / Backlog / Redmine / Slack それぞれの書式でコピー・書き出しできます。

■ 主な機能
・スクリーンショットと注釈：現在のタブをワンクリックでキャプチャ、ローカル画像のアップロード、内蔵サンプル画像の読み込み。矩形・矢印・テキストラベル・モザイクに対応。図形の選択・ドラッグ移動・削除、元に戻す／やり直す／クリア、PNG のコピー／ダウンロード。
・本物のモザイク：書き出した PNG では、氏名・メール・電話番号・トークンなどの領域が実際にピクセル化されます。あとから外せる半透明のマスクではありません。
・環境情報の自動取得＋構造化フォーム：URL、ページタイトル、OS、ブラウザのバージョン、言語、タイムゾーン、ビューポート、ISO タイムスタンプを自動入力し、すべて編集可能。不具合概要、重要度、発生頻度、追加・削除・並べ替えができる再現手順、期待結果、実際結果、備考。
・3言語 QA フレーズカード 36 選：UI／インタラクション、フォーム／IME・全半角、ネットワーク／API／パフォーマンス、権限／セッション／セキュリティ、状態／データ整合性、再現率と切り分けの 6 カテゴリ。各カードに誤訳・文体の注意点を付け、現在の言語の欄へワンクリックで挿入できます。
・3言語ネイティブ出力：中文は「缺陷标题 / 复现步骤 / 预期结果 / 实际结果 / 复现概率 / 环境 / 严重程度」、English は Summary / Steps to Reproduce / Expected Result / Actual Result / Frequency / Environment / Severity、日本語は「不具合概要 / 再現手順 / 期待結果 / 実際結果 / 発生頻度 / 環境 / 重要度」。3言語ともプレビューを直接編集できます。
・4 種類の実用的な出力形式：Jira は Markdown の見出しと環境リスト、Backlog は簡潔な Markdown 見出しと強制改行の環境行、Redmine は Textile 向けの h2. 見出しと # 手順、Slack は太字ラベル・番号付き手順・コンパクトな環境箇条書き（& < > をエスケープ）。
・ローカル下書き：テキストは chrome.storage.local に自動保存され、保存状態を表示。下書きのリセットもワンクリック。壊れた保存データは安全にフォールバックします。

■ 権限とプライバシー
・権限は 3 つだけ：activeTab（ツールバーのアイコンをクリックした後に現在のタブを読み取り、キャプチャする）、storage（テキストの下書きをローカル保存する）、sidePanel（Chrome のサイドパネルに表示する）。
・<all_urls> や host_permissions は申請せず、コンテンツスクリプトもありません。
・100% ローカル動作：アカウント不要、バックエンドなし、アクセス解析なし、広告なし、リモートフォントやリモートコードなし。実行時のネットワークリクエストはゼロです。
・スクリーンショットは端末のメモリ内だけで処理され、下書きには保存されず、外部へ送信されません。

■ v0.1.0 について
・機械翻訳は行いません。3言語はそれぞれ入力し、フレーズカード、注意点、編集可能な3言語プレビューで負担を減らします。
・スクリーンショットと注釈履歴はセッションをまたいで保存されません。次回は再度キャプチャまたは読み込みをしてください。
・Chrome 114 以上が必要です。

こんな場面に：対日・グローバルのソフトウェアテスト、QA の不具合起票、テクニカルサポートのエスカレーション、SaaS 導入時の問題報告。
```

### 権限の利用目的（プライバシーフォーム用）

| 権限 | 利用目的 |
| --- | --- |
| `activeTab` | ユーザーがツールバーのアイコンをクリックしてサイドパネルを開いた後、現在のタブの URL・タイトル・サイズを読み取り、`chrome.tabs.captureVisibleTab` で表示領域をキャプチャするために使用します。閲覧履歴への常時アクセスやコンテンツスクリプトの注入は行いません。 |
| `storage` | ユーザーが入力したテキストの下書き（フォーム、環境情報、出力プリセット、プレビュー編集）を `chrome.storage.local` の `bugtri.draft.v1` にローカル保存するために使用します。 |
| `sidePanel` | BugTri の UI を Chrome のサイドパネルに表示するために使用します。 |

その他：ユーザーデータの収集・販売なし。個人情報、健康、金融、認証情報、個人的な通信、位置情報、閲覧履歴、ユーザーアクティビティ、ウェブサイトのコンテンツの収集なし。リモートコードなし。アクセス解析・広告なし。第三者へのデータ送信なし。

---

## 4. Chrome Web Store Privacy Practices (English dashboard copy)

| Dashboard question | Answer |
| --- | --- |
| Single purpose | Create a local, trilingual (Chinese / English / Japanese) QA bug report from an annotated and optionally mosaic-redacted screenshot. |
| `activeTab` justification | On action-icon click, read the active tab's URL, title and dimensions and capture its visible area with `chrome.tabs.captureVisibleTab` to populate and illustrate the report. |
| `storage` justification | Persist the user's text draft locally in `chrome.storage.local` under `bugtri.draft.v1`. |
| `sidePanel` justification | Show the BugTri report workspace in Chrome's side panel. |
| Host permissions | None requested. |
| Remote code | No, I am not using remote code. |
| Data collection | This item does not collect user data. |
| Data sale / transfer | No data is sold or transferred to third parties. |
| Data usage | No browsing history, website content, personally identifiable information, health, financial, authentication, personal communications, location or user activity data leaves the device. |
| Limited Use compliance | Data is processed and stored locally only for the item's single purpose; nothing is transmitted off-device. |
| Privacy policy URL | Only needed if a public policy page is actually published; a truthful short policy can mirror the table above. Do not provide a placeholder URL. |

---

## 5. Store creative checklist (assets are NOT generated by this repo)

Produce these manually from real running builds before submission; do not fabricate UI screenshots.

- [ ] **Screenshots (1280×800 recommended), 5 images, captions localized per language:**
  1. Annotator with sample screenshot, a rectangle + arrow + text label, and mosaic over the fake customer PII. Caption (EN): “Annotate screenshots and genuinely mosaic PII.” / ZH: “截图标注，并用真实马赛克遮挡敏感信息。” / JA: 「スクリーンショットに注釈を付け、個人情報を本物のモザイクで隠す。」
  2. Form + auto-captured, editable environment panel. EN: “Auto-captured environment, still fully editable.” / ZH: “自动采集环境信息，且全部可编辑。” / JA: 「環境情報は自動取得、すべて編集可能。」
  3. Trilingual preview tabs with Jira or Slack preset and language labels visible. EN: “Native QA headings in ZH, EN and JA.” / ZH: “中 / 英 / 日各自的 QA 原生字段与表达。” / JA: 「中・英・日それぞれの QA 向け見出しと表現。」
  4. Phrase cards filtered by category, with a pitfall badge visible. EN: “36 QA phrase cards, each with a translation pitfall.” / ZH: “36 张三语 QA 短语卡，每张附易错点。” / JA: 「3言語 QA フレーズカード36選、各カードに注意点付き。」
  5. Backlog / Redmine / Slack output comparison (optional composite of real previews). EN: “Real format differences for Jira, Backlog, Redmine and Slack.” / ZH: “针对 Jira / Backlog / Redmine / Slack 的真实格式差异。” / JA: 「Jira / Backlog / Redmine / Slack ごとの書式の違い。」
- [ ] Small promo tile 440×280 and optional marquee 1400×560 using the generated local icon mark; no third-party trademarks or fictional store badges.
- [ ] Confirm every screenshot uses fictional sample data or is fully mosaic-redacted; never show real customer PII, real tokens, emails or URLs.
- [ ] If a public repository exists, add its URL to the listing; otherwise omit links entirely.

---

## 6. Build-in-Public launch drafts

Tone: honest about v0.1 scope, specific about engineering decisions, no inflated claims. Add your repository URL only after it is actually public.

### 6.1 X — English post (≤ 280 characters)

```text
Shipped BugTri v0.1.0: a 100% local ZH/EN/JA QA bug report card for Chrome.
• Screenshot annotation + real PII mosaic
• 36 QA phrase cards with pitfalls
• Jira / Backlog / Redmine / Slack formats
3 permissions. No backend, no telemetry. #buildinpublic
```

### 6.2 X — 日本語ポスト（140 文字以内を目安）

```text
BugTri v0.1.0 公開。中・英・日で書き分ける100%ローカルのQA不具合レポートChrome拡張です。
・スクショ注釈＋個人情報モザイク
・QAフレーズ36選（誤訳の注意点付き）
・Jiraなど4形式に出力
権限3つ、通信なし。#buildinpublic
```

**Reply-thread add-ons (optional, post as replies after publishing):**

English reply:

```text
The hard part wasn't translating words — it was matching each tracker's real structure:
Jira → Markdown sections + env bullets
Backlog → compact headings + hard-break rows
Redmine → Textile h2. / # steps
Slack → bold labels + bullets + escaped & < >
3 locales × 4 presets are covered by unit tests.
```

Japanese reply:

```text
こだわったのは「翻訳」より「出力先ごとの書式差」でした。
Jira → Markdown見出し＋環境リスト
Backlog → 簡潔な見出し＋強制改行
Redmine → Textile の h2. / # 手順
Slack → 太字＋箇条書き＋ & < > エスケープ
3言語×4形式を単体テストで固定しています。
```

Posting note: attach one real screenshot of the annotator with mosaic applied to fictional data, or a short screen recording. Put the repository link in a reply only if it is public.

### 6.3 Zenn article draft (日本語)

```markdown
---
title: "通信ゼロ・権限3つの3言語 QA 不具合レポート拡張「BugTri」を作った"
emoji: "🐛"
type: "tech"
topics: ["chrome-extension", "qa", "typescript", "react", "vite"]
published: false
---

## はじめに

対日オフショアのテストや、国内外のチームをまたぐ QA では、同じ不具合を日本語・英語・中国語の3通りで書き直すことがあります。しかも貼り付け先は Jira、Backlog、Redmine、Slack とバラバラで、スクリーンショットには顧客の個人情報が写っている——そんな作業を少しでも軽くするために、Chrome のサイドパネル拡張 **BugTri v0.1.0** を作りました。

コンセプトはシンプルです。

- 100% ローカル（バックエンドなし、アカウントなし、テレメトリなし、実行時の通信ゼロ）
- Manifest V3 の権限は `activeTab`・`storage`・`sidePanel` の3つだけ
- 中国語・英語・日本語を「機械翻訳」ではなく、それぞれの QA 慣行に合わせて書き分ける
- Jira / Backlog / Redmine / Slack の実際の書式差を反映してコピー・書き出しする

この記事は投稿用ドラフトです。リポジトリを公開したら URL を追記します。

## 何ができるか

- **スクリーンショット注釈**：現在のタブをキャプチャ、ローカル画像のアップロード、内蔵サンプル画像の読み込み。矩形・矢印・テキスト・モザイク、選択・移動・削除、元に戻す／やり直す／クリア、PNG のコピー／ダウンロード。
- **本物のモザイク**：氏名・メール・電話番号・トークンなどを囲むと、書き出す PNG では実際にピクセル化されます。半透明のマスクを重ねるだけではありません。
- **環境情報の自動取得＋編集可能なフォーム**：URL、ページタイトル、OS、ブラウザ、言語、タイムゾーン、ビューポート、ISO タイムスタンプを自動入力。重要度、発生頻度、並べ替え可能な再現手順、期待結果、実際結果、備考を入力できます。
- **3言語 QA フレーズカード 36 選**：6 カテゴリ×6 枚。中国語・英語・日本語の文に加えて、直訳しがちな表現や文体の注意点を各カードに付けました。現在の言語の欄へワンクリックで挿入できます。
- **3言語のネイティブ出力**：見出しは 中文「缺陷标题／复现步骤／预期结果／实际结果／复现概率／环境／严重程度」、English「Summary／Steps to Reproduce／Expected Result／Actual Result／Frequency／Environment／Severity」、日本語「不具合概要／再現手順／期待結果／実際結果／発生頻度／環境／重要度」。3言語ともプレビューを直接編集できます。
- **4 種類の出力形式**：Jira、Backlog、Redmine、Slack。それぞれ見出し記法も環境情報の並べ方も変えています。
- **ローカル下書き**：テキストは自動保存され、保存時刻を表示。壊れた保存データは空の下書きへ安全にフォールバックします。

## 設計でこだわったポイント

### 1. 権限を増やさない

`manifest.json` の権限は次の3つだけです。

```json
{
  "permissions": ["activeTab", "storage", "sidePanel"],
  "background": { "service_worker": "background.js" },
  "side_panel": { "default_path": "index.html" }
}
```

`host_permissions` も `<all_urls>` もコンテンツスクリプトもありません。`background.js` はアイコンクリックでサイドパネルを開くために、次の1行を設定するだけです。

```js
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
```

現在のタブの URL・タイトル・サイズとキャプチャは、ユーザーがツールバーのアイコンを押した後の `activeTab` の範囲でだけ取得します。ページを常時監視する仕組みは持ちません。

### 2. 「翻訳」ではなく「書き分け」を支援する

v0.1 では翻訳 API を使いません。言語ごとに独立した入力欄を持ち、フレーズカードで書き分けを支援します。たとえば、英語で 500 エラーを「server down」と書くと原因を誤解させますし、日本語の不具合報告は「〜します／〜しません」の簡潔な丁寧体が基本です。カードの注意点には、そうした落とし穴を短くまとめました。

### 3. 出力先ごとに本当に書式を変える

「Markdown を少し変える」だけでは実務で使いにくいので、4 形式を明確に分けています。

| プリセット | 見出し | 手順 | 環境情報 |
| --- | --- | --- | --- |
| Jira | `## 不具合概要` | `1.` 番号付き、続き行は3スペース字下げ | `- **OS:** ...` の箇条書き |
| Backlog | `## 不具合概要` の直後に内容 | 番号付き | `ラベル: 値` を行末スペース2つで改行 |
| Redmine | `h2. 不具合概要` | `# 手順` | `*OS:* ...` |
| Slack | `*不具合概要*` | 番号付き、改行は ` / ` に連結 | `•` の5行要約、`& < >` はエスケープ |

3言語×4形式＝12通りの出力を単体テストで固定しています。

### 4. モザイクと書き出し

モザイクは、選択領域の画素をブロックごとに全画素平均し、その平均色の矩形で塗り直すことで実現しています。ブラウザの縮小補間や点サンプルに頼らないので、1 画素だけ元の文字が残るようなことを避けられます。書き出し時は別の Canvas に確定済みの注釈だけを描くので、選択枠の点線や入力中のテキストが PNG に混ざりません。

### 5. 保存はローカル一択、でも壊れても落ちない

下書きは拡張機能では `chrome.storage.local`、単体 Web プレビューでは `localStorage`、どちらも使えなければメモリへ段階的にフォールバックします。保存値は JSON として検証し、壊れていてもアプリは落ちず、次の編集で上書きできます。スクリーンショットは下書きに含めず、メモリ内だけで扱います。

## 技術構成

- React 18 + TypeScript + Vite 5
- テストは Vitest 3（Node 環境）
- 拡張機能は Manifest V3、Chrome 114 以上
- `src/core/` に DOM 非依存の純粋ロジックを集約（型、UA 解析、フレーズカード、レンダラー、下書き検証、ストレージ、サンプル画像生成）
- 自動テストは 4 ファイル・143 ケース。UA 解析、フレーズカード、3言語×4形式のレンダリングと JSON、ストレージの破損・フォールバックをカバー
- GitHub Actions（Node 22）で `npm ci` → `npm run typecheck` → `npm test` → `npm run build`
- `npm run build` の最後に検証スクリプトが走り、`dist/manifest.json` の権限が3つだけであること、参照している `background.js`・`index.html`・アイコンがすべて存在することを確認

```bash
npm install
npm run build   # dist/ に拡張機能ができる
npm run preview # 単体 Web プレビュー（http://127.0.0.1:4173）
```

Chrome では `chrome://extensions` でデベロッパーモードを有効にし、「パッケージ化されていない拡張機能を読み込む」から **`dist` ディレクトリ**を選びます。ルートディレクトリではない点に注意してください。

## v0.1 の割り切りと既知の制限

- 機械翻訳はしません。3言語はそれぞれ入力します。
- スクリーンショットと注釈履歴はセッションをまたいで保存しません（下書きに保存するのはテキストのみ）。
- `activeTab` はタブ遷移で失われることがあります。キャプチャや環境更新に失敗したら、ツールバーのアイコンからサイドパネルを開き直してください。
- モザイクは書き出した PNG では元に戻せません。
- サイドパネルは Chrome 114 以上が必要です。

## おわりに

「同じ不具合を3言語で書く」作業は、翻訳のうまさよりも、出力先の書式と、現地チームに伝わる言い方の違いが効いてくると思っています。v0.1 はその第一歩として、権限を増やさず、通信せず、手元で完結する形にしました。

使ってみた感想や「この表現・書式を足してほしい」という要望があれば、コメントやリポジトリの Issue で教えてください。リポジトリ URL は公開後に追記します。
```

### 6.4 小红书 draft (中文)

**标题备选（≤ 20 字）**

1. `测试人救命工具！三语Bug卡`
2. `对日测试必看：三语缺陷卡`
3. `写Bug报告不再写三遍！`

**正文**

```text
做对日/出海测试的姐妹应该都懂：同一个 Bug，写中文、英文、日文三遍，还要分别贴进 Jira、Backlog、Redmine、Slack……

我做了个 Chrome 侧边栏小工具 BugTri v0.1.0，想把这件事变轻一点👇

📸 截当前页就能画框、箭头、加文字，支持撤销重做
🔒 姓名/邮箱/电话用真·马赛克遮住，导出是像素化图，不是半透明遮罩
✍️ 36 张三语 QA 短语卡，每张都带「易错点」：比如 500 不能写成 server down，日语报告用简洁的です・ます
📋 按 Jira / Backlog / Redmine / Slack 四种格式导出，三语预览都能直接改
🏠 100% 本地：没账号、没后端、没埋点，权限只有 3 个（activeTab / storage / sidePanel），没有 <all_urls>，运行时不联网

现在还是 v0.1 MVP，说清楚几个边界：
❌ 不自动翻译，三种语言要靠短语卡+自己分别写
❌ 截图只在内存里，关掉侧边栏不保留（草稿文字会自动存）
❌ 需要 Chrome 114+
✅ 已过 143 个自动化测试，检查脚本会验证权限和构建产物

你平时写三语 Bug 最头疼哪一步？是日语敬语、格式，还是截图打码？评论区聊聊～
```

**话题标签**

`#测试工程师 #QA #对日测试 #软件测试 #浏览器插件 #效率工具 #独立开发 #出海 #职场工具`

**发布备注**

- 配图优先用真实运行截图：标注 + 马赛克界面、三语输出预览；内置示例数据本身是虚构的，仍建议在图上标注「演示数据」。
- 首图建议放大「同一 Bug，不用写三遍」这一句（可在真实截图上加文字，不要伪造产品界面）。
- 小红书正文不建议放外链；如仓库已公开，可按平台规则放在评论区或主页。不要在未公开前写仓库地址或账号。

---

## 7. Pre-publish checklist

- [ ] `npm run typecheck && npm test && npm run build` passes; `scripts/verify-dist.mjs` prints `OK`.
- [ ] `dist/manifest.json` has exactly `["activeTab", "storage", "sidePanel"]` and every referenced file exists in `dist/`.
- [ ] Loaded the exact zip/dist that will be uploaded in a clean Chrome 114+ profile and walked through `docs/test-plan.md` P0/P1 cases.
- [ ] All listing copy matches actual behaviour (v0.1: no auto-translation, screenshots not persisted, Chrome 114+).
- [ ] Privacy practices answers match the manifest; no data collection, no remote code, no host permissions.
- [ ] Short description counts are re-checked (≤ 132 characters) after any edit; X drafts fit their platform limits.
- [ ] Any repository/social link in the final listing is real and owned by the publisher; no placeholder URLs.
- [ ] Store screenshots use fictional sample data or fully redacted content only.
