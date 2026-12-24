/**
 * Built-in demo screenshot for trying annotations and PII redaction offline.
 * It is drawn locally on a Canvas — no image files, no network, no real data.
 * The "customer" details below are deliberately fictional (.test email, sample
 * phone/address) and are labelled as demo data inside the screenshot.
 */

const SAMPLE_WIDTH = 1280;
const SAMPLE_HEIGHT = 800;
const FONT = '"Segoe UI", "Yu Gothic UI", "Hiragino Sans", "Microsoft YaHei", system-ui, sans-serif';

interface TextOptions {
  size?: number;
  weight?: number;
  color?: string;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fill: string | CanvasGradient,
  stroke?: string,
): void {
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  options: TextOptions = {},
): void {
  const { size = 14, weight = 400, color = '#0f172a', align = 'left', baseline = 'alphabetic' } = options;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  height: number,
  background: string,
  color: string,
  options: { size?: number; weight?: number; paddingX?: number; stroke?: string } = {},
): number {
  const { size = 12, weight = 700, paddingX = 12, stroke } = options;
  ctx.font = `${weight} ${size}px ${FONT}`;
  const width = Math.ceil(ctx.measureText(label).width) + paddingX * 2;
  fillRoundRect(ctx, x, y, width, height, height / 2, background, stroke);
  drawText(ctx, label, x + width / 2, y + height / 2 + 0.5, {
    size,
    weight,
    color,
    align: 'center',
    baseline: 'middle',
  });
  return width;
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 16,
): void {
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.06)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  fillRoundRect(ctx, x, y, w, h, radius, '#ffffff', '#e2e8f0');
  ctx.restore();
  fillRoundRect(ctx, x, y, w, h, radius, 'rgba(0,0,0,0)', '#e2e8f0');
}

function drawBrandMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
  gradient.addColorStop(0, '#0f172a');
  gradient.addColorStop(1, '#0f766e');
  fillRoundRect(ctx, x, y, size, size, size * 0.24, gradient);

  const cardW = size * 0.58;
  const cardH = size * 0.72;
  const cardX = x + (size - cardW) / 2;
  const cardY = y + (size - cardH) / 2;
  fillRoundRect(ctx, cardX, cardY, cardW, cardH, size * 0.1, '#f8fafc');

  const barX = cardX + cardW * 0.2;
  const barH = Math.max(1.5, size * 0.07);
  const barW = cardW * 0.6;
  fillRoundRect(ctx, barX, cardY + cardH * 0.25, barW, barH, barH / 2, '#0d9488');
  fillRoundRect(ctx, barX, cardY + cardH * 0.47, barW * 0.68, barH, barH / 2, '#0284c7');
  fillRoundRect(ctx, barX, cardY + cardH * 0.69, barW, barH, barH / 2, '#f59e0b');
}

function drawSidebar(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 212, SAMPLE_HEIGHT);

  drawBrandMark(ctx, 24, 20, 38);
  drawText(ctx, 'BugTri', 72, 38, { size: 19, weight: 800, color: '#f8fafc' });
  drawText(ctx, 'QA Sandbox', 72, 55, { size: 11, weight: 500, color: '#94a3b8' });

  drawText(ctx, 'WORKSPACE', 24, 98, { size: 10, weight: 700, color: '#64748b' });

  const nav = [
    { label: 'Overview', y: 112, active: false },
    { label: 'Orders', y: 164, active: true },
    { label: 'Customers', y: 216, active: false },
    { label: 'Inventory', y: 268, active: false },
    { label: 'Reports', y: 320, active: false },
  ];

  for (const item of nav) {
    if (item.active) {
      fillRoundRect(ctx, 14, item.y, 184, 42, 10, 'rgba(45, 212, 191, 0.14)');
      fillRoundRect(ctx, 14, item.y + 9, 3, 24, 1.5, '#2dd4bf');
    }
    const color = item.active ? '#5eead4' : '#94a3b8';
    // Simple 16px outline "nav glyph" so the sample stays crisp without icon fonts.
    const gx = 30;
    const gy = item.y + 13;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(gx, gy, 15, 15);
    ctx.fillStyle = color;
    ctx.fillRect(gx + 4, gy + 4, 7, 2);
    ctx.fillRect(gx + 4, gy + 9, 5, 2);
    drawText(ctx, item.label, 60, item.y + 27, {
      size: 14,
      weight: item.active ? 700 : 500,
      color: item.active ? '#f0fdfa' : '#cbd5e1',
    });
  }

  fillRoundRect(ctx, 16, 698, 180, 74, 12, '#111c2f', '#1e293b');
  ctx.beginPath();
  ctx.arc(34, 723, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#34d399';
  ctx.fill();
  drawText(ctx, 'Staging environment', 48, 727, { size: 12, weight: 700, color: '#e2e8f0' });
  drawText(ctx, 'Synced 2 min ago', 34, 750, { size: 11, color: '#94a3b8' });
}

function drawTopbar(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(212, 0, SAMPLE_WIDTH - 212, 64);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(212, 63, SAMPLE_WIDTH - 212, 1);

  fillRoundRect(ctx, 244, 15, 360, 34, 10, '#f1f5f9', '#e2e8f0');
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(264, 31, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(268, 35);
  ctx.lineTo(272, 39);
  ctx.stroke();
  drawText(ctx, 'Search orders, customers…', 282, 37, { size: 13, color: '#94a3b8' });

  // Bell glyph
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(1194, 30, 6, Math.PI, 0);
  ctx.lineTo(1200, 38);
  ctx.lineTo(1188, 38);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1194, 41, 2, 0, Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(1232, 32, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#0f766e';
  ctx.fill();
  drawText(ctx, 'QA', 1232, 33, { size: 11, weight: 800, color: '#ffffff', align: 'center', baseline: 'middle' });
}

function drawSummaryCards(ctx: CanvasRenderingContext2D): void {
  const cards = [
    { x: 244, w: 320, label: 'Orders today', value: '128', note: '+12% vs yesterday', noteColor: '#0f766e', valueColor: '#0f172a' },
    { x: 580, w: 320, label: 'Pending payment', value: '7', note: '2 need review', noteColor: '#64748b', valueColor: '#0f172a' },
    { x: 916, w: 332, label: 'Failed sync', value: '2', note: 'Action required', noteColor: '#b91c1c', valueColor: '#b91c1c' },
  ];
  for (const card of cards) {
    drawCard(ctx, card.x, 178, card.w, 92, 14);
    drawText(ctx, card.label, card.x + 20, 206, { size: 12, weight: 600, color: '#64748b' });
    drawText(ctx, card.value, card.x + 20, 248, { size: 30, weight: 800, color: card.valueColor });
    drawText(ctx, card.note, card.x + card.w - 20, 244, {
      size: 11,
      weight: 600,
      color: card.noteColor,
      align: 'right',
    });
  }
}

function drawCustomerCard(ctx: CanvasRenderingContext2D): void {
  drawCard(ctx, 244, 292, 684, 468);

  drawText(ctx, 'Customer & order', 268, 326, { size: 16, weight: 700, color: '#0f172a' });
  drawPill(ctx, 'PII demo data', 804, 307, 24, '#fef3c7', '#92400e', { size: 11, stroke: '#fde68a' });

  // Customer detail block — the fake PII lives here.
  fillRoundRect(ctx, 268, 344, 636, 180, 12, '#f8fafc', '#e2e8f0');

  ctx.beginPath();
  ctx.arc(318, 386, 28, 0, Math.PI * 2);
  ctx.fillStyle = '#dbeafe';
  ctx.fill();
  drawText(ctx, 'YT', 318, 387, { size: 15, weight: 800, color: '#1d4ed8', align: 'center', baseline: 'middle' });

  drawText(ctx, '山田 太郎', 362, 377, { size: 18, weight: 700, color: '#0f172a' });
  drawText(ctx, 'Yamada Taro', 362, 395, { size: 12, weight: 500, color: '#64748b' });

  drawText(ctx, 'Email', 362, 428, { size: 11, weight: 600, color: '#64748b' });
  drawText(ctx, 'yamada.taro@example.test', 424, 428, { size: 14, weight: 500, color: '#0f172a' });

  drawText(ctx, 'Phone', 362, 455, { size: 11, weight: 600, color: '#64748b' });
  drawText(ctx, '090-1234-5678', 424, 455, { size: 14, weight: 500, color: '#0f172a' });

  drawText(ctx, 'Address', 292, 496, { size: 11, weight: 600, color: '#64748b' });
  drawText(ctx, '〒150-0001 東京都渋谷区神宮前1-2-3', 348, 496, { size: 14, weight: 500, color: '#0f172a' });

  drawText(ctx, 'ITEMS', 268, 558, { size: 10, weight: 700, color: '#94a3b8' });
  drawText(ctx, 'QTY', 750, 558, { size: 10, weight: 700, color: '#94a3b8', align: 'right' });
  drawText(ctx, 'PRICE', 904, 558, { size: 10, weight: 700, color: '#94a3b8', align: 'right' });

  drawText(ctx, 'Wireless Keyboard', 268, 588, { size: 14, weight: 600, color: '#0f172a' });
  drawText(ctx, '× 1', 750, 588, { size: 13, color: '#64748b', align: 'right' });
  drawText(ctx, '¥8,800', 904, 588, { size: 14, weight: 600, color: '#0f172a', align: 'right' });

  drawText(ctx, 'USB-C Dock', 268, 620, { size: 14, weight: 600, color: '#0f172a' });
  drawText(ctx, '× 2', 750, 620, { size: 13, color: '#64748b', align: 'right' });
  drawText(ctx, '¥29,600', 904, 620, { size: 14, weight: 600, color: '#0f172a', align: 'right' });

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(268, 638, 636, 1);

  drawText(ctx, 'Total', 268, 678, { size: 15, weight: 700, color: '#0f172a' });
  drawText(ctx, 'Tax included · JPY', 268, 698, { size: 11, color: '#94a3b8' });
  drawText(ctx, '¥38,400', 904, 682, { size: 24, weight: 800, color: '#0f172a', align: 'right' });
}

function drawRightColumn(ctx: CanvasRenderingContext2D): void {
  // Payment card
  drawCard(ctx, 952, 292, 296, 212);
  drawText(ctx, 'Payment', 976, 326, { size: 15, weight: 700, color: '#0f172a' });
  drawPill(ctx, 'Failed', 1176, 308, 24, '#fee2e2', '#b91c1c', { size: 11 });

  drawText(ctx, 'Card', 976, 364, { size: 12, color: '#64748b' });
  drawText(ctx, 'Visa •••• 4242', 1224, 364, { size: 13, weight: 600, color: '#0f172a', align: 'right' });
  drawText(ctx, 'Amount', 976, 390, { size: 12, color: '#64748b' });
  drawText(ctx, '¥38,400', 1224, 390, { size: 13, weight: 600, color: '#0f172a', align: 'right' });
  drawText(ctx, '3-D Secure', 976, 416, { size: 12, color: '#64748b' });
  drawText(ctx, 'Timed out', 1224, 416, { size: 13, weight: 700, color: '#b91c1c', align: 'right' });

  fillRoundRect(ctx, 976, 440, 248, 44, 10, '#fef2f2', '#fecaca');
  ctx.beginPath();
  ctx.arc(997, 462, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  drawText(ctx, '!', 997, 463, { size: 12, weight: 800, color: '#ffffff', align: 'center', baseline: 'middle' });
  drawText(ctx, '決済に失敗しました (timeout)', 1012, 467, { size: 13, weight: 600, color: '#b91c1c' });

  // Inventory sync card
  drawCard(ctx, 952, 520, 296, 124);
  drawText(ctx, 'Inventory sync', 976, 552, { size: 14, weight: 700, color: '#0f172a' });
  ctx.beginPath();
  ctx.arc(982, 578, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  drawText(ctx, '在庫同期に失敗しました (500)', 994, 582, { size: 13, weight: 600, color: '#b91c1c' });
  drawText(ctx, 'Last attempt 10:42:18 JST · retry in 30s', 976, 604, { size: 11, color: '#64748b' });
  drawPill(ctx, 'Retry sync', 976, 616, 22, '#f1f5f9', '#334155', { size: 11, weight: 600, paddingX: 10, stroke: '#e2e8f0' });

  // Activity card
  drawCard(ctx, 952, 660, 296, 100);
  drawText(ctx, 'Activity', 976, 688, { size: 14, weight: 700, color: '#0f172a' });
  drawText(ctx, '10:42:18', 976, 712, { size: 11, weight: 600, color: '#94a3b8' });
  drawText(ctx, 'Inventory sync failed (500)', 1034, 712, { size: 12, color: '#0f172a' });
  drawText(ctx, '10:42:16', 976, 734, { size: 11, weight: 600, color: '#94a3b8' });
  drawText(ctx, '3-D Secure timed out', 1034, 734, { size: 12, color: '#64748b' });
}

function drawMainHeading(ctx: CanvasRenderingContext2D): void {
  drawText(ctx, 'Orders  /  #ORD-20481', 244, 94, { size: 12, weight: 600, color: '#64748b' });
  drawText(ctx, 'Order #ORD-20481', 244, 132, { size: 28, weight: 800, color: '#0f172a' });
  drawPill(ctx, 'Payment failed', 544, 109, 28, '#fee2e2', '#b91c1c', { size: 12, stroke: '#fecaca' });
  drawText(ctx, 'Placed on 24 Dec 2026, 10:42 JST', 244, 154, { size: 13, color: '#64748b' });

  fillRoundRect(ctx, 1016, 104, 84, 36, 10, '#ffffff', '#cbd5e1');
  drawText(ctx, 'Export', 1058, 127, { size: 13, weight: 600, color: '#334155', align: 'center' });
  fillRoundRect(ctx, 1112, 104, 136, 36, 10, '#0f766e');
  drawText(ctx, '+ New order', 1180, 127, { size: 13, weight: 700, color: '#ffffff', align: 'center' });
}

/**
 * Draw and return a PNG data URL (1280×800) of a fictional order console
 * containing fake PII, a payment timeout and an inventory sync failure.
 */
export function createSampleScreenshot(): string {
  if (typeof document === 'undefined') {
    throw new Error('createSampleScreenshot() requires a browser DOM');
  }
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_WIDTH;
  canvas.height = SAMPLE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable');
  }

  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);

  drawSidebar(ctx);
  drawTopbar(ctx);
  drawMainHeading(ctx);
  drawSummaryCards(ctx);
  drawCustomerCard(ctx);
  drawRightColumn(ctx);

  drawText(ctx, 'BugTri sample screenshot · all names, contacts and orders are fictional demo data', 244, 786, {
    size: 11,
    weight: 500,
    color: '#94a3b8',
  });

  return canvas.toDataURL('image/png');
}
