import { describe, expect, it } from 'vitest';
import { checkCamera, checkInstall, checkPush, checkServer, checkStorage, checkVersion } from '../src/lib/compat';

const res = (ok: boolean, body: unknown = {}) => Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response);

describe('فحص التوافق', () => {
  it('الخادم: يعمل، خطأ، أو لا اتصال مع زر إعادة', async () => {
    expect((await checkServer('https://x', () => res(true))).level).toBe('ok');
    expect((await checkServer('https://x', () => res(false))).fix).toBe('retry');
    const off = await checkServer('https://x', () => Promise.reject(new Error('offline')));
    expect(off.level).toBe('bad'); expect(off.detail).toContain('تُحفظ');
  });
  it('الإصدار: يقترح التحديث حين يختلف', async () => {
    expect((await checkVersion('1.4.0', () => res(true, { version: '1.4.0' }))).level).toBe('ok');
    expect((await checkVersion('1.3.0', () => res(true, { version: '1.4.0' }))).fix).toBe('reload');
    expect((await checkVersion('1.3.0', () => Promise.reject(new Error('x')))).level).toBe('ok');
  });
  it('الإشعارات: لكل حالة إصلاح مناسب، والآيفون يحتاج التثبيت أولاً', () => {
    expect(checkPush('granted', false, false).level).toBe('ok');
    expect(checkPush('default', false, false).fix).toBe('push');
    expect(checkPush('denied', false, false).fix).toBeUndefined();
    expect(checkPush('unsupported', true, false).fix).toBe('install');
  });
  it('الكاميرا والتخزين والتثبيت', () => {
    expect(checkCamera(0).level).toBe('warn'); expect(checkCamera(null).level).toBe('ok');
    expect(checkStorage(20 * 1048576, true).level).toBe('bad');
    expect(checkStorage(2048 * 1048576, false).fix).toBe('persist');
    expect(checkStorage(2048 * 1048576, true).detail).toContain('غ.ب');
    expect(checkInstall(true).level).toBe('ok'); expect(checkInstall(false).fix).toBe('install');
  });
});
