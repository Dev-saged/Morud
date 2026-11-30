// سلسلة صور المنتجات على الجهاز قبل الرفع:
// تصحيح الاتجاه ← مربع حول المنتج ← تصغير ← تفريغ اختياري ← WebP (أو JPEG/PNG إن لم يدعمه المتصفح) ← مصغّرة
import { hasTransparentEdges, removeBackground, stampMark } from './cutout';

export const MAIN = 1600;
export const THUMB = 400;

export type Variant = { main: Blob; thumb: Blob; cutout: boolean; url: string; bytes: number };

/** يفك الصورة مع تطبيق اتجاه الكاميرا (EXIF) حيث يدعمه المتصفح. */
export async function decode(file: Blob): Promise<ImageBitmap> {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return createImageBitmap(file); }
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, g: c.getContext('2d', { willReadFrequently: true })! };
}

/** صندوق المحتوى غير الشفاف (للصورة المفرّغة). */
export function alphaBox(d: Uint8ClampedArray, w: number, h: number, min = 16) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]! > min) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** مربع يحتوي المنطقة مع هامش، مقصوص داخل حدود الصورة. */
export function squareAround(r: { x: number; y: number; w: number; h: number }, W: number, H: number, pad = 0.06) {
  const side = Math.min(Math.max(W, H), Math.round(Math.max(r.w, r.h) * (1 + pad * 2)));
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  return { x: Math.round(cx - side / 2), y: Math.round(cy - side / 2), side };
}

async function encode(c: HTMLCanvasElement, alpha: boolean): Promise<Blob> {
  const as = (type: string, q?: number) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, q));
  const webp = await as('image/webp', 0.82);
  if (webp && webp.type === 'image/webp') return webp;
  const fallback = alpha ? await as('image/png') : await as('image/jpeg', 0.85);
  if (!fallback) throw new Error('تعذّر تجهيز الصورة على هذا الجهاز');
  return fallback;
}

async function finish(src: HTMLCanvasElement, alpha: boolean): Promise<Variant> {
  const k = Math.min(1, MAIN / src.width);
  const { c: m, g: mg } = canvas(Math.max(64, Math.round(src.width * k)), Math.max(64, Math.round(src.height * k)));
  mg.imageSmoothingQuality = 'high';
  mg.drawImage(src, 0, 0, m.width, m.height);
  stampMark(mg, m.width, m.height);
  const { c: t, g: tg } = canvas(THUMB, THUMB);
  tg.imageSmoothingQuality = 'high';
  tg.drawImage(m, 0, 0, THUMB, THUMB);
  const [main, thumb] = await Promise.all([encode(m, alpha), encode(t, alpha)]);
  return { main, thumb, cutout: alpha, url: URL.createObjectURL(main), bytes: main.size + thumb.size };
}

/**
 * يجهز نسختين: الأصلية (مربع من الوسط) والمفرّغة (إن نجح التفريغ: خلفية متصلة بالحواف).
 * الصورة المفرّغة أصلاً (زوايا شفافة) تُقص حول المنتج فقط.
 */
export async function prepare(file: Blob, tolerance = 60): Promise<{ original: Variant; cutout: Variant | null; removedRatio: number }> {
  const bmp = await decode(file);
  const scale = Math.min(1, (MAIN * 1.25) / Math.max(bmp.width, bmp.height));
  const W = Math.max(64, Math.round(bmp.width * scale)), H = Math.max(64, Math.round(bmp.height * scale));
  const { c: base, g } = canvas(W, H);
  g.drawImage(bmp, 0, 0, W, H);
  bmp.close?.();

  // الأصلية: مربع من الوسط على خلفية بيضاء
  const side = Math.min(W, H);
  const { c: sq, g: sg } = canvas(side, side);
  sg.fillStyle = '#fff'; sg.fillRect(0, 0, side, side);
  sg.drawImage(base, (W - side) / 2, (H - side) / 2, side, side, 0, 0, side, side);
  const original = await finish(sq, false);

  const img = g.getImageData(0, 0, W, H);
  const already = hasTransparentEdges(img.data, W, H);
  const removed = already ? 0 : removeBackground(img.data, W, H, tolerance);
  const ratio = removed / (W * H);
  // تفريغ ضعيف (<4%) أو مفرط (>92%) يعني أن الخلفية غير متجانسة: لا نقترحه
  if (!already && (ratio < 0.04 || ratio > 0.92)) return { original, cutout: null, removedRatio: ratio };
  const box = alphaBox(img.data, W, H);
  if (!box) return { original, cutout: null, removedRatio: ratio };
  g.putImageData(img, 0, 0);
  const s = squareAround(box, W, H);
  const { c: cut, g: cg } = canvas(s.side, s.side);
  cg.drawImage(base, s.x, s.y, s.side, s.side, 0, 0, s.side, s.side);
  return { original, cutout: await finish(cut, true), removedRatio: ratio };
}

/** رفع بمحاولات متكررة: بلا نت ينتظر عودة الاتصال ثم يكمل. */
export async function withRetry<T>(fn: () => Promise<T>, tries = 4): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) await new Promise((ok) => addEventListener('online', ok, { once: true }));
      return await fn();
    } catch (e) {
      const network = e instanceof TypeError || (e as { status?: number }).status === 0 || (e as { code?: string }).code === 'NETWORK';
      if (!network || i >= tries - 1) throw e;
      await new Promise((ok) => setTimeout(ok, 1500 * 2 ** i));
    }
  }
}
