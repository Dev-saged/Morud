import { describe, expect, it, vi } from 'vitest';
import { alphaBox, squareAround, withRetry } from '../src/lib/imagePipeline';
import { ApiError } from '../src/lib/api';

describe('سلسلة الصور', () => {
  it('صندوق المنتج المفرّغ يتجاهل الحواف الشفافة', () => {
    const w = 10, h = 8, d = new Uint8ClampedArray(w * h * 4);
    for (let y = 2; y <= 5; y++) for (let x = 3; x <= 7; x++) d[(y * w + x) * 4 + 3] = 255;
    expect(alphaBox(d, w, h)).toEqual({ x: 3, y: 2, w: 5, h: 4 });
    expect(alphaBox(new Uint8ClampedArray(16), 2, 2)).toBeNull();
  });

  it('المربع حول المنتج يأخذ الضلع الأطول مع هامش ويتوسط المنتج', () => {
    const s = squareAround({ x: 100, y: 200, w: 400, h: 200 }, 1000, 1000, 0.05);
    expect(s.side).toBe(440);
    expect(s.x + s.side / 2).toBe(300);
    expect(s.y + s.side / 2).toBe(300);
    expect(squareAround({ x: 0, y: 0, w: 1000, h: 900 }, 1000, 900).side).toBe(1000);
  });

  it('الرفع يعيد المحاولة عند انقطاع الشبكة فقط', async () => {
    vi.useFakeTimers();
    let n = 0;
    const p = withRetry(async () => { if (++n < 3) throw new ApiError(0, 'NETWORK', 'x'); return 'ok'; });
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(p).resolves.toBe('ok');
    expect(n).toBe(3);
    let m = 0;
    await expect(withRetry(async () => { m++; throw new ApiError(400, 'IMAGE_SIZE', 'أبعاد'); })).rejects.toMatchObject({ code: 'IMAGE_SIZE' });
    expect(m).toBe(1);
    vi.useRealTimers();
  });
});
