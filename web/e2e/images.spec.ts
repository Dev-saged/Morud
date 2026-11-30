import { expect, test } from '@playwright/test';
import { deflateSync } from 'node:zlib';
import { adminUser, catalog, mockBackend } from './mock';

/** PNG حقيقي: خلفية بيضاء ومنتج أحمر في الوسط (يصلح للتفريغ) أو خلفية مخططة (لا يصلح). */
function png(w: number, h: number, noisy: boolean): Buffer {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const inside = x > w * 0.3 && x < w * 0.7 && y > h * 0.25 && y < h * 0.75;
      const bg = noisy ? ((x >> 3) + (y >> 3)) % 2 ? [20, 120, 40] : [230, 200, 10] : [255, 255, 255];
      const c = inside ? [200, 30, 30] : bg;
      raw.set(c, y * (w * 3 + 1) + 1 + x * 3);
    }
  }
  const chunk = (t: string, d: Buffer) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(Buffer.concat([Buffer.from(t), d])), 8 + d.length); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function crc(b: Buffer) { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; }

test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('mawred.install.snooze', String(Date.now()))); });

test('صورة المنتج: أصلية أو مفرّغة، مضغوطة ومعها مصغّرة', async ({ page }) => {
  const admin = { ...adminUser, permissions: ['products.create', 'products.update', 'orders.view'] };
  const uploads: Array<{ type: string; size: number }> = [];
  let n = 0;
  // حجم الجسم كما أرسله المتصفح (WebKit لا يكشف أجسام Blob لـ Playwright)
  await page.addInitScript(() => {
    const w = window as unknown as { __up: number[]; fetch: typeof fetch };
    w.__up = [];
    const orig = w.fetch.bind(window);
    w.fetch = (input, init) => { if (init?.body instanceof Blob) w.__up.push(init.body.size); return orig(input, init); };
  });
  await mockBackend(page, admin as never, {
    'POST /auth/login': () => ({ json: { customToken: 'CT', user: admin } }),
    'GET /catalog': () => ({ json: { ...catalog, promotions: [], popular: [] } }),
    'GET /notifications': () => ({ json: { notifications: [], unread: 0 } }),
    'GET /dashboard/summary': () => ({ json: { ordersToday: 0, new: 0, review: 0, preparing: 0, ready: 0, overdue: 0, delivering: 0, completed: 0, salesToday: 0, collectedToday: 0, totalDue: 0, activeShops: 0, availableProducts: 0, unavailableProducts: 0, topProducts: [], ordersLast7Days: [0, 0, 0, 0, 0, 0, 0], recent: [] } }),
    'GET /orders': () => ({ json: { orders: [] } }),
    'POST /admin/uploads/product-image': (_b, _u, req) => { const body = req.postDataBuffer(); const h = req.headers(); uploads.push({ type: h['content-type'] ?? '', size: body?.length || Number(h['content-length'] ?? 0) }); return { status: 201, json: { key: `products/img${String(++n).padStart(8, '0')}.webp`, width: 1600, height: 1600, alpha: false } }; },
  });
  await page.goto('/');
  await page.getByLabel('المعرّف').fill('x');
  await page.getByLabel('كلمة المرور', { exact: true }).fill('Secret123');
  await page.getByRole('button', { name: 'دخول' }).click();
  await page.getByRole('button', { name: 'المنتجات', exact: true }).first().click();
  await page.getByRole('button', { name: 'منتج جديد' }).click();

  await page.locator('input[type=file]:not([capture])').setInputFiles({ name: 'cheese.png', mimeType: 'image/png', buffer: png(1200, 900, false) });
  const dialog = page.getByRole('dialog', { name: 'اختر نسخة الصورة' });
  await expect(dialog.getByAltText('الصورة المفرّغة')).toBeVisible();
  await dialog.getByRole('button', { name: 'استخدم المفرّغة' }).click();
  await expect(page.getByAltText('صورة 1')).toBeVisible();
  expect(uploads).toHaveLength(2);
  expect(uploads[0]!.type).toMatch(/image\/(webp|png)/);
  const sent = await page.evaluate(() => (window as unknown as { __up: number[] }).__up);
  expect(sent[0]).toBeGreaterThan(0);
  expect(sent[1]).toBeLessThan(sent[0]!);

  await page.locator('input[type=file]:not([capture])').setInputFiles({ name: 'shelf.png', mimeType: 'image/png', buffer: png(800, 800, true) });
  await expect(dialog.getByText(/الخلفية غير متجانسة/)).toBeVisible();
  await dialog.getByRole('button', { name: 'استخدم الأصلية' }).click();
  await expect(page.getByAltText('صورة 2')).toBeVisible();
  expect(uploads[2]!.type).toMatch(/image\/(webp|jpeg)/);
});
