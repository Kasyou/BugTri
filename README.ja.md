[简体中文](README.md) · [English](README.en.md) · **日本語**

# BugTri — 3言語 QA 不具合レポートカード

> 100% ローカル · バックエンドなし · 外部通信ゼロ · 最小権限の Chrome MV3 サイドパネル拡張 ＋ 単体で動く Vite Web プレビュー

BugTri は、QA エンジニア、対日オフショアのテスト担当者、バイリンガルのテクニカルサポート、SaaS 導入支援エンジニアが、**同じ不具合**を **中文 / English / 日本語** で正確に書き分け、**Jira / Backlog / Redmine / Slack** の各フォーマットへそのまま貼り付け・書き出しできるようにします。クラウド SaaS もアカウントもテレメトリも不要で、データは端末の外へ出ません。

現在のバージョン：**v0.1.0 MVP**。

---

## 画面プレビュー

![BugTri の中国語ワークスペース：サンプル画像に矩形・矢印・モザイク注釈を入れ、不具合フォームを入力した画面](docs/screenshots/01-workspace-zh.png)

![BugTri の英語 UI：3言語 QA フレーズカード 36 選と注意点バッジ](docs/screenshots/02-phrases-en.png)

![BugTri の日本語 UI：Jira / Backlog / Redmine にそのまま使える日本語の不具合レポートプレビュー](docs/screenshots/03-output-ja.png)

## BugTri を作った理由

- **機械翻訳ではなく、3言語を書き分ける**：言語ごとに独立した入力欄があり、誤訳・文体の落とし穴付き QA フレーズカード 36 選で、現地チームに通じるレポートを書けます。
- **オフラインで動作**：UI、フォント、サンプル画像、アイコンはすべてローカル生成または同梱です。実行時にネットワークリクエストを一切送りません。
- **最小権限**：Manifest の権限は `["activeTab", "storage", "sidePanel"]` のみ。`<all_urls>` も `host_permissions` もコンテンツスクリプトもありません。
- **2 つの形態**：Chrome Manifest V3 のサイドパネル拡張としても、拡張を入れずにレビュー・デモ・デバッグできる Vite Web アプリとしても動きます。

## 機能一覧

| セクション | できること |
| --- | --- |
| 01 スクリーンショットと注釈 | 現在のタブをキャプチャ（拡張機能時）、画像アップロード、内蔵サンプル画像の読み込み。Canvas 2D の矩形・矢印・テキストラベル・モザイクによる個人情報の隠蔽。図形の選択・ドラッグ移動・削除、元に戻す／やり直す／クリア、PNG をコピー／PNG をダウンロード |
| 02 環境情報と入力フォーム | URL、ページタイトル、OS、ブラウザのバージョン、言語、タイムゾーン、ビューポート、ISO タイムスタンプを自動取得（すべて編集可能、「環境情報を更新」で再取得）。不具合概要、重要度、発生頻度、追加・削除・並べ替え可能な再現手順、期待結果、実際結果、備考 |
| 03 フレーズカードと出力 | 6 カテゴリ・36 枚の3言語 QA フレーズカード。検索、カテゴリ絞り込み、注意点バッジ、ワンクリック挿入。Jira / Backlog / Redmine / Slack の 4 プリセット、編集可能な3言語プレビュータブ、Markdown をコピー／3言語をまとめてコピー／`.md` と `.json` をダウンロード |
| ローカル下書き | 入力後約 350ms のデバウンスで自動保存。保存状態と時刻を表示。下書きをリセット可能。壊れた JSON は安全に空の下書きへフォールバック |

## インストールと実行

必要な環境：Node.js 22（CI で使用）と npm、Chrome 114 以上（Side Panel API が必要）。

```bash
npm install
npm run build
```

### 方法 A：Chrome 拡張機能として読み込む（パッケージ化されていない拡張）

1. `npm run build` を実行すると、`dist/` に成果物が生成されます。
2. `chrome://extensions` を開き、右上の **デベロッパーモード** をオンにします。
3. **パッケージ化されていない拡張機能を読み込む** をクリックし、**`dist` ディレクトリ**（プロジェクトのルートではありません）を選択します。
4. BugTri をツールバーにピン留めし、任意の Web ページで BugTri アイコンをクリックするとサイドパネルが開きます。
5. コードを変更したら、再度 `npm run build` を実行し、`chrome://extensions` で対象拡張の **再読み込み** をクリックします。

> `dist/` を選ぶ理由：ビルド時に `public/manifest.json`、`public/background.js`、`public/icons/*` が `dist/` へコピーされます。`npm run build` の最後に実行される `scripts/verify-dist.mjs` が、`dist/manifest.json` の権限と、参照されているすべてのファイルの存在を検証します。

### 方法 B：単体の Web プレビュー

```bash
npm run dev        # http://127.0.0.1:5173
# またはビルド後にプレビュー
npm run preview    # http://127.0.0.1:4173
```

Web モードではタブのキャプチャはできません。「現在のタブをキャプチャ」を押すと分かりやすいヒントが表示されるので、「画像をアップロード」または「サンプル画像を読み込む」を使ってください。内蔵サンプルは架空の注文管理画面で、モザイク練習用のダミー氏名・メール（`.test`）・電話番号・住所・注文が含まれています。

## 使い方

1. **スクリーンショットを用意**：現在のタブをキャプチャするか、ローカル画像またはサンプル画像を読み込みます。
2. **注釈と個人情報の隠蔽**：矩形／矢印／テキスト／モザイクを選んでドラッグします。「選択」では図形をクリックして選択し、ドラッグで移動、`Delete` / `Backspace` で削除できます。`Ctrl/Cmd+Z`、`Ctrl/Cmd+Shift+Z`（または `Ctrl+Y`）で元に戻す／やり直し。書き出した PNG には確定済みの注釈だけが含まれ、選択枠の点線は入りません。モザイクは実際にピクセル化されます。
3. **環境情報とフォームを確認**：環境項目は自動入力され、手動でも編集できます。「環境情報を更新」で現在のタブ／ページを読み直し、取得日時も更新します。
4. **言語ごとに入力**：ヘッダーの表示言語切替（`中文 / EN / 日本語`）は UI と入力中の言語を同時に切り替えます。セクション 3 の出力言語タブは入力言語だけを切り替え、UI の言語は変えません。フォームとプレビューは常に同じ「現在の言語」を対象にします。
5. **フレーズカードを使う**：36 枚を検索・カテゴリで絞り込み、「概要／期待／実際／備考」をクリックすると、現在の言語のフレーズが該当欄へ追記されます。各カードに注意点が付いています。
6. **微調整して書き出す**：Jira / Backlog / Redmine / Slack を選択。3言語のプレビュータブは直接編集でき、コピー・ダウンロードには編集後のテキストが使われます。

### 編集と上書きのルール

- 3言語の内容は `report.contents.zh / en / ja` に別々に保存され、互いを上書きしません。
- プレビューを直接編集すると、その言語の「手動編集」上書きが作られ、タブに琥珀色のドットが付きます。フォーム編集やフレーズ挿入を行うと、**現在の言語**の上書きだけが解除され、自動生成に戻ります。
- 出力形式を切り替えると、すべての手動編集上書きが解除されます（上書きは 1 つの形式に対するものだからです）。
- 上書きはコピー／書き出しの Markdown と、JSON の `markdown` フィールドに反映されます。JSON の構造化フィールドはフォームの内容のままです。
- 「下書きをリセット」は3言語の内容、環境情報、プレビュー上書き、出力形式をすべて消去し、表示言語だけを残します。

## 3言語のフィールド名と出力形式

### フィールド名（各言語の実際の QA 慣行に合わせています）

| 言語 | 概要 | 手順 | 期待 | 実際 | 頻度 | 環境 | 重要度 | 備考（任意） |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 中文 | 缺陷标题 | 复现步骤 | 预期结果 | 实际结果 | 复现概率 | 环境 | 严重程度 | 备注 |
| English | Summary | Steps to Reproduce | Expected Result | Actual Result | Frequency | Environment | Severity | Notes |
| 日本語 | 不具合概要 | 再現手順 | 期待結果 | 実際結果 | 発生頻度 | 環境 | 重要度 | 備考 |

必須の 7 セクションは、どのプリセットでもこの順に出力されます。備考が空の場合は備考セクションを省略します。日本語のフレーズカードは簡潔な `です・ます` 調です。

### 4 プリセットの実際の違い

| プリセット | 形式 | 具体的な出力 |
| --- | --- | --- |
| Jira | 構造化 Markdown | `## 不具合概要` などの `##` 見出し。手順は `1.` の番号付きで、続き行は 3 スペース字下げ。環境は `- **OS:** ...` の箇条書き |
| Backlog | 簡潔な Markdown | `## 不具合概要` の直後に空行を入れず内容を配置。環境は `ラベル: 値` を 1 行ずつ並べ、行末に半角スペース 2 つ（Markdown の強制改行）を付け、箇条書き記号は使いません |
| Redmine | Textile 向け | `h2. 不具合概要` 見出し、`# 手順` の番号付きリスト、`*OS:* ...` の環境行。手順内の改行は半角スペースで連結し、1 手順が 1 つの Textile リスト項目に収まるようにします |
| Slack | Slack mrkdwn | `*不具合概要*` の太字ラベル。空行を入れない簡潔な構成。手順は番号付きで、改行は ` / ` に連結。環境は `•` の 5 行要約（OS／ブラウザ、言語／タイムゾーン／ビューポート、URL、ページタイトル、取得日時）。本文中の `&` `<` `>` は `&amp;` `&lt;` `&gt;` にエスケープ |

### コピー・ダウンロード・JSON

- **Markdown をコピー**：現在のプレビュータブの内容をコピーします（手動編集を優先）。
- **3言語をまとめてコピー／.md をダウンロード（3言語）**：`zh → en → ja` の順に結合し、各言語の先頭に `<!-- locale: xx -->` の不可視マーカー、言語間の区切りに `---` を入れます。
- **.json をダウンロード**：スキーマは `bugtri.report.v1`。`exportedAt`、`preset`、`severity`、`frequency`、`environment`、`documents.zh / en / ja` を含みます。各言語ドキュメントには構造化フィールドと元の `markdown` が入り、`JSON.parse` で往復してもフィールドは失われません。
- 重要度・頻度のラベルと各プリセットの書式は `src/core/renderer.ts` に集約しています。

## プライバシー・権限・オフライン動作

| 権限 | 用途 |
| --- | --- |
| `activeTab` | ユーザーがツールバーのアイコンをクリックしてサイドパネルを開いたときだけ、現在のタブの URL・タイトル・サイズを一時的に読み取り、`chrome.tabs.captureVisibleTab` を呼び出します。`tabs` 権限もサイト権限も申請しません。 |
| `storage` | テキストの下書きを `chrome.storage.local` の `bugtri.draft.v1` に保存します。単体 Web モードでは `localStorage`、さらにメモリへフォールバックします。 |
| `sidePanel` | BugTri を Chrome のサイドパネルに表示します。 |

- **宣言していないもの**：`host_permissions`、`optional_permissions`、`content_scripts`、`externally_connectable`、`web_accessible_resources`。`<all_urls>` はありません。
- **外部リクエストゼロ**：リモートフォント、CDN、アクセス解析、クラッシュレポート、API は使いません。`background.js` は `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })` を呼ぶだけです。
- **画像はメモリ内のみ**：下書きとして保存するのはテキスト（フォーム、環境情報、プレビュー上書き、プリセット、言語）だけで、**スクリーンショットは保存しません**。サイドパネルを閉じたりページを再読み込みしたりすると画像は消えるため、再度読み込んでください。書き出す PNG はオフスクリーンの Canvas で再描画するので、選択枠が混入せず、元画像がアプリによってディスクへ保存されることもありません。
- **アカウントなし、テレメトリなし、ダミー API キーなし**。内蔵サンプル画像の氏名、`.test` メール、電話番号、注文はすべて架空のデモデータです。

## 開発とテスト

```bash
npm run dev          # ローカル開発サーバー（127.0.0.1:5173）
npm run typecheck    # TypeScript 厳格チェック（tsc --noEmit）
npm test             # Vitest を 1 回実行（143 テスト）
npm run test:watch   # Vitest ウォッチモード
npm run build        # アイコン生成 → vite build → dist/manifest.json と参照ファイルを検証
npm run preview      # dist をプレビュー（127.0.0.1:4173）
npm run icons        # ローカルアイコンだけ再生成
npm run verify:dist  # dist の整合性チェックだけ実行
```

自動テスト（4 ファイル、合計 143 テスト）：

| テストファイル | 件数 | 対象 |
| --- | --- | --- |
| `tests/environment.test.ts` | 25 | Chrome / Edge / Firefox / Safari、Windows / macOS / Linux / iOS / Android の UA。空・不正 UA。言語、タイムゾーン、ビューポート、タイムスタンプの正規化。`buildEnvironment` |
| `tests/phrases.test.ts` | 10 | ちょうど 36 枚（6 カテゴリ × 6）。ID・訳文・注意点の一意性。3言語が空でないこと。日本語の丁寧体。カテゴリメタデータ |
| `tests/renderer.test.ts` | 87 | 3言語 × 4 プリセット：固有の見出し、セクション順、言語内容の分離、空の下書き、備考の省略、複数行の手順、特殊文字、Slack エスケープ、Markdown / JSON の往復、プレビュー上書き |
| `tests/storage.test.ts` | 21 | `localStorage` と `chrome.storage.local` の保存・読み込み・削除、壊れた JSON と不正スキーマのフォールバック、`chrome → localStorage → memory` の段階的降格 |

プロジェクト構成：

```text
BugTri/
├─ public/
│  ├─ manifest.json          # MV3、権限は 3 つだけ
│  ├─ background.js          # アイコンクリックでサイドパネルを開く
│  └─ icons/                 # ローカル生成の SVG と 16/32/48/128 PNG
├─ scripts/
│  ├─ generate-icons.mjs     # Node + zlib だけでアイコン生成
│  └─ verify-dist.mjs        # 権限・参照ファイルの検証
├─ src/
│  ├─ core/                  # フレームワーク非依存・DOM 非依存の純粋ロジック
│  │  ├─ types.ts            # BugReport / EnvironmentInfo / Annotation / PhraseCard
│  │  ├─ environment.ts      # UA 解析と環境情報の正規化
│  │  ├─ phrases.ts          # 3言語 QA フレーズカード 36 選
│  │  ├─ renderer.ts         # Jira / Backlog / Redmine / Slack の Markdown + JSON
│  │  ├─ draft.ts            # 下書き生成と厳格な検証
│  │  ├─ storage.ts          # 非同期ストレージアダプタとフォールバック
│  │  └─ sampleImage.ts      # Canvas で生成するデモ画像
│  ├─ lib/                   # 注釈エンジン、拡張 API ラッパー、クリップボード／ダウンロード
│  ├─ components/            # Header / ScreenshotSection / ReportForm / OutputSection
│  ├─ i18n.ts                # UI の3言語辞書
│  ├─ App.tsx / styles.css   # 状態管理とレスポンシブなライト／ダークテーマ
│  └─ main.tsx
├─ tests/                    # Vitest 単体テスト（Node 環境）
├─ docs/
│  ├─ test-plan.md           # テスト計画と手動拡張受け入れマトリクス
│  └─ store-listing-zh-en-ja.md  # ストア掲載文と Build-in-Public 投稿草稿
├─ .github/workflows/ci.yml  # Node 22：npm ci → typecheck → test → build
├─ index.html
├─ vite.config.ts / vitest.config.ts / tsconfig.json
└─ package.json / package-lock.json
```

## 既知の制限（v0.1 MVP）

- **自動翻訳はしません**：3言語はそれぞれ入力します。BugTri はフレーズカード、注意点、編集可能な3言語プレビューで負担を減らしますが、翻訳サービスは呼び出しません。
- **スクリーンショットは保存しません**：下書きに保存されるのはテキストのみです。画像と注釈履歴はメモリ内にあり、閉じる／再読み込みすると失われます。
- **`activeTab` の認可範囲**：タブが遷移したり閉じられたりすると認可が失われることがあります。キャプチャや「環境情報を更新」に失敗した場合は、ツールバーの BugTri アイコンからサイドパネルを開き直してください。ブラウザ言語とシステムのタイムゾーンは実行環境の値で、手動編集できます。
- **ビューポート**：拡張機能では現在のタブのサイズ、単体 Web モードではプレビューウィンドウの `innerWidth × innerHeight` を使います。
- **モザイクは元に戻せません**：書き出した PNG のピクセル化は復元できません。元画像はセッションのメモリ内だけに残ります。
- **動作環境**：サイドパネルは Chrome 114 以上が必要です。単体 Web アプリは最新の Chromium / Firefox / Safari で動きますが、タブキャプチャは拡張機能でのみ利用できます。
- **依存関係について**：仕様に従い Vite 5 と Vitest 3 を固定しています。`npm audit` がこれらの開発時ツールの既知の勧告を報告する場合がありますが、拡張機能の実行バンドルには含まれません。実行バンドルは React 18 の成果物とローカルファイルのみです。

## ドキュメント

- [QA テスト計画と手動拡張受け入れマトリクス](docs/test-plan.md)
- [Chrome Web Store 掲載文（中・英・日）と Build-in-Public 投稿草稿](docs/store-listing-zh-en-ja.md)
- [简体中文 README](README.md) · [English README](README.en.md)
