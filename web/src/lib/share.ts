/** مشاركة بيانات الدخول: رابط يملأ اسم الدخول، ورسالة واتساب لا تحمل إلا الكلمة المؤقتة. */

export function loginLink(username: string, origin = location.origin): string {
  return `${origin}/?login=${encodeURIComponent(username)}`;
}

/** رقم واتساب دولي من أي صيغة محلية: 059… أو 59… أو +970/972 أو 00970. null إن لم يُفهم. */
export function waNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const d = phone.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0)).replace(/\D/g, '');
  const m = d.match(/^(?:00)?(970|972)(5\d{8})$/) ?? d.match(/^()0?(5\d{8})$/);
  if (!m) return null;
  return `${m[1] || '970'}${m[2]}`;
}

export type ShareInput = { name?: string | null; username: string; tempPassword?: string | null; origin?: string };

/** نص الرسالة. الكلمة الدائمة التي اختارها المدير لا تُرسل أبداً: تُبلَّغ شفهياً. */
export function credentialsMessage(s: ShareInput): string {
  const lines = [
    s.name ? `أهلاً ${s.name}، هذا حسابك على مورد.` : 'هذا حسابك على مورد.',
    `اسم الدخول: ${s.username}`,
    s.tempPassword ? `كلمة المرور المؤقتة: ${s.tempPassword}\nسيطلب منك التطبيق تغييرها عند أول دخول.` : 'كلمة المرور سأبلغك بها شفهياً.',
    `ادخل من هنا: ${loginLink(s.username, s.origin)}`,
  ];
  return lines.join('\n');
}

export function whatsappUrl(text: string, phone?: string | null): string {
  const n = waNumber(phone);
  return `https://wa.me/${n ?? ''}?text=${encodeURIComponent(text)}`;
}
