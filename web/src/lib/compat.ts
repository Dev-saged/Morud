// فحص التوافق: كل بند حالة واضحة وإصلاح بضغطة حين يمكن
export type Level = 'ok' | 'warn' | 'bad';
export type Check = { id: 'server' | 'version' | 'push' | 'camera' | 'storage' | 'install'; label: string; level: Level; detail: string; fix?: 'retry' | 'reload' | 'push' | 'persist' | 'install' };

const withTimeout = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);

export async function checkServer(base: string, f: typeof fetch = fetch): Promise<Check> {
  const t0 = Date.now();
  try {
    const r = await withTimeout(f(`${base}/health`, { cache: 'no-store' }), 8000);
    const ms = Date.now() - t0;
    if (!r.ok) return { id: 'server', label: 'الاتصال بالخادم', level: 'bad', detail: 'الخادم ردّ بخطأ، جرّب بعد قليل', fix: 'retry' };
    return { id: 'server', label: 'الاتصال بالخادم', level: ms > 3000 ? 'warn' : 'ok', detail: ms > 3000 ? `يعمل لكن الشبكة بطيئة (${(ms / 1000).toFixed(1)} ث)` : 'يعمل' };
  } catch {
    return { id: 'server', label: 'الاتصال بالخادم', level: 'bad', detail: 'لا اتصال الآن. طلباتك تُحفظ وتُرسل وحدها لما يرجع النت', fix: 'retry' };
  }
}

export async function checkVersion(current: string, f: typeof fetch = fetch): Promise<Check> {
  try {
    const r = (await (await withTimeout(f('/version.json', { cache: 'no-store' }), 8000)).json()) as { version: string };
    if (r.version === current) return { id: 'version', label: 'الإصدار', level: 'ok', detail: `آخر إصدار (${current})` };
    return { id: 'version', label: 'الإصدار', level: 'warn', detail: `عندك ${current} والجديد ${r.version}`, fix: 'reload' };
  } catch {
    return { id: 'version', label: 'الإصدار', level: 'ok', detail: `${current} (تعذّر التحقق من الجديد الآن)` };
  }
}

export function checkPush(state: 'unsupported' | 'default' | 'granted' | 'denied', ios: boolean, standalone: boolean): Check {
  const label = 'الإشعارات';
  if (state === 'granted') return { id: 'push', label, level: 'ok', detail: 'مفعّلة' };
  if (state === 'default') return { id: 'push', label, level: 'warn', detail: 'غير مفعّلة: لن يصلك تنبيه عند تغيّر حالة الطلب', fix: 'push' };
  if (state === 'denied') return { id: 'push', label, level: 'bad', detail: 'محجوبة من المتصفح: افتح إعدادات الموقع (رمز القفل بجانب العنوان) واسمح بالإشعارات' };
  if (ios && !standalone) return { id: 'push', label, level: 'warn', detail: 'على الآيفون: ثبّت التطبيق على الشاشة الرئيسية أولاً لتعمل الإشعارات', fix: 'install' };
  return { id: 'push', label, level: 'warn', detail: 'هذا المتصفح لا يدعم الإشعارات. جرّب Chrome' };
}

export function checkCamera(videoInputs: number | null): Check {
  if (videoInputs === null || videoInputs > 0) return { id: 'camera', label: 'الكاميرا', level: 'ok', detail: 'متاحة لتصوير المنتجات' };
  return { id: 'camera', label: 'الكاميرا', level: 'warn', detail: 'لا كاميرا على هذا الجهاز: الصور تُختار من الملفات' };
}

export function checkStorage(free: number | null, persisted: boolean | null): Check {
  const label = 'مساحة التخزين';
  const mb = free === null ? null : Math.round(free / 1048576);
  if (mb !== null && mb < 50) return { id: 'storage', label, level: 'bad', detail: `المتبقي ${mb} م.ب فقط: احذف ملفات من الجوال ليعمل الحفظ بلا نت` };
  if (persisted === false) return { id: 'storage', label, level: 'warn', detail: `${mb ?? '؟'} م.ب متاحة، والمتصفح قد يمسح البيانات المحفوظة عند امتلاء الجهاز`, fix: 'persist' };
  return { id: 'storage', label, level: 'ok', detail: mb === null ? 'جيدة' : `${mb >= 1024 ? `${(mb / 1024).toFixed(1)} غ.ب` : `${mb} م.ب`} متاحة` };
}

export function checkInstall(standalone: boolean): Check {
  if (standalone) return { id: 'install', label: 'التثبيت', level: 'ok', detail: 'مثبّت كتطبيق' };
  return { id: 'install', label: 'التثبيت', level: 'warn', detail: 'ثبّته ليفتح أسرع ويشتغل بلا نت', fix: 'install' };
}
