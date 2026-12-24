import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createSampleScreenshot } from '../core/sampleImage';
import type { Annotation, AnnotationTool, NormalizedPoint } from '../core/types';
import { fmt, type UiStrings } from '../i18n';
import {
  annotationHistoryReducer,
  clamp,
  clampPoint,
  createAnnotationId,
  EMPTY_ANNOTATION_HISTORY,
  hitTestAnnotations,
  isDrawableAnnotation,
  makeArrowAnnotation,
  makeMosaicAnnotation,
  makeRectAnnotation,
  makeTextAnnotation,
  renderScene,
  translateAnnotation,
} from '../lib/annotations';
import { canvasToBlob, copyPngBlob, downloadBlob } from '../lib/clipboard';
import { canCaptureTab, captureActiveTabScreenshot } from '../lib/extension';
import type { Notify } from '../lib/notify';
import { Icon, type IconName } from './Icon';

interface ScreenshotSectionProps {
  t: UiStrings;
  onNotify: Notify;
}

type ShapeTool = 'rect' | 'arrow' | 'mosaic';

type Interaction =
  | { kind: 'draw'; pointerId: number; start: NormalizedPoint; id: string; tool: ShapeTool }
  | { kind: 'move'; pointerId: number; start: NormalizedPoint; original: Annotation; preview: Annotation };

interface TextDraft {
  x: number;
  y: number;
  value: string;
}

const TOOL_BUTTONS: { tool: AnnotationTool; icon: IconName; labelKey: 'tool.select' | 'tool.rect' | 'tool.arrow' | 'tool.text' | 'tool.mosaic' }[] = [
  { tool: 'select', icon: 'cursor', labelKey: 'tool.select' },
  { tool: 'rect', icon: 'square', labelKey: 'tool.rect' },
  { tool: 'arrow', icon: 'arrow', labelKey: 'tool.arrow' },
  { tool: 'text', icon: 'type', labelKey: 'tool.text' },
  { tool: 'mosaic', icon: 'mosaic', labelKey: 'tool.mosaic' },
];

function loadImageElement(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
    image.src = source;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('FILE_READ_FAILED'));
    };
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.readAsDataURL(file);
  });
}

function buildShape(tool: ShapeTool, start: NormalizedPoint, end: NormalizedPoint, id: string): Annotation {
  switch (tool) {
    case 'rect':
      return makeRectAnnotation(start, end, id);
    case 'arrow':
      return makeArrowAnnotation(start, end, id);
    case 'mosaic':
      return makeMosaicAnnotation(start, end, id);
    default: {
      const exhaustive: never = tool;
      return exhaustive;
    }
  }
}

export function ScreenshotSection({ t, onNotify }: ScreenshotSectionProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState('');
  const [history, dispatch] = useReducer(annotationHistoryReducer, EMPTY_ANNOTATION_HISTORY);
  const [activeTool, setActiveTool] = useState<AnnotationTool>('rect');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Annotation | null>(null);
  const [movePreview, setMovePreview] = useState<Annotation | null>(null);
  const [textDraft, setTextDraft] = useState<TextDraft | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState<'capture' | 'sample' | 'upload' | null>(null);
  const [showWebHint, setShowWebHint] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const interactionRef = useRef<Interaction | null>(null);
  const textDraftRef = useRef<TextDraft | null>(null);
  const presentRef = useRef<Annotation[]>(history.present);
  presentRef.current = history.present;

  const extensionCaptureAvailable = canCaptureTab();
  const textDraftOpen = textDraft !== null;

  const displayAnnotations = useMemo(
    () =>
      movePreview
        ? history.present.map((annotation) => (annotation.id === movePreview.id ? movePreview : annotation))
        : history.present,
    [history.present, movePreview],
  );

  // Render the scene (base image + committed annotations + in-progress shape + selection).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    renderScene(canvas, image, displayAnnotations, {
      draft,
      selectedId: textDraftOpen ? null : selectedId,
    });
  }, [image, displayAnnotations, draft, selectedId, textDraftOpen]);

  useEffect(() => {
    if (!textDraftOpen) return;
    // Focus on the next frame: the browser's default mousedown focus would otherwise
    // steal focus right after the input mounts and immediately blur/close it.
    const frame = window.requestAnimationFrame(() => {
      textInputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [textDraftOpen]);

  const writeTextDraft = useCallback((next: TextDraft | null) => {
    textDraftRef.current = next;
    setTextDraft(next);
  }, []);

  const finishText = useCallback(
    (commit: boolean) => {
      const pending = textDraftRef.current;
      if (!pending) return;
      textDraftRef.current = null;
      setTextDraft(null);

      const value = pending.value.trim();
      if (!commit || !value) return;
      const annotation = makeTextAnnotation({ x: pending.x, y: pending.y }, value);
      dispatch({ type: 'commit', annotations: [...presentRef.current, annotation] });
      setSelectedId(annotation.id);
      setActiveTool('select');
    },
    [],
  );

  const selectTool = useCallback(
    (tool: AnnotationTool) => {
      if (textDraftRef.current) finishText(true);
      setActiveTool(tool);
      if (tool !== 'select') setSelectedId(null);
    },
    [finishText],
  );

  const undo = useCallback(() => {
    if (history.past.length === 0) return;
    if (textDraftRef.current) finishText(true);
    dispatch({ type: 'undo' });
    setSelectedId(null);
    setMovePreview(null);
  }, [finishText, history.past.length]);

  const redo = useCallback(() => {
    if (history.future.length === 0) return;
    dispatch({ type: 'redo' });
    setSelectedId(null);
    setMovePreview(null);
  }, [history.future.length]);

  const resetAnnotationState = useCallback(() => {
    dispatch({ type: 'reset' });
    interactionRef.current = null;
    writeTextDraft(null);
    setSelectedId(null);
    setDraft(null);
    setMovePreview(null);
    setIsDragging(false);
  }, [writeTextDraft]);

  const applyImage = useCallback(
    async (source: string, name: string) => {
      const loaded = await loadImageElement(source);
      resetAnnotationState();
      setImage(loaded);
      setImageName(name);
    },
    [resetAnnotationState],
  );

  const confirmReplace = useCallback((): boolean => {
    if (presentRef.current.length === 0) return true;
    return window.confirm(t['shot.replaceConfirm']);
  }, [t]);

  const handleCapture = useCallback(async () => {
    if (!extensionCaptureAvailable) {
      setShowWebHint(true);
      return;
    }
    if (busy || !confirmReplace()) return;
    setBusy('capture');
    try {
      const dataUrl = await captureActiveTabScreenshot();
      await applyImage(dataUrl, t['shot.captureName']);
      onNotify(t['shot.captureSuccess'], 'success');
    } catch {
      onNotify(t['shot.captureFailed'], 'error');
    } finally {
      setBusy(null);
    }
  }, [applyImage, busy, confirmReplace, extensionCaptureAvailable, onNotify, t]);

  const handleSample = useCallback(async () => {
    if (busy) return;
    if (!confirmReplace()) return;
    setBusy('sample');
    try {
      const dataUrl = createSampleScreenshot();
      await applyImage(dataUrl, t['shot.sampleName']);
    } catch {
      onNotify(t['shot.sampleFailed'], 'error');
    } finally {
      setBusy(null);
    }
  }, [applyImage, busy, confirmReplace, onNotify, t]);

  const handleUploadClick = useCallback(() => {
    if (busy) return;
    fileInputRef.current?.click();
  }, [busy]);

  const handleFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      const file = input.files?.[0];
      input.value = '';
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        onNotify(t['shot.imageLoadFailed'], 'error');
        return;
      }
      if (!confirmReplace()) return;
      setBusy('upload');
      try {
        const dataUrl = await readFileAsDataUrl(file);
        await applyImage(dataUrl, file.name);
      } catch {
        onNotify(t['shot.imageLoadFailed'], 'error');
      } finally {
        setBusy(null);
      }
    },
    [applyImage, confirmReplace, onNotify, t],
  );

  const pointFromEvent = useCallback((event: ReactPointerEvent<HTMLCanvasElement>): NormalizedPoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return clampPoint({
      x: (event.clientX - rect.left) / Math.max(1, rect.width),
      y: (event.clientY - rect.top) / Math.max(1, rect.height),
    });
  }, []);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (!image) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      // Focus the stage so Delete / Ctrl+Z / Ctrl+Y shortcuts work right after clicking a shape.
      stageRef.current?.focus({ preventScroll: true });
      const point = pointFromEvent(event);

      if (activeTool === 'text') {
        // Suppress the compatibility mousedown so it cannot steal focus from the input.
        event.preventDefault();
        if (textDraftRef.current) finishText(true);
        setSelectedId(null);
        writeTextDraft({ x: clamp(point.x, 0.02, 0.48), y: clamp(point.y, 0.04, 0.96), value: '' });
        return;
      }

      if (activeTool === 'select') {
        if (textDraftRef.current) finishText(true);
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        const hit = hitTestAnnotations(ctx, presentRef.current, point);
        if (!hit) {
          setSelectedId(null);
          return;
        }
        setSelectedId(hit.id);
        const interaction: Interaction = {
          kind: 'move',
          pointerId: event.pointerId,
          start: point,
          original: hit,
          preview: hit,
        };
        interactionRef.current = interaction;
        try {
          canvas.setPointerCapture(event.pointerId);
        } catch {
          // Pointer capture is a nicety; drawing still works without it.
        }
        setIsDragging(true);
        return;
      }

      // Shape tools: rect / arrow / mosaic
      const tool: ShapeTool = activeTool;
      const interaction: Interaction = {
        kind: 'draw',
        pointerId: event.pointerId,
        start: point,
        id: createAnnotationId(),
        tool,
      };
      interactionRef.current = interaction;
      setSelectedId(null);
      setDraft(buildShape(tool, point, point, interaction.id));
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failures.
      }
      setIsDragging(true);
    },
    [activeTool, finishText, image, pointFromEvent, writeTextDraft],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const interaction = interactionRef.current;
      if (!interaction || interaction.pointerId !== event.pointerId) return;
      const point = pointFromEvent(event);

      if (interaction.kind === 'draw') {
        setDraft(buildShape(interaction.tool, interaction.start, point, interaction.id));
        return;
      }

      const preview = translateAnnotation(
        interaction.original,
        point.x - interaction.start.x,
        point.y - interaction.start.y,
      );
      interaction.preview = preview;
      setMovePreview(preview);
    },
    [pointFromEvent],
  );

  const finishPointer = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>, commit: boolean) => {
      const interaction = interactionRef.current;
      if (!interaction || interaction.pointerId !== event.pointerId) return;
      interactionRef.current = null;
      setIsDragging(false);

      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore release failures.
      }

      if (interaction.kind === 'draw') {
        setDraft(null);
        if (!commit) return;
        const end = pointFromEvent(event);
        const annotation = buildShape(interaction.tool, interaction.start, end, interaction.id);
        if (isDrawableAnnotation(annotation)) {
          dispatch({ type: 'commit', annotations: [...presentRef.current, annotation] });
        }
        return;
      }

      setMovePreview(null);
      if (!commit) return;
      const preview = interaction.preview;
      if (JSON.stringify(preview) !== JSON.stringify(interaction.original)) {
        dispatch({
          type: 'commit',
          annotations: presentRef.current.map((annotation) =>
            annotation.id === preview.id ? preview : annotation,
          ),
        });
      }
    },
    [pointFromEvent],
  );

  const handleTextChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const current = textDraftRef.current;
      if (!current) return;
      writeTextDraft({ ...current, value: event.target.value });
    },
    [writeTextDraft],
  );

  const handleTextKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        finishText(true);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finishText(false);
      }
    },
    [finishText],
  );

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    dispatch({
      type: 'commit',
      annotations: presentRef.current.filter((annotation) => annotation.id !== selectedId),
    });
    setSelectedId(null);
  }, [selectedId]);

  const handleStageKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = event.key.toLowerCase();
      const modifier = event.ctrlKey || event.metaKey;

      if (modifier && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (modifier && key === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        if (selectedId) deleteSelected();
        return;
      }
      if (event.key === 'Escape') {
        if (textDraftRef.current) finishText(false);
        else setSelectedId(null);
      }
    },
    [deleteSelected, finishText, redo, selectedId, undo],
  );

  const handleClear = useCallback(() => {
    if (presentRef.current.length === 0) return;
    if (!window.confirm(t['shot.clearConfirm'])) return;
    if (textDraftRef.current) finishText(false);
    dispatch({ type: 'commit', annotations: [] });
    setSelectedId(null);
    setMovePreview(null);
  }, [finishText, t]);

  /**
   * Render a clean export frame off-screen: committed annotations only, never
   * selection handles or in-progress previews. A pending text label is committed
   * first and two frames are awaited so presentRef includes it.
   */
  const renderExportBlob = useCallback(async (): Promise<Blob | null> => {
    if (!image) return null;
    if (textDraftRef.current) finishText(true);
    await new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
    });
    const exportCanvas = document.createElement('canvas');
    renderScene(exportCanvas, image, presentRef.current);
    return canvasToBlob(exportCanvas);
  }, [finishText, image]);

  const handleCopyPng = useCallback(async () => {
    try {
      const blob = await renderExportBlob();
      if (!blob) return;
      const copied = await copyPngBlob(blob);
      onNotify(copied ? t['shot.copiedPng'] : t['shot.copyPngFailed'], copied ? 'success' : 'error');
    } catch {
      onNotify(t['shot.copyPngFailed'], 'error');
    }
  }, [onNotify, renderExportBlob, t]);

  const handleDownloadPng = useCallback(async () => {
    try {
      const blob = await renderExportBlob();
      if (!blob) return;
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      downloadBlob(blob, `bugtri-screenshot-${stamp}.png`);
      onNotify(t['shot.downloadedPng'], 'success');
    } catch {
      onNotify(t['shot.downloadPngFailed'], 'error');
    }
  }, [onNotify, renderExportBlob, t]);

  const hint = t[`hint.${activeTool}` as const];
  const annotationCount = history.present.length;
  const textStyle = textDraft
    ? { left: `${textDraft.x * 100}%`, top: `${textDraft.y * 100}%` }
    : undefined;

  return (
    <section className="card section-card" aria-labelledby="screenshot-heading">
      <div className="section-heading">
        <span className="section-num" aria-hidden="true">01</span>
        <div>
          <h2 id="screenshot-heading">{t['section.screenshot.title']}</h2>
          <p>{t['section.screenshot.desc']}</p>
        </div>
      </div>

      <div className="shot-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleCapture}
          disabled={busy !== null}
          title={extensionCaptureAvailable ? undefined : t['shot.webHint']}
        >
          {busy === 'capture' ? <span className="spinner" aria-hidden="true" /> : <Icon name="camera" size={16} />}
          <span>{t['shot.capture']}</span>
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleUploadClick} disabled={busy !== null}>
          {busy === 'upload' ? <span className="spinner" aria-hidden="true" /> : <Icon name="upload" size={16} />}
          <span>{t['shot.upload']}</span>
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleSample} disabled={busy !== null}>
          {busy === 'sample' ? <span className="spinner" aria-hidden="true" /> : <Icon name="image" size={16} />}
          <span>{t['shot.sample']}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={handleFileChange}
        />
      </div>

      {showWebHint && !extensionCaptureAvailable && (
        <div className="inline-note info-note" role="note">
          <Icon name="camera" size={15} />
          <span>{t['shot.webHint']}</span>
          <button
            type="button"
            className="icon-button note-close"
            aria-label={t['shot.dismissHint']}
            onClick={() => setShowWebHint(false)}
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      {image ? (
        <>
          <div className="canvas-toolbar">
            <div className="tool-group" role="toolbar" aria-label={t['tool.groupDraw']}>
              {TOOL_BUTTONS.map((item) => (
                <button
                  key={item.tool}
                  type="button"
                  className={`tool-button${activeTool === item.tool ? ' is-active' : ''}`}
                  aria-pressed={activeTool === item.tool}
                  title={t[`hint.${item.tool}` as const]}
                  onClick={() => selectTool(item.tool)}
                >
                  <Icon name={item.icon} size={15} />
                  <span>{t[item.labelKey]}</span>
                </button>
              ))}
            </div>

            <div className="tool-group history-group" role="group" aria-label={t['tool.groupHistory']}>
              <button
                type="button"
                className="tool-button"
                onClick={undo}
                disabled={history.past.length === 0}
                title={t['tool.undo']}
                aria-label={t['tool.undo']}
              >
                <Icon name="undo" size={15} />
                <span>{t['tool.undo']}</span>
              </button>
              <button
                type="button"
                className="tool-button"
                onClick={redo}
                disabled={history.future.length === 0}
                title={t['tool.redo']}
                aria-label={t['tool.redo']}
              >
                <Icon name="redo" size={15} />
                <span>{t['tool.redo']}</span>
              </button>
              <button
                type="button"
                className="tool-button danger-hover"
                onClick={handleClear}
                disabled={annotationCount === 0}
                title={t['tool.clear']}
                aria-label={t['tool.clear']}
              >
                <Icon name="trash" size={15} />
                <span>{t['tool.clear']}</span>
              </button>
              <span className="toolbar-divider" aria-hidden="true" />
              <button
                type="button"
                className="tool-button"
                onClick={handleCopyPng}
                title={t['tool.copyPng']}
                aria-label={t['tool.copyPng']}
              >
                <Icon name="copy" size={15} />
                <span>{t['tool.copyPng']}</span>
              </button>
              <button
                type="button"
                className="tool-button"
                onClick={handleDownloadPng}
                title={t['tool.downloadPng']}
                aria-label={t['tool.downloadPng']}
              >
                <Icon name="download" size={15} />
                <span>{t['tool.downloadPng']}</span>
              </button>
            </div>
          </div>

          <div className="canvas-hint-row">
            <p className="canvas-hint">
              <Icon name="alert" size={13} />
              <span>{hint}</span>
            </p>
            <span className="annotation-count">{fmt(t['shot.annotationCount'], { count: annotationCount })}</span>
          </div>

          <div
            ref={stageRef}
            className={`canvas-stage tool-${activeTool}${isDragging ? ' is-dragging' : ''}`}
            tabIndex={0}
            onKeyDown={handleStageKeyDown}
            aria-label={t['shot.canvasLabel']}
          >
            <canvas
              ref={canvasRef}
              className={`annotator-canvas${activeTool === 'select' ? (isDragging ? ' cursor-grabbing' : ' cursor-select') : activeTool === 'text' ? ' cursor-text' : ' cursor-crosshair'}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={(event) => finishPointer(event, true)}
              onPointerCancel={(event) => finishPointer(event, false)}
              aria-label={t['shot.canvasLabel']}
            />
            {textDraft && (
              <input
                ref={textInputRef}
                type="text"
                className="text-label-input"
                style={textStyle}
                value={textDraft.value}
                onChange={handleTextChange}
                onKeyDown={handleTextKeyDown}
                onBlur={() => finishText(true)}
                placeholder={t['shot.textPlaceholder']}
                aria-label={t['shot.textInputLabel']}
                autoComplete="off"
                spellCheck={false}
              />
            )}
          </div>

          <div className="canvas-meta">
            <span className="image-name" title={imageName}>
              {imageName} · {image.naturalWidth} × {image.naturalHeight}px
            </span>
            <span className="canvas-privacy">
              <Icon name="shield" size={13} />
              {t['shot.originalRemains']}
            </span>
          </div>
        </>
      ) : (
        <div className="shot-empty">
          <div className="shot-empty-icon" aria-hidden="true">
            <Icon name="image" size={30} />
          </div>
          <h3>{t['shot.emptyTitle']}</h3>
          <p>{t['shot.emptyDesc']}</p>
        </div>
      )}
    </section>
  );
}
