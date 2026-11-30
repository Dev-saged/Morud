import { describe, expect, it } from 'vitest';
import { credentialsMessage, loginLink, waNumber, whatsappUrl } from '../src/lib/share';

describe('مشاركة بيانات الدخول', () => {
  it('يفهم كل صيغ الرقم المحلي', () => {
    for (const p of ['0597857250', '597857250', '+970597857250', '00970 59 785 7250', '٠٥٩٧٨٥٧٢٥٠']) expect(waNumber(p)).toBe('970597857250');
    expect(waNumber('+972597857250')).toBe('972597857250');
    expect(waNumber('123')).toBeNull();
    expect(waNumber(null)).toBeNull();
  });

  it('الرابط يملأ اسم الدخول ولا يحمل كلمة مرور', () => {
    expect(loginLink('abod@Morud.ps', 'https://mawred.pages.dev')).toBe('https://mawred.pages.dev/?login=abod%40Morud.ps');
  });

  it('الكلمة المؤقتة تُرسل، والدائمة لا', () => {
    const t = credentialsMessage({ name: 'أبو أحمد', username: 'abod', tempPassword: 'Xy7-kq', origin: 'https://m.ps' });
    expect(t).toContain('Xy7-kq');
    expect(t).toContain('https://m.ps/?login=abod');
    const p = credentialsMessage({ username: 'abod', tempPassword: null, origin: 'https://m.ps' });
    expect(p).toContain('شفهياً');
    expect(whatsappUrl(p, '0597857250')).toMatch(/^https:\/\/wa\.me\/970597857250\?text=/);
    expect(whatsappUrl(p)).toMatch(/^https:\/\/wa\.me\/\?text=/);
  });
});
