# BugTri v0.1.0 — QA Test Plan & Manual Extension Acceptance Matrix

| Field | Value |
| --- | --- |
| Product | BugTri — Trilingual QA Bug Report Card (Chrome MV3 side panel + standalone Vite web app) |
| Version under test | `0.1.0` (v0.1 MVP) |
| Plan date | 2026-12-24 |
| Automated status | **Passed locally**: `npm run typecheck`, `npm test` (4 files / **143 tests**), `npm run build` including `scripts/verify-dist.mjs` |
| Manual status | **Not yet executed** — use the acceptance matrix below and record results in the Result column |
| Primary target | Chrome 114+ on Windows / macOS / Linux (MV3 side panel), plus standalone Chromium/Firefox/Safari web preview |

---

## 1. Scope

### In scope

- MV3 package validity and least-privilege permissions: exactly `activeTab`, `storage`, `sidePanel`.
- Action-click → side panel opening via `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`.
- Screenshot capture (extension), image upload, built-in sample screenshot, Canvas 2D annotation tools, undo/redo, selection, and PII pixelation.
- Auto-captured / editable environment fields, structured bug form, ordered steps, severity and frequency.
- Local draft persistence, save-status indicator, reset, corrupted-storage recovery, and storage backend fallback.
- 36 trilingual QA phrase cards (search, category filter, pitfall display, one-click insert).
- Native trilingual output for Jira / Backlog / Redmine / Slack, editable previews and overrides, `Copy Markdown`, `Copy all 3 languages`, `.md` download, `.json` download.
- Offline operation, zero external network requests, no telemetry, privacy of image data.
- Standalone web preview behaviour, UI localization (ZH / EN / JA), light/dark palettes, basic keyboard accessibility and narrow side-panel layout.

### Out of scope for v0.1

- Machine translation or any translation API (the three languages are authored separately by design).
- Publishing to the Chrome Web Store, reviewer correspondence, or store asset production.
- Firefox / Safari extension packaging.
- Multi-user sync, cloud storage, accounts, collaboration, or backend services.
- Permanently storing screenshots/annotations across side-panel close or page reload (explicit v0.1 limitation).

## 2. Entry & Exit Criteria

**Entry criteria**

- `package-lock.json` is present and `npm ci` completes.
- `dist/manifest.json`, `dist/background.js`, `dist/index.html` and `dist/icons/icon{16,32,48,128}.png` exist after `npm run build`.

**Exit criteria**

1. Automated gate is green: typecheck + 143 tests + build (with dist verification) all exit 0.
2. Every **P0** and **P1** manual case below is **Pass**.
3. No open P0/P1 defect; any open P2/P3 has a written waiver with an owner.
4. `dist/manifest.json` parses as JSON, declares `manifest_version: 3`, declares **only** `["activeTab", "storage", "sidePanel"]`, and has no `host_permissions`, `optional_permissions`, `content_scripts`, `externally_connectable`, `web_accessible_resources`, or `<all_urls>`.
5. Every path referenced by `manifest.json` exists in `dist/`, and a full workflow shows **zero network requests** in DevTools.
6. No real customer PII is used in test data, screenshots, bug attachments, or evidence.

**Severity definitions**

| Severity | Definition | Examples |
| --- | --- | --- |
| P0 / Blocker | Breaks the core promise, exposes data, or makes the extension unusable | Extra permission / network call; mosaic fails to redact exported PII; data leaves machine; side panel never opens |
| P1 / Critical | Major function fails with no reasonable workaround | Capture always fails in extension; draft never persists; trilingual export missing a language; corrupted storage crashes UI |
| P2 / Major | Function is impaired but a workaround exists | Copy PNG denied by clipboard policy while Download PNG works; a filter count is wrong; layout cramped at 320 px |
| P3 / Minor | Cosmetic or low-impact wording issue | Label wrapping, tiny spacing inconsistency, non-blocking toast text |

## 3. Test Environments & Data

| ID | Environment | Use |
| --- | --- | --- |
| E1 | Windows 11, latest stable Chrome ≥ 114, unpacked `dist/` extension | Primary side-panel acceptance |
| E2 | macOS (latest stable Chrome ≥ 114) or Linux desktop Chrome ≥ 114 | Platform sanity (UA parsing, layout, capture) |
| E3 | Standalone Vite preview: `npm run build && npm run preview` → `http://127.0.0.1:4173` | Web mode, `localStorage`, corrupted-storage test, responsive widths |
| E4 | Node.js 22 + npm 10, CI or local shell | Automated gate: `npm run typecheck`, `npm test`, `npm run build` |

**Built-in test data (fictional only)**

- Sample screenshot `Order Console` (1280×800): fake customer `山田 太郎 / Yamada Taro`, `yamada.taro@example.test`, `090-1234-5678`, `〒150-0001 東京都渋谷区神宮前1-2-3`, order `#ORD-20481`, amounts `¥8,800` / `¥29,600` / `¥38,400`, payment timeout, inventory sync 500. It is labelled “PII demo data” and generated locally by `src/core/sampleImage.ts`.
- Special-character title: `Special: *bold* _under_ \`code\` [link](https://example.test/?a=1&b=2) <script>alert("x")</script> 日本語 😀`
- Multiline step:
  ```text
  Select order #20481
  Click "Export"
  Wait for the response
  ```
- Long text: any 200+ character paragraph; 3+ steps; notes left blank for the omitted-notes check.

## 4. Automated Test Inventory (Verified)

Command: `npm run typecheck && npm test && npm run build`

| Test file | Tests | What is asserted |
| --- | --- | --- |
| `tests/environment.test.ts` | 25 | UA parsing: Chrome / Edge / Firefox / Safari, Windows 10/11 & legacy NT, macOS, Linux, iOS, Android, Opera; empty/null/whitespace and malformed UAs; viewport clamping/rounding; language tag normalization; time zone trim/fallback; ISO timestamp normalization; `buildEnvironment` and `createEmptyEnvironment` |
| `tests/phrases.test.ts` | 10 | Exactly 36 cards; unique IDs and 6 cards per each of 6 categories; valid categories; non-empty `zh`, `en`, `ja`, `pitfall`; unique phrases per language; Han/Latin/kana presence; polite Japanese endings; localized category metadata and labels; coverage of the six requested QA themes |
| `tests/renderer.test.ts` | 87 | 3 locales × 4 presets: native headings (Markdown `##`, Textile `h2.`, Slack `*bold*`), mandated heading names, section order, language isolation, omitted blank notes, empty drafts without `undefined`/`null`, deterministic pure rendering, Jira bullets/indented continuations, Backlog hard-break environment rows, Redmine `#` steps/`*Label:*` rows and joined multiline steps, Slack mrkdwn escaping/bullets/flattened steps, CRLF normalization, special characters, empty/blank step filtering, `renderAllLocales` markers/separators/overrides, JSON parse + schema + round-trip + overrides |
| `tests/storage.test.ts` | 21 | `localStorage` selected without chrome; save/load/clear round-trip; blank storage returns null; corrupted JSON returns null then recovers on next save; invalid draft schema rejected; chrome storage preferred when both exist; chrome save/load/clear; object and string payloads; fallback on chrome get/set/remove rejection; memory-only mode; failure of both persistent backends falls back to memory; per-instance isolation; `parseDraft` normalization |
| **Total** | **143** | All green in the current workspace |

Build validation (`scripts/verify-dist.mjs`, auto-run at the end of `npm run build`):

- `dist/manifest.json` exists and is valid JSON with `manifest_version: 3`.
- `permissions` equals exactly `["activeTab", "storage", "sidePanel"]`.
- Forbidden manifest keys are absent.
- `background.service_worker`, `side_panel.default_path`, all `icons.*` and `action.default_icon.*` paths exist in `dist/`.
- Local `src` / `href` assets referenced by `dist/index.html` exist in `dist/`.

**Automation gap:** Canvas pixel rendering, clipboard, and Chrome extension APIs require a real browser and are covered by the manual matrix below. No browser E2E suite is part of v0.1.

---

## 5. Manual Acceptance Matrix

**How to record:** replace `[ ]` in the Result column with `Pass`, `Fail`, or `Blocked`, plus a short note/evidence path. Use DevTools on the side panel via right-click inside the panel → **Inspect** (or `chrome://extensions` → BugTri → service worker → Inspect views). For standalone runs, use normal page DevTools. Never attach unredacted real PII.

### A. Permissions, MV3 package & side panel

| ID | Pri | Steps / Test data | Expected result | Result |
| --- | --- | --- | --- | --- |
| PERM-01 | P0 | Open `dist/manifest.json` in a JSON parser; run `npm run verify:dist`. | Valid JSON; `manifest_version` is `3`; name/version `0.1.0` present; script prints `[verify-dist] OK`. | [ ] |
| PERM-02 | P0 | Inspect `permissions` in `dist/manifest.json` and the extension’s details page. | Exactly `["activeTab", "storage", "sidePanel"]`; no other entries. | [ ] |
| PERM-03 | P0 | Search `dist/manifest.json` for `host_permissions`, `optional_permissions`, `content_scripts`, `externally_connectable`, `web_accessible_resources`, `<all_urls>`, `tabs`. | None present. Extension details show no site access / host permission warnings. | [ ] |
| PERM-04 | P0 | List `dist/`; compare with manifest paths; check `chrome://extensions` for load errors. | `background.js`, `index.html`, `icons/icon16.png`, `icon32.png`, `icon48.png`, `icon128.png` exist; extension loads with no manifest error. | [ ] |
| PERM-05 | P0 | Pin BugTri; open an `https://` page; click the BugTri toolbar icon. | Chrome side panel opens showing the BugTri UI; no popup window or new tab. Check the service worker console has no uncaught error. | [ ] |
| PERM-06 | P1 | In the service worker DevTools, inspect `public/background.js` loaded in `dist/background.js`; trigger install/reload. | Service worker calls `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`; no network code. | [ ] |
| PERM-07 | P0 | Open side panel DevTools → Network, enable “Preserve log”, clear, then perform a full workflow (capture/sample → annotate → type → insert phrase → switch presets/languages → copy → download `.md` and `.json`). Include an offline run (OFF-01). | Zero external requests; no failed remote font/analytics calls; only local `chrome-extension://` resources appear. | [ ] |
| PERM-08 | P0 | On `chrome://extensions`, open the extension’s service worker console; run the app with no webpage open (e.g., `chrome://newtab`) and click the icon. | Side panel still opens and UI is usable; capture/env actions fail gracefully with a friendly localized message, not an uncaught exception. | [ ] |

### B. Screenshot capture, Canvas annotation & PII redaction

| ID | Pri | Steps / Test data | Expected result | Result |
| --- | --- | --- | --- | --- |
| CAN-01 | P0 | Extension E1: open a distinctive http(s) page containing text/color (not a `chrome://` page); click BugTri icon so `activeTab` is granted; click **Capture current tab**. | Current visible viewport appears in the canvas (excluding browser chrome); toast confirms capture; image name shows `current-tab.png` and natural dimensions. | [ ] |
| CAN-02 | P1 | Click **Load sample screenshot**; then **Upload image** with a local PNG/JPG. Confirm replacement prompt when annotations exist. | Sample (`Order Console`, 1280 × 800) appears; uploaded image renders at correct aspect ratio; confirming clears prior annotations, cancelling keeps them; invalid/non-image file shows an error toast. | [ ] |
| CAN-03 | P0 | Draw with **Rectangle** (drag), **Arrow** (drag), **Text** (click, type `Login fails`, Enter), and **Mosaic** (drag over the fake name/email). Inspect hint text while switching tools. | Red rectangle, amber arrow with arrowhead, dark label with white text, and pixelated block region render at dragged positions; hint line matches the active tool; annotation count increments for each committed shape. Tiny clicks/drags produce no shape. | [ ] |
| CAN-04 | P1 | Choose **Select**; click a rectangle/arrow/text/mosaic; drag it to a new position; select another shape and press `Delete` (then repeat with `Backspace`). | Clicked shape shows cyan dashed selection box; dragging moves it within image bounds; selected shape is removed by Delete/Backspace; only the selected shape changes; count updates. | [ ] |
| CAN-05 | P1 | Create 3 shapes; click **Undo** twice; click **Redo** once; draw one shape; click **Clear** and confirm; click **Undo**. Also test `Ctrl/Cmd+Z` and `Ctrl/Cmd+Shift+Z` / `Ctrl+Y` with canvas focused. | Undo/redo step through snapshots and toolbar buttons disable at history ends; Clear removes all shapes after confirmation; Undo after Clear restores all shapes; keyboard shortcuts match toolbar behaviour. | [ ] |
| CAN-06 | P2 | Choose **Text**, click on the right half of the image, type a long label; press Enter; create another label and press Esc while typing. | Inline dark input appears fully inside the canvas and is auto-focused; Enter commits and selects the label; Esc cancels without adding anything; blur commits non-empty text; empty blur adds nothing. | [ ] |
| RED-01 | P0 | Use **Load sample screenshot** and drag a **Mosaic** region over `山田 太郎`, one over the email, one over the phone, and one over the address. | While dragging, a translucent cyan preview marks the region; on release, real blocky pixelation replaces the covered area; the underlying characters are unreadable at normal zoom; blocks stay within the drag region. | [ ] |
| RED-02 | P0 | Download PNG (`RED-03`); open the PNG in an image viewer; zoom to 300–400% over each mosaic region. Also check pixel variance is constant within each mosaic block and that each block color equals the average of all pixels in that block of the original screenshot (any image inspector, or the smoke script method). | Each covered field is genuinely pixelated: every block is one solid color equal to the area mean of all source pixels in that block — not a point sample, translucent blur or overlay. Characters and digits cannot be reconstructed. Region seams do not spill outside the selection. | [ ] |
| RED-03 | P0 | Select a shape (cyan dashed outline visible), then click **Download PNG** while it is selected. Open the downloaded file. Repeat with **Copy PNG** and paste into an image editor. | Downloaded/copied PNG contains base image + committed annotations (including mosaic) but **no cyan dashed selection box**, no toolbar, no inline text input, and no unfinished draft. Image dimensions match the source image natural size. | [ ] |
| RED-04 | P1 | With a clean annotation set, click **Copy PNG** and paste into an image editor; then click **Download PNG** and open the file. Also test with a pending text label typed but not yet confirmed, immediately clicking Copy/Download. | Clipboard paste yields the flattened PNG (or, if browser clipboard policy blocks image writes, a localized error toast tells the user to use Download PNG, which still succeeds). Pending label text is committed first and appears in the export. Toast confirms success/failure. | [ ] |
| RED-05 | P1 | Undo the mosaic (Ctrl+Z / Undo) or clear and undo/redo; re-export PNG. | Undo removes the pixelation from the base image and the exported PNG (original image is intact in memory); Redo/restore re-applies it. No destructive edits affect the source image until export. | [ ] |
| RED-06 | P2 | Create annotations, then click **Capture current tab** or load another image; choose Cancel on the confirmation, then confirm. | Confirmation appears only when annotations exist; Cancel preserves image + annotations + history; Confirm loads the new image and resets annotations/undo history/draft. | [ ] |

### C. Offline, privacy & data handling

| ID | Pri | Steps / Test data | Expected result | Result |
| --- | --- | --- | --- | --- |
| OFF-01 | P0 | Extension E1: after loading once, disconnect network (airplane mode / disable Wi-Fi, or DevTools offline for the page if applicable). Close and reopen the side panel. Run sample/capture (local page if available), annotate, mosaic, type all three languages, insert a phrase, switch all 4 presets, copy Markdown, download `.md` and `.json`. | Entire workflow succeeds offline. No remote dependency is requested or required; all UI strings, fonts, icons, sample image and renderers work locally. | [ ] |
| OFF-02 | P1 | Standalone E3: load `http://127.0.0.1:4173`; then set DevTools Network to Offline (the already-loaded app remains). Perform the full local workflow. | App remains fully functional without external network. Only local dev/preview server traffic was needed to load the page itself. | [ ] |
| PRIV-01 | P0 | Annotate/mosaic the sample image; wait for “Saved …” in header; inspect Application → Local Storage (`localStorage`) in E3 and `chrome.storage.local` in extension DevTools; search stored JSON for screenshot data. | Stored draft contains only text: `report` fields, environment, `preset`, locales, `previewOverrides`, timestamps/IDs. No base64 image, no data URL, no `image/png`, no pixel data. Reload/close→reopen loses the screenshot and annotations. | [ ] |
| PRIV-02 | P1 | Search the app UI and stored draft for “Supabase”, “OpenAI”, “apiKey”, “telemetry”, “fetch(”, “XMLHttpRequest”, “sendBeacon”; inspect runtime Network tab. | No account/API-key/telemetry UI or fake keys. App runtime makes no HTTP calls (`background.js` only uses `chrome.sidePanel`; downloads use local `blob:` URLs). | [ ] |
| PRIV-03 | P1 | Inspect built sample screenshot and sample data. | Names, `.test` email, phone, address and orders are clearly fictional/demo and labelled as PII demo data; no realistic customer data is bundled. | [ ] |

### D. Environment, structured form & draft persistence

| ID | Pri | Steps / Test data | Expected result | Result |
| --- | --- | --- | --- | --- |
| ENV-01 | P1 | Extension E1: open a distinctive http(s) page (unique title/URL); click BugTri icon and observe section 02 environment fields before editing. | URL and page title match that tab; OS/browser reflect `navigator.userAgent`; language and time zone show normalized local values; viewport reflects the active tab dimensions (`width × height`); timestamp is ISO-8601; all inputs are editable. | [ ] |
| ENV-02 | P1 | Edit URL, page title, OS, browser, language, time zone, viewport and timestamp manually; then click **Refresh env** on the same page. | Manual edits persist and auto-save. Refresh replaces fields with freshly captured values (including a newer timestamp) and shows the success toast; if the tab is inaccessible, existing values are kept and a failure toast is shown. | [ ] |
| FORM-01 | P1 | In section 02, edit Summary, Severity, Frequency, three steps including one multiline step, Expected, Actual, Notes. Use step up/down/remove/add buttons. | Typing updates state with no lost characters; step order changes correctly; add appends an empty step; remove works while more than one step exists (disabled at one); first/last up/down buttons are disabled; multiline text is preserved. | [ ] |
| ENV-03 | P2 | Click **Refresh env** after navigating the active tab (wait for load) without reopening the side panel. Then reopen the side panel from the toolbar icon and refresh again. | First attempt may show the localized failure hint while keeping values; after reopening from the icon, URL/title refresh succeeds. No crash in either case. | [ ] |
| DRAFT-01 | P0 | Type a title and notes; watch the header save pill. Wait ~1 second. | Pill transitions `Saving…` → `Saved HH:MM:SS` with green/teal dot; hover tooltip names the backend (`chrome.storage.local` in extension, `localStorage` standalone); no console error. | [ ] |
| DRAFT-02 | P0 | After DRAFT-01, close the side panel (or reload standalone page) and reopen. | All text content for ZH/EN/JA, severity/frequency, steps order/content, environment, active/UI locale, preset and manual preview overrides are restored; header shows saved time; image is absent (expected limitation). | [ ] |
| DRAFT-03 | P1 | Modify draft in all three languages, including a manual preview override; click **Reset draft**; first Cancel in the confirm dialog, then retry and confirm. | Cancel changes nothing. Confirm clears all form content (all languages), environment values, overrides and preset back to Jira; UI locale is kept; header shows cleared state; reload stays empty; next edit auto-saves normally. | [ ] |
| DRAFT-04 | P0 | **Standalone E3:** in console run `localStorage.setItem('bugtri.draft.v1', '{broken')`; reload. **Extension:** in the service worker console run `chrome.storage.local.set({'bugtri.draft.v1': '{broken'})` (with disposable draft); close/reopen side panel or reload extension. | App opens with a fresh empty draft, loading screen exits, no uncaught console error/crash; status is idle/saved; first edit saves valid JSON, after which reload restores cleanly. Also try valid JSON with wrong schema (e.g., `{"schemaVersion":1}`) → same graceful fresh draft. | [ ] |
| DRAFT-05 | P2 | Standalone: in DevTools, temporarily override `Storage.prototype.setItem` to throw `QuotaExceededError` (or block site data), edit a field. | Save falls back to memory backend; header status/tooltip reports memory/session-only storage rather than crashing; editing and previews still work. | [ ] |

### E. QA phrase cards & trilingual output / export

| ID | Pri | Steps / Test data | Expected result | Result |
| --- | --- | --- | --- | --- |
| PHRASE-01 | P1 | Scroll section 03 phrase library; count the “36 cards” badge; click each of the six category chips plus **All**. | Header badge shows 36; All lists 36 cards across 6 categories × 6; each card shows ZH, EN, JA lines with the active language row highlighted, category label, card ID, a Pitfall badge with pitfall text, and four insert buttons. | [ ] |
| PHRASE-02 | P1 | Search `全角`, `IME`, `CORS`, `500`, `zzz-no-match`, and a pitfall keyword such as `preflight`; combine search with a category; when empty state appears, click **Clear filters**. | Results match text across ZH/EN/JA and pitfall; category + search combine with AND logic; count updates (`n / 36`); no-results state shows localized message and clear button restores all 36 cards. | [ ] |
| PHRASE-03 | P0 | Set active language to 日本語. In a card, click **概要**, **期待**, **実際**, **備考** one by one. Repeat for English and Chinese. | The correct language sentence is appended to the correct field of the active language only (title separated by a space; paragraphs by a newline); other languages remain unchanged; preview updates live; toast names the language and field; inserting clears a manual override for that active language. | [ ] |
| OUT-01 | P0 | Fill full content in all three languages; in section 03 switch active language tab and preset: `Jira`, `Backlog`, `Redmine`, `Slack`. Inspect preview headings. | Jira: `## Summary` etc.; Backlog: compact `##` headings with content directly after; Redmine: `h2. Summary` etc. and `#` steps; Slack: `*Summary*` bold labels, numbered steps, `•` environment bullets, no Markdown `##`. Each language uses its own title/fields only and the mandated localized labels. | [ ] |
| OUT-02 | P1 | For 日本語 preview, check all seven required labels and order: 不具合概要 → 再現手順 → 期待結果 → 実際結果 → 発生頻度 → 環境 → 重要度 (plus 備考 if filled). Clear 備考, recheck. | Labels appear exactly once each, in order, and match mandated names; 備考 heading appears last only when notes are non-empty. Phrase cards use polite です・ます forms. | [ ] |
| OUT-03 | P0 | In preview textarea, type `MANUAL EN PREVIEW` at top for English; switch tabs, then back. Then edit section 02 English title. Then manually edit English again and click **Reset to auto**. | Manual edit persists across tab switches and saves in draft; EN tab shows amber dot and “Manually edited” badge; form edit to the active language clears its override and regenerates preview; Reset to auto restores generated Markdown and removes badge; form fields are never changed by preview edits. | [ ] |
| OUT-04 | P1 | With a manual override active on English, click **Copy Markdown** on each language tab; paste into a text editor. Then click **Copy all 3 languages** and paste. | Copy Markdown copies the visible preview (including override) with localized toast. Copy all 3 produces `<!-- locale: zh -->` / `en` / `ja` sections in order, separated by `---`, overrides included; failure shows a localized error toast. | [ ] |
| OUT-05 | P1 | Click **Download .md (all 3)**; open downloaded `bugtri-report-<preset>-<date>.md`. Test for two different presets. | File downloads locally; contains three marked locale blocks in zh/en/ja order, each with the chosen preset’s native headings and content; manual overrides included; valid UTF-8 CJK text; toast confirms. | [ ] |
| OUT-06 | P0 | Click **Download .json**; open file and parse with `JSON.parse` (DevTools or Node). Verify `schema`, `preset`, `exportedAt`, `severity`, `frequency`, `environment`, `documents.zh/en/ja` and each `markdown`. | File is valid UTF-8 JSON; `schema` = `bugtri.report.v1`; `preset` matches selected preset; all 3 documents present with structured fields matching the form and `markdown` equal to the preview at export time (including overrides); `exportedAt` equals report `updatedAt`; re-stringifying parsed object preserves fields. | [ ] |
| OUT-07 | P1 | Set manual overrides on two languages, then switch preset (e.g., Jira → Slack). | All manual overrides are cleared (amber dots/badges gone) and previews regenerate in the new preset; switching back does not resurrect old overrides. | [ ] |
| OUT-08 | P1 | Start from a fresh/empty draft after Reset; inspect all three languages × four presets. Then fill only a title and check. | No `undefined`, `null`, or `[object Object]`; empty fields show localized placeholders (`（未填写）`, `(Not provided)`, `（未記入）`), environment shows `—`, notes heading omitted; no crash. With only a title, other fields still show placeholders. | [ ] |
| OUT-09 | P1 | Set English title to the special-character string above; check Jira, Backlog, Redmine and Slack previews. | Jira/Backlog/Redmine preserve the literal Markdown/Unicode text; Slack escapes `&`, `<`, `>` as `&amp;`, `&lt;`, `&gt;`; no raw `<script>` tag appears unescaped in Slack. | [ ] |

### F. Standalone web preview, localization, accessibility & layout

| ID | Pri | Steps / Test data | Expected result | Result |
| --- | --- | --- | --- | --- |
| WEB-01 | P0 | From clean install run `npm ci`, `npm run dev` (E3) → open `http://127.0.0.1:5173`; separately `npm run build && npm run preview` → `http://127.0.0.1:4173`. | Both load the BugTri UI with no console error; header, sample image, form, output, footer render; server binds to 127.0.0.1. | [ ] |
| WEB-02 | P1 | In standalone web mode (no extension APIs), click **Capture current tab**. | No exception; an inline blue hint appears explaining tab capture works only in the installed Chrome extension and suggesting Upload image / Load sample screenshot. Hint can be dismissed. | [ ] |
| WEB-03 | P1 | Standalone: click **Load sample screenshot**, annotate with mosaic, fill fields, wait for save, reload page. | Sample generates via Canvas (no 404); annotations/mosaic work; draft persists via `localStorage` (tooltip says `localStorage`); text/environment restored after reload; image absent as expected. | [ ] |
| WEB-04 | P1 | Standalone at 1440 px, 900 px, and side-panel-like 400 px widths; extension side panel dragged to minimum (~320–360 px). | No horizontal page overflow (`document.documentElement.scrollWidth <= clientWidth`); desktop shows two-column work area, narrower widths stack Screenshot → Form → Output; toolbar, tabs, preset selector, phrase actions and preview remain usable at narrow width. | [ ] |
| I18N-01 | P1 | Use header `中文 / EN / 日本語` buttons; check header, section descriptions, labels, buttons, tooltips, confirm dialogs, toasts, phrase category chips and footer. | All UI chrome switches to the selected language and `document.documentElement.lang` updates; active writing language follows header switch; output tab switch changes content language without changing UI chrome; no missing/blank translations. | [ ] |
| I18N-02 | P2 | Switch OS/browser between light and dark appearance (`prefers-color-scheme`) and reload. | Both palettes render with readable contrast, consistent slate surfaces, teal accent and amber warnings; no invisible text, broken icon or leftover light surface in dark mode (and vice versa). | [ ] |
| A11Y-01 | P1 | Keyboard only: Tab through header, capture/upload/sample buttons, tool buttons, steps controls, form fields, preset buttons, output tabs (try ←/→/Home/End), preview, phrase search/chips/actions. | Visible focus ring on every interactive control; output tabs support arrow/Home/End navigation and `aria-selected`; all buttons have accessible names; hidden file input is not a tab stop; no keyboard trap. | [ ] |
| A11Y-02 | P2 | After loading an image, Tab to the canvas stage; press Ctrl+Z / Ctrl+Shift+Z; select a shape with the pointer and press Delete; reopen text label and press Esc. | Stage shortcuts work; input typing does not trigger shape delete; Esc cancels label editing; Delete/Backspace removes only the selected shape and does not navigate browser history. | [ ] |
| A11Y-03 | P2 | Zoom browser/page to 125–150%; test at 320 px viewport; check form labels and state indicators. | No clipped required control or overlapping text at 150% / 320 px; save state is conveyed by text as well as color; errors are announced via `role="alert"`/toast text, not color alone. | [ ] |

---

## 6. Requirements Traceability

| Requirement | Automated coverage | Manual cases |
| --- | --- | --- |
| MV3 manifest + minimal permissions (`activeTab`, `storage`, `sidePanel`) | `scripts/verify-dist.mjs` in `npm run build` | PERM-01…PERM-08 |
| Action icon opens side panel via `setPanelBehavior` | — | PERM-05, PERM-06 |
| Pure environment parsing / normalization | `tests/environment.test.ts` (25) | ENV-01, ENV-02, ENV-03 |
| 36 trilingual phrase cards with pitfalls & categories | `tests/phrases.test.ts` (10) | PHRASE-01…PHRASE-03 |
| Native Jira / Backlog / Redmine / Slack renderer + JSON | `tests/renderer.test.ts` (87) | OUT-01…OUT-09 |
| Local draft persistence, corruption handling, backend fallback | `tests/storage.test.ts` (21) | DRAFT-01…DRAFT-05, PRIV-01 |
| Canvas annotation + PII mosaic + PNG export | — (browser-only Canvas) | CAN-01…CAN-06, RED-01…RED-06 |
| Offline & zero external requests | — | OFF-01, OFF-02, PERM-07, PRIV-02 |
| Standalone web preview parity | — | WEB-01…WEB-04, DRAFT-04, DRAFT-05 |
| Trilingual UI & accessibility | — | I18N-01, I18N-02, A11Y-01…A11Y-03 |
| CI on Node 22 (`npm ci` → typecheck → test → build) | `.github/workflows/ci.yml` | E4 |

## 7. Risks, Workarounds & Notes for Testers

- **`activeTab` lifecycle**: the permission is granted when the side panel is opened from the action icon and can be revoked after navigation. Capture/refresh failures are expected to be graceful; reopen from the toolbar icon and retry.
- **Clipboard policies**: `Copy PNG` uses the async Clipboard API with `ClipboardItem`. If a browser build denies image writes in the side panel, the expected behaviour is a friendly toast directing the tester to `Download PNG` (which must pass RED-03). `Copy Markdown` has an `execCommand('copy')` fallback.
- **Textile line breaks**: Redmine joins inner line breaks of a step with spaces so each step remains one Textile list item. This is intentional; multiline preservation is tested on Jira/Backlog.
- **Mosaic strength**: pixel blocks are at least 12 image pixels and about one quarter of the shorter region side. Each block is painted with the arithmetic mean of every source pixel in that block (`drawMosaic` in `src/lib/annotations.ts`), deliberately avoiding browser downscale filters, which can behave like point sampling for large reductions and leak a character-shaped color. The acceptance criterion is that exported PNG digits/letters cannot be reconstructed at 300–400% zoom — not merely that a box is drawn. The exported PNG is re-rendered off-screen so the cyan selection box is never included.
- **Dark mode** follows `prefers-color-scheme` automatically; there is no manual theme switch (out of scope for v0.1).
- **No E2E browser automation in v0.1**: Canvas/clipboard/extension behaviour are validated through this matrix. If automation is added later, priority order is RED-02/03 (PII redaction), DRAFT-02/04 (persistence), OUT-06 (JSON), PERM-02/07 (permissions/network).
- **Evidence hygiene**: use the built-in fictional sample or synthetic test pages only; confirm mosaic hides any text you paste into an issue tracker before attaching screenshots/logs.

## 8. Sign-off

| Role | Name | Date | Decision (`GO` / `NO-GO`) | Notes |
| --- | --- | --- | --- | --- |
| QA / Test owner | | | | Automated gate: ☐ Pass ☐ Fail |
| Extension / build owner | | | | `dist/manifest.json` verified: ☐ |
| Privacy / security reviewer | | | | No extra permissions / no network requests: ☐ |

**Defect log template**

```text
ID: BUG-___
Title:
Severity: P0 / P1 / P2 / P3
Environment: E1/E2/E3/E4, Chrome version, OS, extension or web mode
Preconditions / draft state:
Steps to reproduce:
Expected result:
Actual result:
Evidence: (redacted screenshot / JSON / console log)
Workaround:
Status: Open / Fixed / Retest / Closed
```
