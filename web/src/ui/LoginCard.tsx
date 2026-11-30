import qrcode from 'qrcode-generator';
import { useEffect, useMemo, useRef, useState } from 'react';
import { credentialsMessage, loginLink, whatsappUrl } from '../lib/share';
import { Icon, LogoMark } from './Icons';

/** بطاقة دخول للطباعة: QR يفتح الموقع واسم الدخول معبّأ. لا كلمة مرور على الورق أبداً. */
export function LoginCard({ name, username, close }: { name?: string | null; username: string; close: () => void }) {
  const link = loginLink(username);
  const svg = useMemo(() => { const q = qrcode(0, 'M'); q.addData(link); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }, [link]);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && typeof d.showModal === 'function' && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="sheet login-sheet" onClose={close} aria-label="بطاقة الدخول" open={typeof HTMLDialogElement === 'undefined' ? true : undefined}>
      <div className="login-card-wrap">
        <div className="print-card">
          <div className="print-head"><LogoMark size={36} /><strong>مورد</strong></div>
          {name && <h2>{name}</h2>}
          <div className="qr" role="img" aria-label="رمز QR لفتح صفحة الدخول" dangerouslySetInnerHTML={{ __html: svg }} />
          <dl className="cred"><div><dt>اسم الدخول</dt><dd dir="auto" className="num">{username}</dd></div></dl>
          <ol className="small">
            <li>امسح الرمز بكاميرا الجوال، أو افتح {location.host}</li>
            <li>اسم الدخول بيكون معبّأ، اكتب كلمة المرور اللي وصلتك</li>
            <li>ثبّت التطبيق من زر «تثبيت» ليفتح أسرع ويشتغل بلا نت</li>
          </ol>
        </div>
        <div className="actions no-print">
          <button type="button" className="btn primary" onClick={() => window.print()}><Icon name="print" /> اطبع</button>
          <button type="button" className="btn" onClick={() => (ref.current?.open && typeof ref.current.close === "function" ? ref.current.close() : close())}>إغلاق</button>
        </div>
      </div>
    </dialog>
  );
}

/** أزرار ما بعد الإنشاء أو إعادة التعيين: واتساب + بطاقة دخول. */
export function ShareCredentials({ name, username, tempPassword, phone }: { name?: string | null; username: string; tempPassword?: string | null; phone?: string | null }) {
  const [card, setCard] = useState(false);
  const text = credentialsMessage({ name, username, tempPassword });
  return (
    <>
      <div className="actions share-actions">
        <a className="btn" aria-label="أرسل بواتساب" href={whatsappUrl(text, phone)} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" /> واتساب</a>
        <button type="button" className="btn" onClick={() => setCard(true)}><Icon name="print" /> بطاقة دخول</button>
      </div>
      {!tempPassword && <p className="mute small">الرسالة والبطاقة بلا كلمة مرور: أبلغه بها شفهياً.</p>}
      {card && <LoginCard name={name} username={username} close={() => setCard(false)} />}
    </>
  );
}
