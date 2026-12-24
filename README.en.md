[简体中文](README.md) · **English** · [日本語](README.ja.md)

# BugTri — Trilingual QA Bug Report Card

> 100% local · zero backend · zero external requests · minimal-permission Chrome MV3 side panel + standalone Vite web preview

BugTri helps QA engineers, JP-facing offshore testers, bilingual technical support and SaaS implementation engineers write the **same bug** cleanly in **Chinese / English / Japanese**, ready to paste into **Jira / Backlog / Redmine / Slack** in each platform's native format. No cloud SaaS, no account, no telemetry — your data never leaves the machine.

Current version: **v0.1.0 MVP**.

---

## Screenshots

![BugTri Chinese workspace with the sample screenshot, rectangle/arrow annotations, PII mosaic and a populated bug form](docs/screenshots/01-workspace-zh.png)

![BugTri English UI showing the 36 curated trilingual QA phrase cards and pitfall badges](docs/screenshots/02-phrases-en.png)

![BugTri Japanese UI showing the native Japanese bug report preview ready for Jira / Backlog / Redmine](docs/screenshots/03-output-ja.png)

## Why BugTri

- **Trilingual, not machine-translated**: each language has its own editable content plus 36 curated QA phrase cards with pitfalls, so reports read like a local team wrote them — not like a literal translation.
- **Works offline**: UI, fonts, sample screenshot and icons are all generated or bundled locally. The runtime makes zero network requests.
- **Minimal permissions**: the manifest declares only `["activeTab", "storage", "sidePanel"]` — no `<all_urls>`, no `host_permissions`, no content scripts.
- **Two shapes, one codebase**: a Chrome Manifest V3 side panel extension and a standalone Vite web app for review, demos and debugging without installing the extension.

## Features

| Area | What it does |
| --- | --- |
| 01 Screenshot & annotation | Capture the visible tab (extension mode), upload an image, or load the built-in sample screenshot. Canvas 2D rectangles, arrows, text labels and mosaic PII redaction; select, drag and delete shapes; undo, redo, clear; Copy PNG and Download PNG |
| 02 Environment & form | Auto-captured URL, page title, OS, browser version, language, time zone, viewport and ISO timestamp — all editable with one-click Refresh env. Title, severity, frequency, ordered steps (add / remove / move up / down), expected result, actual result and notes |
| 03 Phrase cards & output | 36 trilingual QA phrase cards in 6 categories with search, category filter, pitfall badges and one-click insert; Jira / Backlog / Redmine / Slack presets; editable trilingual preview tabs; Copy Markdown, Copy all 3 languages, Download `.md` and Download `.json` |
| Local draft | Debounced auto-save (~350 ms), clear save status + time, Reset draft, and safe fallback for corrupted JSON |

## Install & run

Requirements: Node.js 22 (used in CI) and npm; Chrome 114+ for the side panel API.

```bash
npm install
npm run build
```

### Option A — load as an unpacked Chrome extension

1. Run `npm run build`; the bundle is written to `dist/`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the **`dist` directory** (not the project root).
4. Pin BugTri to the toolbar, open any web page and click the BugTri icon — the side panel opens.
5. After changing code, run `npm run build` again and click **Reload** for the extension on `chrome://extensions`.

> Why `dist/`? During build, Vite copies `public/manifest.json`, `public/background.js` and `public/icons/*` into `dist/`. The final step of `npm run build` (`scripts/verify-dist.mjs`) checks the manifest permissions and confirms every referenced file actually exists in `dist/`.

### Option B — standalone web preview

```bash
npm run dev        # http://127.0.0.1:5173
# or serve the production build
npm run preview    # http://127.0.0.1:4173
```

Tab capture cannot work in plain web mode. Clicking **Capture current tab** shows a friendly hint; use **Upload image** or **Load sample screenshot** instead. The built-in sample is a fictional order console containing fake names, an email (`.test`), phone, address and orders — ideal for practising PII redaction.

## How to use

1. **Get a screenshot**: capture the current tab, upload a local image, or load the sample.
2. **Annotate & redact**: drag with Rectangle / Arrow / Text / Mosaic. With Select, click a shape to select it, drag to move it, and press `Delete` / `Backspace` to remove it. `Ctrl/Cmd+Z` and `Ctrl/Cmd+Shift+Z` (or `Ctrl+Y`) undo/redo. Exported PNGs contain only committed annotations — never the cyan selection box — and mosaic is real pixelation.
3. **Check the environment and form**: environment fields are filled automatically and stay editable. **Refresh env** re-reads the current tab/page and updates the timestamp.
4. **Author each language**: the header switch (`中文 / EN / 日本語`) changes both UI chrome and the active writing language. The output tabs in section 3 switch only the active language, not the UI chrome. The form and the preview always target the same active language.
5. **Use phrase cards**: search or filter the 36 cards, then click Summary / Expected / Actual / Notes to append that phrase in the active language. Every card includes a pitfall note.
6. **Tune and export**: choose Jira / Backlog / Redmine / Slack. Every language preview tab is directly editable, and copy/download use the edited text.

### Editing and override rules

- The three languages live in `report.contents.zh / en / ja` and never overwrite each other.
- Editing a preview directly creates a manual override for that language (amber dot on its tab). Editing the form or inserting a phrase clears the override for the **active language** only and restores live generation.
- Switching the output preset clears all manual overrides, because overrides belong to one preset.
- Overrides affect the copied/exported Markdown and the `markdown` field in JSON; structured JSON fields still come from the form.
- **Reset draft** clears all three languages, environment, preview overrides and preset, keeping only the interface language.

## Trilingual fields and output formats

### Field names (each language's real QA convention)

| Language | Title | Steps | Expected | Actual | Frequency | Environment | Severity | Notes (optional) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 中文 | 缺陷标题 | 复现步骤 | 预期结果 | 实际结果 | 复现概率 | 环境 | 严重程度 | 备注 |
| English | Summary | Steps to Reproduce | Expected Result | Actual Result | Frequency | Environment | Severity | Notes |
| 日本語 | 不具合概要 | 再現手順 | 期待結果 | 実際結果 | 発生頻度 | 環境 | 重要度 | 備考 |

All seven required sections appear in this order for every preset; the notes section is omitted when blank. Japanese phrase cards use concise polite `です・ます` style.

### How the four presets really differ

| Preset | Format | Concrete behaviour |
| --- | --- | --- |
| Jira | Structured Markdown | `##` sections such as `## Summary`; numbered steps `1.` with continuation lines indented by three spaces; environment as a `- **OS:** ...` bullet list |
| Backlog | Compact Markdown | Each `##` heading is **immediately** followed by its content (no blank line); environment rows are `Label: value` lines ending with two spaces (Markdown hard breaks), no bullets |
| Redmine | Textile-friendly | `h2. Summary` headings; `# step` ordered lists; environment rows like `*OS:* Windows 10/11`; inner line breaks in a step are joined with spaces so one step stays one Textile list item |
| Slack | Slack mrkdwn | Bold `*Summary*` labels in a compact, blank-line-free layout; numbered steps with inner line breaks flattened to ` / `; five `•` environment bullets (OS/browser, language/time zone/viewport, URL, page title, captured); `&`, `<`, `>` escaped as `&amp;`, `&lt;`, `&gt;` |

### Copy, download and JSON

- **Copy Markdown**: copies the active preview tab (manual edits win).
- **Copy all 3 languages / Download .md (all 3)**: joins `zh → en → ja` in order with invisible `<!-- locale: xx -->` markers and `---` separators.
- **Download .json**: schema `bugtri.report.v1`, containing `exportedAt`, `preset`, `severity`, `frequency`, `environment` and `documents.zh / en / ja`. Each language document holds structured fields plus native `markdown`. The JSON round-trips through `JSON.parse` without losing fields.
- Labels for severity/frequency and all preset formatting live in `src/core/renderer.ts`.

## Privacy, permissions and offline behaviour

| Permission | Why it is needed |
| --- | --- |
| `activeTab` | Only after the user clicks the toolbar icon to open the side panel: temporarily read the active tab's URL, title and dimensions, and call `chrome.tabs.captureVisibleTab`. No `tabs` permission and no site permissions. |
| `storage` | Stores the text draft under `bugtri.draft.v1` in `chrome.storage.local`. Standalone web mode falls back to `localStorage`, then to memory. |
| `sidePanel` | Displays BugTri in Chrome's side panel. |

- **Not declared**: `host_permissions`, `optional_permissions`, `content_scripts`, `externally_connectable`, `web_accessible_resources`; no `<all_urls>`.
- **Zero external requests**: no remote fonts, CDNs, analytics, crash reporting or APIs. `background.js` only calls `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`.
- **Images stay in memory**: drafts persist text only (form, environment, preview overrides, preset, languages) and **never the screenshot**. Closing the side panel or refreshing loses the image until you load it again. Exported PNGs are re-rendered on an off-screen canvas, so selection handles never leak into exports and no original image is written to disk by the app.
- **No account, no telemetry, no fake API keys.** The names, `.test` email, phone number and orders in the built-in sample are fictional demo data.

## Development & testing

```bash
npm run dev          # local dev server (127.0.0.1:5173)
npm run typecheck    # strict TypeScript check (tsc --noEmit)
npm test             # single Vitest run (143 tests)
npm run test:watch   # Vitest watch mode
npm run build        # icons → vite build → validate dist/manifest.json and all referenced files
npm run preview      # preview dist (127.0.0.1:4173)
npm run icons        # regenerate local icons only
npm run verify:dist  # run the dist integrity check on its own
```

Automated coverage (4 files, 143 tests):

| Test file | Tests | Coverage |
| --- | --- | --- |
| `tests/environment.test.ts` | 25 | Chrome / Edge / Firefox / Safari and Windows / macOS / Linux / iOS / Android UAs; empty and malformed UAs; language, time zone, viewport and timestamp normalization; `buildEnvironment` |
| `tests/phrases.test.ts` | 10 | Exactly 36 cards, 6 categories × 6; unique ids / translations / pitfalls; non-empty ZH/EN/JA; polite Japanese endings; category metadata |
| `tests/renderer.test.ts` | 87 | 3 locales × 4 presets: native headings, section order, content isolation, empty drafts, omitted notes, multiline steps, special characters, Slack escaping, Markdown/JSON round-trip, preview overrides |
| `tests/storage.test.ts` | 21 | Save / load / clear with `localStorage` and `chrome.storage.local`; corrupted JSON and invalid schema fallbacks; `chrome → localStorage → memory` degradation |

Project layout:

```text
BugTri/
├─ public/
│  ├─ manifest.json          # MV3, exactly 3 permissions
│  ├─ background.js          # opens the side panel on action click
│  └─ icons/                 # locally generated SVG + 16/32/48/128 PNG
├─ scripts/
│  ├─ generate-icons.mjs     # pure Node + zlib icon generator
│  └─ verify-dist.mjs        # permissions / referenced-asset check
├─ src/
│  ├─ core/                  # framework-free, DOM-free pure logic
│  │  ├─ types.ts            # BugReport / EnvironmentInfo / Annotation / PhraseCard
│  │  ├─ environment.ts      # UA parsing and environment normalization
│  │  ├─ phrases.ts          # 36 trilingual phrase cards
│  │  ├─ renderer.ts         # Jira / Backlog / Redmine / Slack Markdown + JSON
│  │  ├─ draft.ts            # draft factories and strict validation
│  │  ├─ storage.ts          # async storage adapter with fallback chain
│  │  └─ sampleImage.ts      # Canvas-generated demo screenshot
│  ├─ lib/                   # annotation engine, extension APIs, clipboard/download
│  ├─ components/            # Header / ScreenshotSection / ReportForm / OutputSection
│  ├─ i18n.ts                # trilingual UI dictionary
│  ├─ App.tsx / styles.css   # state orchestration and responsive light/dark theme
│  └─ main.tsx
├─ tests/                    # Vitest unit tests (Node environment)
├─ docs/
│  ├─ test-plan.md           # QA test plan + manual extension acceptance matrix
│  └─ store-listing-zh-en-ja.md  # store copy + Build-in-Public launch drafts
├─ .github/workflows/ci.yml  # Node 22: npm ci → typecheck → test → build
├─ index.html
├─ vite.config.ts / vitest.config.ts / tsconfig.json
└─ package.json / package-lock.json
```

## Known limitations (v0.1 MVP)

- **No machine translation**: each language is written separately; BugTri reduces the effort with phrase cards, pitfalls and editable trilingual previews, without calling any translation service.
- **Screenshots are not persisted**: drafts store text only; the image and annotation history live in memory and are lost on close/refresh.
- **`activeTab` boundaries**: the grant may be revoked after a tab navigates or closes. If capture or **Refresh env** fails, reopen the side panel from the toolbar BugTri icon. Browser language and system time zone come from the local runtime and are editable.
- **Viewport**: in the extension it uses the active tab's dimensions; in standalone web mode it uses the preview window's `innerWidth × innerHeight`.
- **Mosaic is irreversible**: pixelation in exported PNGs cannot be reversed; the original stays in session memory only.
- **Runtime**: the side panel requires Chrome 114+; the standalone web app works in modern Chromium/Firefox/Safari, but tab capture is extension-only.
- **Dependency note**: Vite 5 and Vitest 3 are pinned per specification. `npm audit` may report known advisories in these development-time tools; they are not part of the shipped extension bundle, which only contains React 18 output and local files.

## Docs

- [QA test plan & manual extension acceptance matrix](docs/test-plan.md)
- [Chrome Web Store copy (ZH/EN/JA) & Build-in-Public launch drafts](docs/store-listing-zh-en-ja.md)
- [简体中文 README](README.md) · [日本語 README](README.ja.md)
