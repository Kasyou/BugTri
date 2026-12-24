**简体中文** · [English](README.en.md) · [日本語](README.ja.md)

# BugTri — 三语 QA 缺陷报告卡

> 100% 本地 · 零后端 · 零外部请求 · 最小权限 Chrome MV3 侧边栏扩展 + 独立 Vite 网页预览

BugTri 帮 QA 工程师、对日外包测试、双语技术支持与 SaaS 实施工程师，把**同一个 Bug** 干净地写成 **中文 / English / 日本語**，并按 **Jira / Backlog / Redmine / Slack** 的原生格式直接粘贴或导出。没有云 SaaS、没有账号、没有遥测——数据不离开本机。

当前版本：**v0.1.0 MVP**。

---

## 界面预览

![BugTri 中文工作台：载入示例截图，使用矩形、箭头与马赛克完成标注并填写缺陷表单](docs/screenshots/01-workspace-zh.png)

![BugTri 英文界面：36 张三语 QA 短语卡与易错点提示](docs/screenshots/02-phrases-en.png)

![BugTri 日文界面：面向 Jira / Backlog / Redmine 的原生日语缺陷报告预览](docs/screenshots/03-output-ja.png)

## 为什么是 BugTri

- **三语不是机翻**：三种语言各自有独立内容，搭配 36 张带「易错点」的 QA 短语卡，写出真正符合当地团队习惯的报告，而不是生硬直译。
- **离线可用**：界面、字体、示例截图、图标全部本地生成；运行时不发任何网络请求。
- **权限最小化**：Manifest 只声明 `["activeTab", "storage", "sidePanel"]`，没有 `<all_urls>`、没有 `host_permissions`、没有内容脚本。
- **双形态**：既是 Chrome Manifest V3 侧边栏扩展，也是可独立运行的 Vite 网页应用（方便评审、演示与无扩展调试）。

## 功能一览

| 模块 | 能力 |
| --- | --- |
| 01 截图与标注 | 截取当前标签页（扩展模式）、上传图片、载入内置示例截图；Canvas 2D 矩形、箭头、文字标签、马赛克遮挡；选择/拖动/删除图形；撤销、重做、清空；复制 PNG、下载 PNG |
| 02 环境与表单 | 自动采集 URL、页面标题、操作系统、浏览器版本、语言、时区、视口、ISO 时间戳（全部可编辑，可一键刷新）；标题、严重程度、复现概率、可增删排序的复现步骤、预期结果、实际结果、备注 |
| 03 短语卡与输出 | 36 张三语 QA 短语卡（6 类），搜索与分类筛选、易错点提示、一键插入；Jira / Backlog / Redmine / Slack 四种预设；三语可编辑预览；复制当前 Markdown、复制三语全文、下载 `.md` 与 `.json` |
| 本地草稿 | 输入后约 350ms 防抖自动保存；显示保存状态与时间；一键重置草稿；损坏 JSON 自动安全回退为空草稿 |

## 安装与运行

环境要求：Node.js 22（CI 使用 Node 22）与 npm；Chrome 114+（侧边栏 API 要求）。

```bash
npm install
npm run build
```

### 方式 A：作为 Chrome 扩展（未打包加载）

1. 执行 `npm run build`，产物位于 `dist/`。
2. 打开 `chrome://extensions`，开启右上角 **开发者模式**。
3. 点击 **加载已解压的扩展程序**，选择 **`dist` 目录**（不是项目根目录）。
4. 将 BugTri 固定到工具栏；打开任意网页并点击 BugTri 图标，侧边栏即会打开。
5. 修改代码后重新执行 `npm run build`，再在 `chrome://extensions` 中点击该扩展的 **重新加载**。

> 为什么选 `dist/`：打包时 `public/manifest.json`、`public/background.js`、`public/icons/*` 会被复制到 `dist/`，`vite build` 结尾的 `scripts/verify-dist.mjs` 会校验 `dist/manifest.json` 的权限与全部引用文件确实存在。

### 方式 B：独立网页预览

```bash
npm run dev        # http://127.0.0.1:5173
# 或构建后预览
npm run preview    # http://127.0.0.1:4173
```

网页模式下无法调用 Chrome 标签页截图：点击「截取当前标签页」会显示友好提示；请使用「上传图片」或「载入示例截图」（内置虚构订单控制台，含可用来练习马赛克的假姓名、邮箱、电话、地址）。

## 使用流程

1. **准备截图**：截取当前标签页、上传本地图片，或载入示例截图。
2. **标注与脱敏**：选择矩形 / 箭头 / 文字 / 马赛克工具在画布上拖动；「选择」工具可点击图形后拖动移动，按 `Delete` / `Backspace` 删除；`Ctrl/Cmd+Z`、`Ctrl/Cmd+Shift+Z`（或 `Ctrl+Y`）撤销重做。导出的 PNG 只包含已提交的标注，不包含选中虚线框，马赛克是真实像素化。
3. **确认环境与表单**：环境字段自动填充且可手动修改；「刷新环境」会重新读取当前标签页/页面并更新时间戳。
4. **逐语言撰写**：顶部界面语言切换（`中文 / EN / 日本語`）会同时切换当前撰写语言；第 3 节的输出语言标签只切换当前语言，不改变界面语言。表单与预览始终针对同一种「当前语言」。
5. **使用短语卡**：搜索或按类别筛选 36 张卡片，点击「标题 / 预期 / 实际 / 备注」即可把当前语言句子追加到对应字段；每张卡都附有易错点提示。
6. **微调并导出**：选择 Jira / Backlog / Redmine / Slack；三语预览标签都可以直接编辑，复制与下载会使用编辑后的文本。

### 编辑与覆盖规则

- 三语内容分别保存在 `report.contents.zh / en / ja`，互不覆盖。
- 直接修改某个语言的预览会生成该语言的「手动编辑」覆盖（标签上出现琥珀色小圆点）；表单编辑或短语卡插入会清除**当前语言**的覆盖，恢复实时生成。
- 切换输出预设会清除全部手动覆盖（覆盖只针对单一预设）。
- 手动覆盖只影响复制/导出的 Markdown 与 JSON 中的 `markdown` 字段；JSON 的结构化字段仍来自表单内容。
- 「重置草稿」会清空三语内容、环境、预览覆盖与输出预设，仅保留当前界面语言。

## 三语字段与输出格式

### 字段名（严格按各语言 QA 习惯）

| 语言 | 标题 | 步骤 | 预期 | 实际 | 频率 | 环境 | 严重程度 | 备注（可选） |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 中文 | 缺陷标题 | 复现步骤 | 预期结果 | 实际结果 | 复现概率 | 环境 | 严重程度 | 备注 |
| English | Summary | Steps to Reproduce | Expected Result | Actual Result | Frequency | Environment | Severity | Notes |
| 日本語 | 不具合概要 | 再現手順 | 期待結果 | 実際結果 | 発生頻度 | 環境 | 重要度 | 備考 |

七个必需分节在所有预设中按上表顺序出现；备注为空时省略备注分节。日语短语卡全部使用简洁的 `です・ます` 体。

### 四种预设的真实差异

| 预设 | 格式 | 具体表现 |
| --- | --- | --- |
| Jira | 结构化 Markdown | `## 缺陷标题` 等 `##` 分节；步骤 `1.` 编号，续行缩进 3 个空格；环境为 `- **操作系统:** ...` 列表 |
| Backlog | 精简 Markdown | `## 缺陷标题` 标题后**紧跟**内容（无空行）；环境每行 `标签: 值` 并以两个空格结尾（Markdown 硬换行），不用项目符号 |
| Redmine | Textile 友好 | `h2. 缺陷标题` 标题；步骤 `# 步骤`；环境 `*操作系统:* 值`；步骤内换行以空格连接，保证一个步骤对应一个 Textile 列表项 |
| Slack | Slack mrkdwn | `*Summary*` 加粗标签；无空行紧凑排版；步骤 `1.` 编号且多行以 ` / ` 连接；环境用 5 条 `•` 摘要（OS/浏览器、语言/时区/视口、URL、页面标题、采集时间）；内容中的 `&` `<` `>` 转义为 `&amp;` `&lt;` `&gt;` |

### 复制、下载与 JSON

- **复制 Markdown**：复制当前预览标签的内容（手动编辑优先）。
- **复制三语全文 / 下载 .md（三语）**：按 `zh → en → ja` 拼接，每段带 `<!-- locale: xx -->` 隐藏标记，段间以 `---` 分隔。
- **下载 .json**：schema 为 `bugtri.report.v1`，包含 `exportedAt`、`preset`、`severity`、`frequency`、`environment` 与 `documents.zh / en / ja`；每个语言文档同时包含结构化字段与原生 `markdown`。JSON 可 `JSON.parse` 往返且不会丢字段。
- 颜色/严重程度/频率的中文、英文、日文标签与预设相关的格式说明都集中在 `src/core/renderer.ts`，便于审阅与扩展。

## 隐私、权限与离线

| 权限 | 用途 |
| --- | --- |
| `activeTab` | 仅在用户点击工具栏图标打开侧边栏后，临时读取当前标签页的 URL、标题、宽高，并调用 `chrome.tabs.captureVisibleTab`。不申请 `tabs`，不申请任何站点权限。 |
| `storage` | 用 `chrome.storage.local` 保存文本草稿（`bugtri.draft.v1`）。独立网页模式退回 `localStorage`，再退回内存。 |
| `sidePanel` | 让 BugTri 显示在 Chrome 侧边栏中。 |

- **未声明**：`host_permissions`、`optional_permissions`、`content_scripts`、`externally_connectable`、`web_accessible_resources`；没有 `<all_urls>`。
- **零外部请求**：不使用远程字体、CDN、分析、崩溃上报或任何 API；`background.js` 只调用 `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`。
- **图片只在内存中**：草稿只保存文本（表单、环境、预览覆盖、预设、语言），**不保存截图**；关闭侧边栏或刷新页面后需要重新载入图片。导出的 PNG 在导出前于离屏画布重新合成，不保存原图到磁盘。
- **无账号、无遥测、无假 API key**；初始示例截图里的人员、邮箱（`.test`）、电话与订单均为虚构演示数据。

## 开发与测试

```bash
npm run dev          # 本地开发服务器（127.0.0.1:5173）
npm run typecheck    # TypeScript 严格检查（tsc --noEmit）
npm test             # Vitest 单次运行（143 个用例）
npm run test:watch   # Vitest 监听模式
npm run build        # 生成图标 → vite build → 校验 dist/manifest.json 与全部引用文件
npm run preview      # 预览 dist（127.0.0.1:4173）
npm run icons        # 仅重新生成本地图标
npm run verify:dist  # 单独运行 dist 完整性校验
```

自动化测试覆盖（4 个文件，共 143 个用例）：

| 测试文件 | 用例数 | 覆盖内容 |
| --- | --- | --- |
| `tests/environment.test.ts` | 25 | Chrome / Edge / Firefox / Safari、Windows / macOS / Linux / iOS / Android UA；空与异常 UA；语言、时区、视口、时间戳归一化；`buildEnvironment` |
| `tests/phrases.test.ts` | 10 | 恰好 36 张卡、6 类 × 6；ID/译文/易错点唯一；三语非空；日语礼貌体；分类元数据 |
| `tests/renderer.test.ts` | 87 | 3 语言 × 4 预设：原生标题、字段顺序、内容隔离、空草稿、备注省略、多行步骤、特殊字符、Slack 转义、文本/JSON 往返、预览覆盖 |
| `tests/storage.test.ts` | 21 | `localStorage` 与 `chrome.storage.local` 的保存/读取/清空、损坏 JSON 与非法结构回退、`chrome → localStorage → memory` 逐级降级 |

项目结构：

```text
BugTri/
├─ public/
│  ├─ manifest.json          # MV3，仅 3 个权限
│  ├─ background.js          # 打开侧边栏行为
│  └─ icons/                 # 本地脚本生成的 SVG + 16/32/48/128 PNG
├─ scripts/
│  ├─ generate-icons.mjs     # 纯 Node + zlib 生成图标
│  └─ verify-dist.mjs        # 权限/引用文件校验
├─ src/
│  ├─ core/                  # 零框架依赖的纯逻辑
│  │  ├─ types.ts            # BugReport / EnvironmentInfo / Annotation / PhraseCard
│  │  ├─ environment.ts      # UA 解析与环境归一化
│  │  ├─ phrases.ts          # 36 张三语短语卡
│  │  ├─ renderer.ts         # Jira / Backlog / Redmine / Slack Markdown + JSON
│  │  ├─ draft.ts            # 草稿工厂与严格校验
│  │  ├─ storage.ts          # 异步存储适配器与降级链
│  │  └─ sampleImage.ts      # Canvas 本地生成演示截图
│  ├─ lib/                   # 标注引擎、扩展 API 封装、剪贴板/下载
│  ├─ components/            # Header / ScreenshotSection / ReportForm / OutputSection
│  ├─ i18n.ts                # 界面三语字典
│  ├─ App.tsx / styles.css   # 状态编排与响应式深浅色主题
│  └─ main.tsx
├─ tests/                    # Vitest 单元测试（Node 环境）
├─ docs/
│  ├─ test-plan.md           # 测试计划 + 手动扩展验收矩阵
│  └─ store-listing-zh-en-ja.md  # 商店文案 + Build-in-Public 发布草稿
├─ .github/workflows/ci.yml  # Node 22：npm ci → typecheck → test → build
├─ index.html
├─ vite.config.ts / vitest.config.ts / tsconfig.json
└─ package.json / package-lock.json
```

## 已知限制（v0.1 MVP）

- **不自动翻译**：三语需分别撰写，BugTri 通过短语卡、易错点与三语预览降低负担，不调用任何翻译服务。
- **截图不持久化**：草稿持久化的是文本；截图与标注历史保存在内存中，关闭/刷新后不保留。
- **`activeTab` 的授权边界**：标签页导航或关闭后授权可能失效；如截图或「刷新环境」失败，请从工具栏 BugTri 图标重新打开侧边栏。浏览器语言与系统时区取自本机运行环境，均可手动修改。
- **视口**：扩展模式取当前标签页的宽高；独立网页模式取预览窗口的 `innerWidth × innerHeight`。
- **马赛克不可逆**：导出 PNG 中的马赛克为真实像素化，无法还原；原图只保留在本次会话内存中。
- **运行环境**：侧边栏需要 Chrome 114+；独立网页模式在现代 Chromium/Firefox/Safari 上可用，但标签页截取仅在已安装扩展中可用。
- **依赖提示**：按规格固定使用 Vite 5 与 Vitest 3；`npm audit` 可能对这两个开发期工具报告已知公告，它们不会进入运行时扩展包。扩展运行时代码只有 React 18 产物与本地文件。

## 文档

- [测试计划与手动扩展验收矩阵](docs/test-plan.md)
- [Chrome Web Store 三语文案与 Build-in-Public 发布草稿](docs/store-listing-zh-en-ja.md)
- [English README](README.en.md) · [日本語 README](README.ja.md)
