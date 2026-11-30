import { useCallback, useEffect, useState } from 'react';
import { checkCamera, checkInstall, checkPush, checkServer, checkStorage, checkVersion, type Check } from '../lib/compat';
import { enablePush, pushState } from '../lib/push';
import { useSession } from '../lib/session';
import { Icon } from './Icons';
import { InstallButton } from './InstallPrompt';
import { APP_VERSION } from './UpdateToast';

const standalone = () => typeof matchMedia === 'function' && (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

/** فحص التوافق: الخادم، الإصدار، الإشعارات، الكاميرا، التخزين، التثبيت — مع زر إصلاح لكل بند يمكن إصلاحه. */
export function CompatCard() {
  const { api } = useSession();
  const [checks, setChecks] = useState<Check[] | null>(null);
  const run = useCallback(async () => {
    setChecks(null);
    const cams = await navigator.mediaDevices?.enumerateDevices?.().then((d) => d.filter((x) => x.kind === 'videoinput').length).catch(() => null) ?? null;
    const est = await navigator.storage?.estimate?.().catch(() => null) ?? null;
    const persisted = await navigator.storage?.persisted?.().catch(() => null) ?? null;
    const free = est?.quota != null && est.usage != null ? est.quota - est.usage : null;
    const [server, version] = await Promise.all([checkServer(api.base), checkVersion(APP_VERSION)]);
    setChecks([server, version, checkPush(pushState(), ios(), standalone()), checkCamera(cams), checkStorage(free, persisted), checkInstall(standalone())]);
  }, [api]);
  useEffect(() => { void run(); }, [run]);

  const fix = async (c: Check) => {
    if (c.fix === 'reload') location.reload();
    else if (c.fix === 'push') await enablePush(api, APP_VERSION);
    else if (c.fix === 'persist') await navigator.storage?.persist?.();
    await run();
  };
  const bad = checks?.filter((c) => c.level !== 'ok').length ?? 0;

  return (
    <section className="card form-block compat" aria-busy={!checks}>
      <div className="compat-head"><h3>فحص التوافق</h3><button type="button" className="btn small" onClick={() => void run()}><Icon name="repeat" /> أعد الفحص</button></div>
      {!checks ? <p className="mute">جارٍ الفحص…</p> : <p className="mute small">{bad === 0 ? 'كل شيء جاهز على هذا الجهاز.' : `${bad} ${bad === 1 ? 'بند يحتاج' : 'بنود تحتاج'} انتباهك.`}</p>}
      <ul className="compat-list">
        {checks?.map((c) => (
          <li key={c.id} className={`compat-${c.level}`}>
            <span className="compat-dot" aria-hidden="true" />
            <div><b>{c.label}</b><small>{c.detail}</small></div>
            {c.fix === 'install' ? <InstallButton className="btn small" /> : c.fix && <button type="button" className="btn small" onClick={() => void fix(c)}>{c.fix === 'retry' ? 'أعد المحاولة' : c.fix === 'reload' ? 'حدّث الآن' : c.fix === 'push' ? 'فعّل' : 'احمِ البيانات'}</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}
