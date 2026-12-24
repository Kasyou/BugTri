import type { Locale, OutputPreset } from './core/types';

/**
 * UI chrome translations (zh / en / ja). Report content itself is authored by
 * the user per language and lives in BugReport.contents, not here.
 */

export const LANGUAGE_NAMES: Record<Locale, string> = {
  zh: '中文',
  en: 'English',
  ja: '日本語',
};

export const LOCALE_HTML_LANG: Record<Locale, string> = {
  zh: 'zh-CN',
  en: 'en',
  ja: 'ja',
};

export const PRESET_NAMES: Record<OutputPreset, string> = {
  jira: 'Jira',
  backlog: 'Backlog',
  redmine: 'Redmine',
  slack: 'Slack',
};

export const CONTENT_PLACEHOLDERS: Record<
  Locale,
  { title: string; step: string; expected: string; actual: string; notes: string }
> = {
  zh: {
    title: '例如：点击「保存」按钮后页面无响应',
    step: '打开订单列表，选择任意订单并点击「保存」',
    expected: '例如：订单保存成功，并提示「已保存」',
    actual: '例如：按钮无响应，页面没有任何提示',
    notes: '补充信息、日志或临时规避方法（可选）',
  },
  en: {
    title: 'e.g. Clicking "Save" produces no response',
    step: 'Open the order list, select any order and click "Save"',
    expected: 'e.g. The order is saved and a success message appears',
    actual: 'e.g. The button does nothing and no message appears',
    notes: 'Additional context, logs or workaround (optional)',
  },
  ja: {
    title: '例：「保存」ボタンをクリックしても反応がない',
    step: '注文一覧を開き、任意の注文を選択して「保存」をクリックする',
    expected: '例：注文が保存され、「保存しました」と表示される',
    actual: '例：ボタンが反応せず、何も表示されない',
    notes: '補足情報、ログ、回避策など（任意）',
  },
};

const en = {
  'app.tagline': 'Trilingual QA Bug Report Card',
  'app.loading': 'Loading local draft…',
  'app.offlineBadge': '100% local · zero network requests',

  'header.uiLanguage': 'Interface language',
  'header.reset': 'Reset draft',
  'header.resetConfirm': 'Clear the current draft? This cannot be undone.',
  'header.resetDone': 'Draft cleared',

  'save.idle': 'Auto-save on',
  'save.saving': 'Saving…',
  'save.saved': 'Saved {time}',
  'save.error': 'Save failed',
  'save.cleared': 'Draft cleared',
  'save.backend.chrome': 'chrome.storage.local',
  'save.backend.localStorage': 'localStorage',
  'save.backend.memory': 'Memory (this session only)',
  'save.title': 'Storage: {backend}',

  'contentLocale.badge': 'Editing: {language}',

  'section.screenshot.title': 'Screenshot & annotation',
  'section.screenshot.desc':
    'Capture the current tab or upload an image. Frame the issue with rectangles, arrows and labels, then mosaic any PII before sharing.',
  'section.form.title': 'Environment & bug details',
  'section.form.desc':
    'Environment fields are captured automatically and stay editable. Form content is saved per language — switch the output language in section 3 to author each version.',
  'section.output.title': 'QA phrase cards & trilingual output',
  'section.output.desc':
    'Use 36 trilingual QA phrases, pick a target format, fine-tune each editable preview, then copy or export.',

  'shot.capture': 'Capture current tab',
  'shot.upload': 'Upload image',
  'shot.sample': 'Load sample screenshot',
  'shot.webHint':
    'Tab capture works only in the installed Chrome extension. In web preview, use Upload image or Load sample screenshot.',
  'shot.captureFailed':
    'Could not capture the current tab. Open the side panel from the toolbar icon and try again.',
  'shot.captureSuccess': 'Visible tab captured',
  'shot.imageLoadFailed': 'Could not load that image. Try another file.',
  'shot.sampleFailed': 'Could not generate the sample screenshot.',
  'shot.replaceConfirm': 'Loading a new image clears the current annotations. Continue?',
  'shot.emptyTitle': 'No screenshot yet',
  'shot.emptyDesc':
    'Capture the current tab, upload a local image, or load the built-in sample to start annotating. Images are processed in memory on this machine only.',
  'shot.sampleName': 'Sample screenshot · Order Console',
  'shot.captureName': 'current-tab.png',
  'shot.uploadName': 'uploaded-image',
  'shot.textPlaceholder': 'Label text…',
  'shot.textInputLabel': 'Annotation label',
  'shot.clearConfirm': 'Clear all annotations? You can still restore them with Undo.',
  'shot.copiedPng': 'PNG copied to clipboard',
  'shot.copyPngFailed': 'Could not copy the PNG. Use Download PNG instead.',
  'shot.downloadedPng': 'PNG downloaded',
  'shot.downloadPngFailed': 'Could not download the PNG. Please try again.',
  'shot.annotationCount': '{count} annotations',
  'shot.canvasLabel': 'Screenshot annotation canvas',
  'shot.dismissHint': 'Dismiss hint',
  'shot.originalRemains':
    'Original image plus annotations are rendered locally. Mosaic is applied as real pixelation in the exported PNG.',

  'tool.groupDraw': 'Annotation tools',
  'tool.groupHistory': 'History & export',
  'tool.select': 'Select',
  'tool.rect': 'Rectangle',
  'tool.arrow': 'Arrow',
  'tool.text': 'Text',
  'tool.mosaic': 'Mosaic',
  'tool.undo': 'Undo',
  'tool.redo': 'Redo',
  'tool.clear': 'Clear',
  'tool.copyPng': 'Copy PNG',
  'tool.downloadPng': 'Download PNG',

  'hint.select': 'Click a shape to select it, drag to move it, and press Delete or Backspace to remove it.',
  'hint.rect': 'Click and drag to frame the problem area.',
  'hint.arrow': 'Drag from the start point to the target to point at the issue.',
  'hint.text': 'Click anywhere on the image, type a label and press Enter to confirm.',
  'hint.mosaic':
    'Drag over names, emails, phone numbers or tokens. The exported PNG is genuinely pixelated and cannot be reversed.',

  'form.editingIn': 'Writing the {language} version',
  'form.titleLabel': 'Summary',
  'form.severity': 'Severity',
  'form.frequency': 'Frequency',
  'form.steps': 'Steps to reproduce',
  'form.stepLabel': 'Step {n}',
  'form.addStep': 'Add step',
  'form.moveUp': 'Move step up',
  'form.moveDown': 'Move step down',
  'form.removeStep': 'Remove step',
  'form.expected': 'Expected result',
  'form.actual': 'Actual result',
  'form.notes': 'Notes',
  'form.optional': 'Optional',
  'form.envTitle': 'Environment',
  'form.refreshEnv': 'Refresh env',
  'form.envRefreshed': 'Environment refreshed',
  'form.envRefreshFailed': 'Could not read the active tab. Existing environment values were kept.',
  'form.envHint':
    'In the extension, URL, title and viewport come from the active tab; browser language and system time zone come from this machine. Everything is editable.',

  'env.url': 'URL',
  'env.pageTitle': 'Page title',
  'env.os': 'OS',
  'env.browser': 'Browser',
  'env.language': 'Language',
  'env.timezone': 'Time zone',
  'env.viewport': 'Viewport',
  'env.timestamp': 'Captured (ISO)',

  'output.presetLabel': 'Output preset',
  'output.preset.jira': 'Jira · Markdown sections + environment bullets',
  'output.preset.backlog': 'Backlog · compact Markdown headings + one-line environment rows',
  'output.preset.redmine': 'Redmine · Textile-friendly (h2. headings / # steps)',
  'output.preset.slack': 'Slack · bold labels + compact bullets (mrkdwn)',
  'output.previewTitle': 'Live preview',
  'output.editing': 'Editable preview',
  'output.manualBadge': 'Manually edited',
  'output.resetAuto': 'Reset to auto',
  'output.autoReset': 'Restored auto-generated output',
  'output.copyMarkdown': 'Copy Markdown',
  'output.copyAll': 'Copy all 3 languages',
  'output.downloadMd': 'Download .md (all 3)',
  'output.downloadJson': 'Download .json',
  'output.copied': 'Copied the current language preview',
  'output.copiedAll': 'Copied all 3 languages',
  'output.copyFailed': 'Copy failed. Select the preview text and copy it manually.',
  'output.downloadedMd': 'Downloaded combined Markdown',
  'output.downloadedJson': 'Downloaded JSON',
  'output.downloadFailed': 'Download failed. Please try again.',
  'output.charCount': '{count} characters',
  'output.editHint':
    'The preview is editable — manual edits affect copy/export for this language without changing the form.',
  'output.tabsLabel': 'Output language',

  'phrases.title': 'QA phrase cards',
  'phrases.desc':
    '36 trilingual QA & tech-support sentences. Filter or search, then insert into the current language’s Summary, Expected, Actual or Notes with one click.',
  'phrases.count': '{count} cards',
  'phrases.search': 'Search phrase cards',
  'phrases.searchPlaceholder': 'Search ZH / EN / JA text or pitfalls…',
  'phrases.all': 'All',
  'phrases.pitfall': 'Pitfall',
  'phrases.insertInto': 'Insert into {language}:',
  'phrases.insertTitle': 'Summary',
  'phrases.insertExpected': 'Expected',
  'phrases.insertActual': 'Actual',
  'phrases.insertNotes': 'Notes',
  'phrases.inserted': 'Inserted into {field}',
  'phrases.insertedTo': 'Inserted into {language} · {field}',
  'phrases.noResults': 'No matching phrase cards',
  'phrases.noResultsHint': 'Try another keyword or switch back to All categories.',
  'phrases.clearFilters': 'Clear filters',

  'footer.local': '100% local · no account · no telemetry · no external requests',
  'footer.permissions': 'Minimal permissions: activeTab · storage · sidePanel (no <all_urls>)',
} as const;

export type UiStringKey = keyof typeof en;
export type UiStrings = { [K in UiStringKey]: string };

const zh: UiStrings = {
  'app.tagline': '三语 QA 缺陷报告卡',
  'app.loading': '正在读取本地草稿…',
  'app.offlineBadge': '100% 本地 · 零网络请求',

  'header.uiLanguage': '界面语言',
  'header.reset': '重置草稿',
  'header.resetConfirm': '确定要清空当前草稿吗？此操作无法撤销。',
  'header.resetDone': '草稿已清空',

  'save.idle': '草稿自动保存',
  'save.saving': '保存中…',
  'save.saved': '已保存 {time}',
  'save.error': '保存失败',
  'save.cleared': '草稿已清空',
  'save.backend.chrome': 'chrome.storage.local',
  'save.backend.localStorage': 'localStorage',
  'save.backend.memory': '内存（仅当前会话）',
  'save.title': '存储位置：{backend}',

  'contentLocale.badge': '正在编辑：{language}',

  'section.screenshot.title': '截图与标注',
  'section.screenshot.desc':
    '截取当前标签页或上传图片，用矩形、箭头和文字说明问题，并在分享前用马赛克遮挡个人信息。',
  'section.form.title': '环境信息与缺陷表单',
  'section.form.desc':
    '环境信息自动采集且均可编辑；表单内容按语言分别保存，切换第 3 节的输出语言即可分别撰写三语版本。',
  'section.output.title': 'QA 短语卡与三语输出',
  'section.output.desc':
    '使用 36 张三语 QA 短语卡，选择目标平台格式，直接微调每份可编辑预览，然后复制或导出。',

  'shot.capture': '截取当前标签页',
  'shot.upload': '上传图片',
  'shot.sample': '载入示例截图',
  'shot.webHint':
    '独立网页模式无法截取标签页：请使用「上传图片」或「载入示例截图」。安装 Chrome 扩展后即可一键截取当前标签页。',
  'shot.captureFailed': '无法截取当前标签页。请确认已通过工具栏图标打开侧边栏，然后重试。',
  'shot.captureSuccess': '已截取当前标签页',
  'shot.imageLoadFailed': '图片加载失败，请换一张图片重试。',
  'shot.sampleFailed': '无法生成示例截图。',
  'shot.replaceConfirm': '载入新图片会清空当前标注，是否继续？',
  'shot.emptyTitle': '还没有截图',
  'shot.emptyDesc':
    '截取当前标签页、上传本地图片，或载入内置示例截图开始标注。图片只在本机内存中处理。',
  'shot.sampleName': '示例截图 · Order Console',
  'shot.captureName': 'current-tab.png',
  'shot.uploadName': 'uploaded-image',
  'shot.textPlaceholder': '输入标注文字…',
  'shot.textInputLabel': '标注文字',
  'shot.clearConfirm': '清空所有标注？之后仍可用「撤销」恢复。',
  'shot.copiedPng': 'PNG 已复制到剪贴板',
  'shot.copyPngFailed': '无法复制 PNG，请改用「下载 PNG」。',
  'shot.downloadedPng': 'PNG 已下载',
  'shot.downloadPngFailed': '下载 PNG 失败，请重试。',
  'shot.annotationCount': '{count} 个标注',
  'shot.canvasLabel': '截图标注画布',
  'shot.dismissHint': '关闭提示',
  'shot.originalRemains':
    '原图与标注在本地实时合成；导出的 PNG 中马赛克是真实像素化，无法还原。',

  'tool.groupDraw': '标注工具',
  'tool.groupHistory': '历史与导出',
  'tool.select': '选择',
  'tool.rect': '矩形',
  'tool.arrow': '箭头',
  'tool.text': '文字',
  'tool.mosaic': '马赛克',
  'tool.undo': '撤销',
  'tool.redo': '重做',
  'tool.clear': '清空',
  'tool.copyPng': '复制 PNG',
  'tool.downloadPng': '下载 PNG',

  'hint.select': '点击图形选中，拖动可移动；按 Delete 或 Backspace 删除。',
  'hint.rect': '按住并拖动，框出出现问题的区域。',
  'hint.arrow': '从起点拖向目标，箭头会指向问题位置。',
  'hint.text': '点击图片任意位置，输入文字后按 Enter 确认。',
  'hint.mosaic': '框选姓名、邮箱、电话、令牌等敏感信息；导出的 PNG 会被真实像素化，无法还原。',

  'form.editingIn': '正在撰写 {language} 版本',
  'form.titleLabel': '缺陷标题',
  'form.severity': '严重程度',
  'form.frequency': '复现概率',
  'form.steps': '复现步骤',
  'form.stepLabel': '步骤 {n}',
  'form.addStep': '添加步骤',
  'form.moveUp': '上移步骤',
  'form.moveDown': '下移步骤',
  'form.removeStep': '删除步骤',
  'form.expected': '预期结果',
  'form.actual': '实际结果',
  'form.notes': '备注',
  'form.optional': '可选',
  'form.envTitle': '环境信息',
  'form.refreshEnv': '刷新环境',
  'form.envRefreshed': '已刷新环境信息',
  'form.envRefreshFailed': '无法读取当前标签页，已保留现有环境信息。',
  'form.envHint':
    '扩展模式下从当前标签页读取 URL、标题和视口；浏览器语言与系统时区来自本机环境，均可手动修改。',

  'env.url': 'URL',
  'env.pageTitle': '页面标题',
  'env.os': '操作系统',
  'env.browser': '浏览器',
  'env.language': '语言',
  'env.timezone': '时区',
  'env.viewport': '视口',
  'env.timestamp': '采集时间 (ISO)',

  'output.presetLabel': '输出格式',
  'output.preset.jira': 'Jira · Markdown 分节 + 环境列表',
  'output.preset.backlog': 'Backlog · 精简 Markdown 分节 + 单行环境信息',
  'output.preset.redmine': 'Redmine · Textile 友好（h2. 标题 / # 步骤）',
  'output.preset.slack': 'Slack · 加粗标题 + 紧凑项目符号（mrkdwn）',
  'output.previewTitle': '实时预览',
  'output.editing': '可编辑预览',
  'output.manualBadge': '已手动编辑',
  'output.resetAuto': '恢复自动生成',
  'output.autoReset': '已恢复自动生成',
  'output.copyMarkdown': '复制 Markdown',
  'output.copyAll': '复制三语全文',
  'output.downloadMd': '下载 .md（三语）',
  'output.downloadJson': '下载 .json',
  'output.copied': '已复制当前语言预览',
  'output.copiedAll': '已复制三语全文',
  'output.copyFailed': '复制失败，请手动选择预览内容复制。',
  'output.downloadedMd': '已下载三语 Markdown',
  'output.downloadedJson': '已下载 JSON',
  'output.downloadFailed': '下载失败，请重试。',
  'output.charCount': '{count} 字符',
  'output.editHint': '预览区可直接修改；手动修改只影响当前语言的复制与导出，不改动左侧表单。',
  'output.tabsLabel': '输出语言',

  'phrases.title': 'QA 短语卡',
  'phrases.desc':
    '36 张三语 QA 与技术支持常用句。按类别筛选或搜索，一键插入当前语言的标题、预期、实际或备注。',
  'phrases.count': '共 {count} 张',
  'phrases.search': '搜索短语卡',
  'phrases.searchPlaceholder': '搜索中 / EN / 日本語，或搜索易错点…',
  'phrases.all': '全部',
  'phrases.pitfall': '易错点',
  'phrases.insertInto': '插入到「{language}」的：',
  'phrases.insertTitle': '标题',
  'phrases.insertExpected': '预期',
  'phrases.insertActual': '实际',
  'phrases.insertNotes': '备注',
  'phrases.inserted': '已插入到「{field}」',
  'phrases.insertedTo': '已插入「{language}」的{field}',
  'phrases.noResults': '没有匹配的短语卡',
  'phrases.noResultsHint': '试试其他关键词，或切换到「全部」类别。',
  'phrases.clearFilters': '清除筛选',

  'footer.local': '100% 本地运行 · 无账号 · 无遥测 · 无外部请求',
  'footer.permissions': '最小权限：activeTab · storage · sidePanel（无 <all_urls>）',
};

const ja: UiStrings = {
  'app.tagline': '3言語 QA 不具合レポートカード',
  'app.loading': 'ローカルの下書きを読み込み中…',
  'app.offlineBadge': '100% ローカル・外部通信なし',

  'header.uiLanguage': '表示言語',
  'header.reset': '下書きをリセット',
  'header.resetConfirm': '現在の下書きを破棄しますか？この操作は元に戻せません。',
  'header.resetDone': '下書きを削除しました',

  'save.idle': '自動保存オン',
  'save.saving': '保存中…',
  'save.saved': '保存済み {time}',
  'save.error': '保存に失敗しました',
  'save.cleared': '下書きを削除しました',
  'save.backend.chrome': 'chrome.storage.local',
  'save.backend.localStorage': 'localStorage',
  'save.backend.memory': 'メモリ（このセッションのみ）',
  'save.title': '保存先：{backend}',

  'contentLocale.badge': '編集中：{language}',

  'section.screenshot.title': 'スクリーンショットと注釈',
  'section.screenshot.desc':
    '現在のタブをキャプチャするか画像をアップロードし、矩形・矢印・テキストで不具合を指摘して、共有前に個人情報をモザイクで隠します。',
  'section.form.title': '環境情報と不具合の入力',
  'section.form.desc':
    '環境情報は自動取得され、すべて編集できます。入力内容は言語ごとに保存されます。セクション 3 の出力言語を切り替えて、3 言語を書き分けてください。',
  'section.output.title': 'QA フレーズカードと3言語の出力',
  'section.output.desc':
    '3言語の QA フレーズ 36 選を使い、出力先の形式を選び、編集可能なプレビューを微調整してからコピーまたは書き出しできます。',

  'shot.capture': '現在のタブをキャプチャ',
  'shot.upload': '画像をアップロード',
  'shot.sample': 'サンプル画像を読み込む',
  'shot.webHint':
    'タブのキャプチャは Chrome 拡張機能でのみ利用できます。Web プレビューでは「画像をアップロード」または「サンプル画像を読み込む」をご利用ください。',
  'shot.captureFailed':
    '現在のタブをキャプチャできませんでした。ツールバーのアイコンからサイドパネルを開いて再試行してください。',
  'shot.captureSuccess': '現在のタブをキャプチャしました',
  'shot.imageLoadFailed': '画像を読み込めませんでした。別のファイルをお試しください。',
  'shot.sampleFailed': 'サンプル画像を生成できませんでした。',
  'shot.replaceConfirm': '新しい画像を読み込むと現在の注釈が消えます。続けますか？',
  'shot.emptyTitle': 'スクリーンショットがありません',
  'shot.emptyDesc':
    '現在のタブをキャプチャするか、ローカル画像または内蔵サンプルを読み込んでください。画像はこの端末のメモリ内だけで処理されます。',
  'shot.sampleName': 'サンプル画像 · Order Console',
  'shot.captureName': 'current-tab.png',
  'shot.uploadName': 'uploaded-image',
  'shot.textPlaceholder': 'ラベルのテキスト…',
  'shot.textInputLabel': '注釈テキスト',
  'shot.clearConfirm': 'すべての注釈を消去しますか？「元に戻す」で復元できます。',
  'shot.copiedPng': 'PNG をクリップボードにコピーしました',
  'shot.copyPngFailed': 'PNG をコピーできませんでした。「PNG をダウンロード」をご利用ください。',
  'shot.downloadedPng': 'PNG をダウンロードしました',
  'shot.downloadPngFailed': 'PNG をダウンロードできませんでした。再試行してください。',
  'shot.annotationCount': '注釈 {count} 件',
  'shot.canvasLabel': 'スクリーンショット注釈キャンバス',
  'shot.dismissHint': 'ヒントを閉じる',
  'shot.originalRemains':
    '元画像と注釈はローカルで合成されます。書き出した PNG のモザイクは実際にピクセル化され、元に戻せません。',

  'tool.groupDraw': '注釈ツール',
  'tool.groupHistory': '履歴と書き出し',
  'tool.select': '選択',
  'tool.rect': '矩形',
  'tool.arrow': '矢印',
  'tool.text': 'テキスト',
  'tool.mosaic': 'モザイク',
  'tool.undo': '元に戻す',
  'tool.redo': 'やり直す',
  'tool.clear': 'クリア',
  'tool.copyPng': 'PNG をコピー',
  'tool.downloadPng': 'PNG をダウンロード',

  'hint.select':
    '図形をクリックして選択し、ドラッグで移動、Delete または Backspace で削除できます。',
  'hint.rect': 'ドラッグして不具合のある範囲を囲みます。',
  'hint.arrow': '始点から対象へドラッグすると、不具合の位置を指し示せます。',
  'hint.text': '画像上の任意の位置をクリックし、テキストを入力して Enter で確定します。',
  'hint.mosaic':
    '氏名・メール・電話番号・トークンなどを囲みます。書き出した PNG は実際にピクセル化され、元に戻せません。',

  'form.editingIn': '{language} 版を入力中',
  'form.titleLabel': '不具合概要',
  'form.severity': '重要度',
  'form.frequency': '発生頻度',
  'form.steps': '再現手順',
  'form.stepLabel': '手順 {n}',
  'form.addStep': '手順を追加',
  'form.moveUp': '手順を上へ移動',
  'form.moveDown': '手順を下へ移動',
  'form.removeStep': '手順を削除',
  'form.expected': '期待結果',
  'form.actual': '実際結果',
  'form.notes': '備考',
  'form.optional': '任意',
  'form.envTitle': '環境情報',
  'form.refreshEnv': '環境情報を更新',
  'form.envRefreshed': '環境情報を更新しました',
  'form.envRefreshFailed': '現在のタブを読み取れませんでした。既存の環境情報を保持します。',
  'form.envHint':
    '拡張機能では URL・タイトル・ビューポートを現在のタブから取得し、言語とタイムゾーンは端末の設定を使用します。すべて手動で編集できます。',

  'env.url': 'URL',
  'env.pageTitle': 'ページタイトル',
  'env.os': 'OS',
  'env.browser': 'ブラウザ',
  'env.language': '言語',
  'env.timezone': 'タイムゾーン',
  'env.viewport': 'ビューポート',
  'env.timestamp': '取得日時 (ISO)',

  'output.presetLabel': '出力形式',
  'output.preset.jira': 'Jira · Markdown 見出し＋環境リスト',
  'output.preset.backlog': 'Backlog · 簡潔な Markdown 見出し＋1 行の環境情報',
  'output.preset.redmine': 'Redmine · Textile 向け（h2. 見出し / # 手順）',
  'output.preset.slack': 'Slack · 太字ラベル＋箇条書き（mrkdwn）',
  'output.previewTitle': 'ライブプレビュー',
  'output.editing': '編集可能なプレビュー',
  'output.manualBadge': '手動編集済み',
  'output.resetAuto': '自動生成に戻す',
  'output.autoReset': '自動生成に戻しました',
  'output.copyMarkdown': 'Markdown をコピー',
  'output.copyAll': '3 言語をまとめてコピー',
  'output.downloadMd': '.md をダウンロード（3 言語）',
  'output.downloadJson': '.json をダウンロード',
  'output.copied': '現在の言語のプレビューをコピーしました',
  'output.copiedAll': '3 言語をまとめてコピーしました',
  'output.copyFailed': 'コピーに失敗しました。プレビュー内のテキストを選択して手動でコピーしてください。',
  'output.downloadedMd': '3 言語の Markdown をダウンロードしました',
  'output.downloadedJson': 'JSON をダウンロードしました',
  'output.downloadFailed': 'ダウンロードに失敗しました。再試行してください。',
  'output.charCount': '{count} 文字',
  'output.editHint':
    'プレビューは直接編集できます。手動編集はこの言語のコピー・書き出しにのみ反映され、入力フォームは変更されません。',
  'output.tabsLabel': '出力言語',

  'phrases.title': 'QA フレーズカード',
  'phrases.desc':
    'QA・テクニカルサポート向けの3言語フレーズ 36 選。カテゴリや検索で絞り込み、現在の言語の概要・期待結果・実際結果・備考へワンクリックで挿入できます。',
  'phrases.count': '全 {count} 件',
  'phrases.search': 'フレーズカードを検索',
  'phrases.searchPlaceholder': '中文・EN・日本語・注意点で検索…',
  'phrases.all': 'すべて',
  'phrases.pitfall': '注意点',
  'phrases.insertInto': '「{language}」へ挿入：',
  'phrases.insertTitle': '概要',
  'phrases.insertExpected': '期待',
  'phrases.insertActual': '実際',
  'phrases.insertNotes': '備考',
  'phrases.inserted': '「{field}」に挿入しました',
  'phrases.insertedTo': '{language} の「{field}」に挿入しました',
  'phrases.noResults': '一致するフレーズカードがありません',
  'phrases.noResultsHint': '別のキーワードを試すか、「すべて」に切り替えてください。',
  'phrases.clearFilters': '絞り込みを解除',

  'footer.local': '100% ローカル・アカウント不要・テレメトリなし・外部通信なし',
  'footer.permissions': '最小権限：activeTab · storage · sidePanel（<all_urls> なし）',
};

export const UI_STRINGS: Record<Locale, UiStrings> = { zh, en, ja };

/** Replace `{name}` placeholders in a UI string. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  );
}

/** Pick the initial UI language from the browser, defaulting to English. */
export function detectInitialLocale(): Locale {
  try {
    if (typeof navigator !== 'undefined') {
      const candidates = [navigator.language, ...(navigator.languages ?? [])];
      for (const raw of candidates) {
        const language = (raw ?? '').toLowerCase();
        if (language.startsWith('zh')) return 'zh';
        if (language.startsWith('ja')) return 'ja';
        if (language.startsWith('en')) return 'en';
      }
    }
  } catch {
    // Ignore and use the default.
  }
  return 'en';
}
