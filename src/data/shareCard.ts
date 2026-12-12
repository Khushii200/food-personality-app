/**
 * Builds a 1080×1350 PNG "result card" (mascot + name + tagline + mantra)
 * entirely in the browser, then opens the phone's share sheet, or downloads
 * it on desktop. No server, no tracking.
 */
import type { Personality } from '../quiz/personalities';

const W = 1080;
const H = 1350;

function svgToImage(svg: SVGSVGElement, size: number): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', String(size));
  clone.setAttribute('height', String(size));
  clone.removeAttribute('class');
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderShareCard(p: Personality, mascotSvg: SVGSVGElement): Promise<Blob> {
  const display = "'Fredoka Variable', 'Fredoka', system-ui, sans-serif";
  const body = "'DM Sans Variable', 'DM Sans', system-ui, sans-serif";
  try {
    await Promise.all([document.fonts.load(`700 80px 'Fredoka Variable'`), document.fonts.load(`500 40px 'DM Sans Variable'`)]);
  } catch {
    /* fall back to system fonts */
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // background + dots
  ctx.fillStyle = p.color.soft;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(73,53,43,0.07)';
  for (let y = 20; y < H; y += 36) for (let x = 20; x < W; x += 36) ctx.fillRect(x, y, 4, 4);

  // card
  roundRect(ctx, 60, 60, W - 120, H - 120, 56);
  ctx.fillStyle = '#FFF8E9';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#49352B';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#6B5446';
  ctx.font = `600 34px ${display}`;
  ctx.fillText('MY MESS PERSONALITY IS', W / 2, 160);

  // burst + mascot
  ctx.fillStyle = p.color.base;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(W / 2, 440, 250, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const img = await svgToImage(mascotSvg, 560);
  ctx.drawImage(img, W / 2 - 280, 180, 560, 560);

  ctx.fillStyle = '#49352B';
  ctx.font = `700 96px ${display}`;
  ctx.fillText(p.name.toUpperCase(), W / 2, 850, W - 180);

  ctx.fillStyle = p.color.deep;
  ctx.font = `500 44px ${body}`;
  wrap(ctx, p.tagline, W - 260).forEach((l, i) => ctx.fillText(l, W / 2, 930 + i * 56));

  // mantra pill
  const mantra = `NEXT MEAL: ${p.mantra.toUpperCase()}`;
  let fontPx = 40;
  do {
    ctx.font = `700 ${fontPx}px ${display}`;
  } while (ctx.measureText(mantra).width + 80 > W - 160 && --fontPx > 24);
  const mw = Math.min(ctx.measureText(mantra).width + 80, W - 160);
  roundRect(ctx, W / 2 - mw / 2, 1060, mw, 92, 46);
  ctx.fillStyle = p.color.base;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#49352B';
  ctx.stroke();
  ctx.fillStyle = '#49352B';
  ctx.fillText(mantra, W / 2, 1120, mw - 40);

  ctx.fillStyle = '#6B5446';
  ctx.font = `500 32px ${body}`;
  ctx.fillText('Which mess personality are you? Find the quiz QR on campus.', W / 2, 1222, W - 200);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'));
}

/** Share via the native share sheet when possible, otherwise download. */
export async function shareResult(p: Personality, mascotSvg: SVGSVGElement): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await renderShareCard(p, mascotSvg);
  const fileName = `my-mess-personality-${p.id}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: `I'm ${p.name}!`, text: `I'm ${p.name}! ${p.tagline}` });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}
