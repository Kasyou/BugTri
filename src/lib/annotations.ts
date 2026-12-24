import type {
  Annotation,
  ArrowAnnotation,
  MosaicAnnotation,
  NormalizedPoint,
  RectAnnotation,
  TextAnnotation,
} from '../core/types';

/**
 * Canvas 2D annotation engine.
 *
 * Annotations store normalized coordinates (0..1), so the same shape list can
 * be rendered at the image's natural resolution for a crisp, flattened PNG
 * export. Undo/redo works on immutable shape snapshots and the base image is
 * never mutated, which keeps every operation reversible until export.
 */

export const ANNOTATION_FONT = '"Segoe UI", "Yu Gothic UI", "Hiragino Sans", "Microsoft YaHei", system-ui, sans-serif';
export const DEFAULT_TEXT_FONT_SIZE = 0.045;

const COLORS = {
  rect: '#ef4444',
  arrow: '#f59e0b',
  selection: '#22d3ee',
  draftMosaic: '#38bdf8',
  textBackground: 'rgba(15, 23, 42, 0.92)',
  textForeground: '#f8fafc',
} as const;

const MIN_RECT_SIZE = 0.008;
const MIN_ARROW_LENGTH = 0.012;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampPoint(point: NormalizedPoint): NormalizedPoint {
  return { x: clamp(point.x, 0, 1), y: clamp(point.y, 0, 1) };
}

export function createAnnotationId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `ann-${crypto.randomUUID()}`;
    }
  } catch {
    // Ignore and use the fallback below.
  }
  return `ann-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function rectGeometry(start: NormalizedPoint, end: NormalizedPoint): { x: number; y: number; width: number; height: number } {
  const a = clampPoint(start);
  const b = clampPoint(end);
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
  };
}

export function makeRectAnnotation(
  start: NormalizedPoint,
  end: NormalizedPoint,
  id: string = createAnnotationId(),
): RectAnnotation {
  return { id, type: 'rect', ...rectGeometry(start, end) };
}

export function makeMosaicAnnotation(
  start: NormalizedPoint,
  end: NormalizedPoint,
  id: string = createAnnotationId(),
): MosaicAnnotation {
  return { id, type: 'mosaic', ...rectGeometry(start, end) };
}

export function makeArrowAnnotation(
  start: NormalizedPoint,
  end: NormalizedPoint,
  id: string = createAnnotationId(),
): ArrowAnnotation {
  return { id, type: 'arrow', from: clampPoint(start), to: clampPoint(end) };
}

export function makeTextAnnotation(
  point: NormalizedPoint,
  text: string,
  id: string = createAnnotationId(),
): TextAnnotation {
  const position = clampPoint(point);
  return {
    id,
    type: 'text',
    x: position.x,
    y: position.y,
    text: text.trim(),
    fontSize: DEFAULT_TEXT_FONT_SIZE,
  };
}

/** Whether a freshly drawn shape is large enough to be worth keeping. */
export function isDrawableAnnotation(annotation: Annotation): boolean {
  switch (annotation.type) {
    case 'rect':
    case 'mosaic':
      return annotation.width >= MIN_RECT_SIZE && annotation.height >= MIN_RECT_SIZE;
    case 'arrow':
      return Math.hypot(annotation.to.x - annotation.from.x, annotation.to.y - annotation.from.y) >= MIN_ARROW_LENGTH;
    case 'text':
      return annotation.text.trim().length > 0;
    default: {
      const exhaustive: never = annotation;
      return Boolean(exhaustive);
    }
  }
}

/* --------------------------------- Geometry -------------------------------- */

export interface NormalizedBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

function textBox(ctx: CanvasRenderingContext2D, annotation: TextAnnotation) {
  const canvasW = Math.max(1, ctx.canvas.width);
  const canvasH = Math.max(1, ctx.canvas.height);
  const fontPx = Math.max(10, annotation.fontSize * canvasH);
  ctx.save();
  ctx.font = `700 ${fontPx}px ${ANNOTATION_FONT}`;
  const textWidth = ctx.measureText(annotation.text).width;
  ctx.restore();
  const padX = fontPx * 0.55;
  const boxW = textWidth + padX * 2;
  const boxH = fontPx * 1.55;
  return {
    left: annotation.x * canvasW - padX,
    top: annotation.y * canvasH - boxH / 2,
    width: boxW,
    height: boxH,
    padX,
    boxH,
    fontPx,
  };
}

export function getAnnotationBounds(ctx: CanvasRenderingContext2D, annotation: Annotation): NormalizedBounds {
  const canvasW = Math.max(1, ctx.canvas.width);
  const canvasH = Math.max(1, ctx.canvas.height);
  switch (annotation.type) {
    case 'rect':
    case 'mosaic':
      return { x: annotation.x, y: annotation.y, width: annotation.width, height: annotation.height };
    case 'arrow':
      return {
        x: Math.min(annotation.from.x, annotation.to.x),
        y: Math.min(annotation.from.y, annotation.to.y),
        width: Math.abs(annotation.to.x - annotation.from.x),
        height: Math.abs(annotation.to.y - annotation.from.y),
      };
    case 'text': {
      const box = textBox(ctx, annotation);
      return {
        x: box.left / canvasW,
        y: box.top / canvasH,
        width: box.width / canvasW,
        height: box.height / canvasH,
      };
    }
    default: {
      const exhaustive: never = annotation;
      return exhaustive;
    }
  }
}

function distanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lengthSquared, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Return the topmost annotation under a normalized point, or null. */
export function hitTestAnnotations(
  ctx: CanvasRenderingContext2D,
  annotations: readonly Annotation[],
  point: NormalizedPoint,
): Annotation | null {
  const canvasW = Math.max(1, ctx.canvas.width);
  const canvasH = Math.max(1, ctx.canvas.height);
  const px = point.x * canvasW;
  const py = point.y * canvasH;
  const tolerance = Math.max(6, canvasH * 0.008);

  for (let index = annotations.length - 1; index >= 0; index -= 1) {
    const annotation = annotations[index];
    if (annotation.type === 'rect' || annotation.type === 'mosaic') {
      const left = annotation.x * canvasW - tolerance;
      const top = annotation.y * canvasH - tolerance;
      const right = (annotation.x + annotation.width) * canvasW + tolerance;
      const bottom = (annotation.y + annotation.height) * canvasH + tolerance;
      if (px >= left && px <= right && py >= top && py <= bottom) return annotation;
    } else if (annotation.type === 'arrow') {
      const distance = distanceToSegment(
        px,
        py,
        annotation.from.x * canvasW,
        annotation.from.y * canvasH,
        annotation.to.x * canvasW,
        annotation.to.y * canvasH,
      );
      if (distance <= Math.max(12, canvasH * 0.016)) return annotation;
    } else if (annotation.type === 'text') {
      const box = textBox(ctx, annotation);
      if (px >= box.left && px <= box.left + box.width && py >= box.top && py <= box.top + box.height) {
        return annotation;
      }
    }
  }
  return null;
}

/** Translate an annotation by a normalized delta while keeping it on the image. */
export function translateAnnotation(annotation: Annotation, dx: number, dy: number): Annotation {
  const clampDelta = (delta: number, min: number, max: number): number => clamp(delta, -min, 1 - max);

  if (annotation.type === 'rect' || annotation.type === 'mosaic') {
    const safeDx = clampDelta(dx, annotation.x, annotation.x + annotation.width);
    const safeDy = clampDelta(dy, annotation.y, annotation.y + annotation.height);
    return { ...annotation, x: annotation.x + safeDx, y: annotation.y + safeDy };
  }

  if (annotation.type === 'arrow') {
    const minX = Math.min(annotation.from.x, annotation.to.x);
    const maxX = Math.max(annotation.from.x, annotation.to.x);
    const minY = Math.min(annotation.from.y, annotation.to.y);
    const maxY = Math.max(annotation.from.y, annotation.to.y);
    const safeDx = clampDelta(dx, minX, maxX);
    const safeDy = clampDelta(dy, minY, maxY);
    return {
      ...annotation,
      from: { x: annotation.from.x + safeDx, y: annotation.from.y + safeDy },
      to: { x: annotation.to.x + safeDx, y: annotation.to.y + safeDy },
    };
  }

  return {
    ...annotation,
    x: clamp(annotation.x + dx, 0, 1),
    y: clamp(annotation.y + dy, 0, 1),
  };
}

/* ------------------------------ Undo / redo state ------------------------------ */

export interface AnnotationHistoryState {
  past: Annotation[][];
  present: Annotation[];
  future: Annotation[][];
}

export type AnnotationHistoryAction =
  | { type: 'commit'; annotations: Annotation[] }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset' };

const MAX_HISTORY = 50;

export const EMPTY_ANNOTATION_HISTORY: AnnotationHistoryState = {
  past: [],
  present: [],
  future: [],
};

export function annotationHistoryReducer(
  state: AnnotationHistoryState,
  action: AnnotationHistoryAction,
): AnnotationHistoryState {
  switch (action.type) {
    case 'commit':
      if (action.annotations === state.present) return state;
      return {
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        present: action.annotations,
        future: [],
      };
    case 'undo': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future].slice(0, MAX_HISTORY),
      };
    }
    case 'redo': {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        present: next,
        future: rest,
      };
    }
    case 'reset':
      return { past: [], present: [], future: [] };
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}

/* --------------------------------- Rendering -------------------------------- */

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function lineWidthFor(canvas: HTMLCanvasElement, ratio: number): number {
  return Math.max(3, Math.round(Math.min(canvas.width, canvas.height) * ratio));
}

function drawRect(ctx: CanvasRenderingContext2D, annotation: RectAnnotation): void {
  const canvas = ctx.canvas;
  const x = annotation.x * canvas.width;
  const y = annotation.y * canvas.height;
  const w = annotation.width * canvas.width;
  const h = annotation.height * canvas.height;
  const lineWidth = lineWidthFor(canvas, 0.004);

  ctx.save();
  ctx.lineJoin = 'round';
  // Dark halo keeps the red outline readable on both light and dark screenshots.
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = lineWidth + 2.5;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = COLORS.rect;
  ctx.lineWidth = lineWidth;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawArrow(ctx: CanvasRenderingContext2D, annotation: ArrowAnnotation): void {
  const canvas = ctx.canvas;
  const sx = annotation.from.x * canvas.width;
  const sy = annotation.from.y * canvas.height;
  const ex = annotation.to.x * canvas.width;
  const ey = annotation.to.y * canvas.height;
  const lineWidth = lineWidthFor(canvas, 0.0045);
  const angle = Math.atan2(ey - sy, ex - sx);
  const headLength = Math.max(14, lineWidth * 5);
  const spread = Math.PI / 7;

  // Stop the shaft just before the tip so the arrowhead stays sharp.
  const shaftEndX = ex - Math.cos(angle) * headLength * 0.72;
  const shaftEndY = ey - Math.sin(angle) * headLength * 0.72;

  const head = (): void => {
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - headLength * Math.cos(angle - spread), ey - headLength * Math.sin(angle - spread));
    ctx.lineTo(ex - headLength * Math.cos(angle + spread), ey - headLength * Math.sin(angle + spread));
    ctx.closePath();
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Halo first (line + head outline), then the bright amber foreground.
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = lineWidth + 3;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(shaftEndX, shaftEndY);
  ctx.stroke();
  head();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = COLORS.arrow;
  ctx.fillStyle = COLORS.arrow;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(shaftEndX, shaftEndY);
  ctx.stroke();
  head();
  ctx.fill();
  ctx.restore();
}

function drawText(ctx: CanvasRenderingContext2D, annotation: TextAnnotation): void {
  if (!annotation.text.trim()) return;
  const box = textBox(ctx, annotation);
  const x = annotation.x * ctx.canvas.width;
  const y = annotation.y * ctx.canvas.height;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = Math.max(6, box.boxH * 0.22);
  ctx.shadowOffsetY = Math.max(2, box.boxH * 0.06);
  roundRectPath(ctx, box.left, box.top, box.width, box.height, box.boxH * 0.28);
  ctx.fillStyle = COLORS.textBackground;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
  ctx.lineWidth = Math.max(1, box.fontPx * 0.035);
  ctx.stroke();

  ctx.font = `700 ${box.fontPx}px ${ANNOTATION_FONT}`;
  ctx.fillStyle = COLORS.textForeground;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(annotation.text, x, y + box.fontPx * 0.03);
  ctx.restore();
}

/**
 * Real pixelation for PII redaction. Every block is filled with the exact
 * arithmetic mean of ALL source pixels in that block (never a point sample or
 * browser downscale filter), then drawn as one solid rectangle. This is slower
 * than drawing a tiny copy back, but it guarantees no single original pixel —
 * and therefore no character stroke or digit — survives in the exported PNG.
 */
function drawMosaic(ctx: CanvasRenderingContext2D, annotation: MosaicAnnotation): void {
  const canvas = ctx.canvas;
  const sx = clamp(Math.round(annotation.x * canvas.width), 0, canvas.width);
  const sy = clamp(Math.round(annotation.y * canvas.height), 0, canvas.height);
  const sw = clamp(Math.round(annotation.width * canvas.width), 0, canvas.width - sx);
  const sh = clamp(Math.round(annotation.height * canvas.height), 0, canvas.height - sy);
  if (sw < 1 || sh < 1) return;

  const block = Math.max(12, Math.round(Math.min(sw, sh) / 4));

  let pixels: Uint8ClampedArray;
  try {
    pixels = ctx.getImageData(sx, sy, sw, sh).data;
  } catch {
    // Privacy-first fallback if a canvas ever becomes unreadable: solid fill.
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.restore();
    return;
  }

  ctx.save();
  for (let y0 = 0; y0 < sh; y0 += block) {
    const y1 = Math.min(sh, y0 + block);
    for (let x0 = 0; x0 < sw; x0 += block) {
      const x1 = Math.min(sw, x0 + block);
      const count = (x1 - x0) * (y1 - y0);
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;

      for (let y = y0; y < y1; y += 1) {
        let index = (y * sw + x0) * 4;
        for (let x = x0; x < x1; x += 1) {
          r += pixels[index];
          g += pixels[index + 1];
          b += pixels[index + 2];
          a += pixels[index + 3];
          index += 4;
        }
      }

      const alpha = a / count / 255;
      ctx.fillStyle =
        alpha >= 0.999
          ? `rgb(${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(b / count)})`
          : `rgba(${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(b / count)}, ${alpha.toFixed(3)})`;
      ctx.fillRect(sx + x0, sy + y0, x1 - x0, y1 - y0);
    }
  }
  ctx.restore();

  // A faint inner border makes the redacted region easy to spot in the editor.
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
  ctx.lineWidth = Math.max(1, lineWidthFor(canvas, 0.0015));
  ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
  ctx.restore();
}

function drawDraft(ctx: CanvasRenderingContext2D, draft: Annotation): void {
  const canvas = ctx.canvas;
  const lineWidth = lineWidthFor(canvas, 0.0038);

  if (draft.type === 'rect' || draft.type === 'mosaic') {
    const x = draft.x * canvas.width;
    const y = draft.y * canvas.height;
    const w = draft.width * canvas.width;
    const h = draft.height * canvas.height;
    ctx.save();
    if (draft.type === 'rect') {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.10)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = COLORS.rect;
    } else {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = COLORS.draftMosaic;
    }
    ctx.lineWidth = lineWidth;
    ctx.setLineDash([lineWidth * 2.4, lineWidth * 1.8]);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
    return;
  }

  if (draft.type === 'arrow') {
    ctx.save();
    ctx.globalAlpha = 0.88;
    drawArrow(ctx, draft);
    ctx.restore();
  }
  // Text annotations use an inline HTML input until confirmed, so there is
  // nothing to preview on the canvas.
}

function drawSelection(ctx: CanvasRenderingContext2D, annotation: Annotation): void {
  const canvas = ctx.canvas;
  const bounds = getAnnotationBounds(ctx, annotation);
  const margin = 5;
  const x = bounds.x * canvas.width - margin;
  const y = bounds.y * canvas.height - margin;
  const w = bounds.width * canvas.width + margin * 2;
  const h = bounds.height * canvas.height + margin * 2;

  ctx.save();
  roundRectPath(ctx, x, y, w, h, 6);
  ctx.setLineDash([9, 6]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.selection;
  ctx.stroke();
  ctx.restore();
}

export interface RenderSceneOptions {
  /** In-progress shape (rect / arrow / mosaic) rendered as a translucent preview. */
  draft?: Annotation | null;
  selectedId?: string | null;
}

/**
 * Redraw the complete scene from the immutable base image + shape list.
 * Also resizes the canvas to the image's natural resolution for crisp export.
 */
export function renderScene(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  annotations: readonly Annotation[],
  options: RenderSceneOptions = {},
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (width <= 0 || height <= 0) return;

  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, width, height);
  ctx.restore();

  for (const annotation of annotations) {
    switch (annotation.type) {
      case 'rect':
        drawRect(ctx, annotation);
        break;
      case 'arrow':
        drawArrow(ctx, annotation);
        break;
      case 'text':
        drawText(ctx, annotation);
        break;
      case 'mosaic':
        drawMosaic(ctx, annotation);
        break;
      default: {
        const exhaustive: never = annotation;
        throw new Error(`Unsupported annotation: ${String(exhaustive)}`);
      }
    }
  }

  if (options.draft) {
    drawDraft(ctx, options.draft);
  }

  if (options.selectedId) {
    const selected = annotations.find((item) => item.id === options.selectedId);
    if (selected) drawSelection(ctx, selected);
  }
}
