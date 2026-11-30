// بيانات الدخول عند إنشاء حساب: كلمة تلقائية أو تختارها الإدارة، وبطاقة النتيجة
import { useState } from 'react';
import { ShareCredentials } from './LoginCard';
import { Icon } from './Icons';
import { Toggle } from './Toggle';

export type PwChoice = { mode: 'auto' | 'manual'; password: string; mustChange: boolean };
export const initialPw: PwChoice = { mode: 'auto', password: '', mustChange: true };

export const pwRules = (pw: string) => [
  { ok: pw.length >= 8, label: '8 أحرف على الأقل' },
  { ok: /\p{L}/u.test(pw), label: 'حرف واحد على الأقل' },
  { ok: /\d/.test(pw), label: 'رقم واحد على الأقل' },
];
export const pwValid = (c: PwChoice) => c.mode === 'auto' || pwRules(c.password).every((r) => r.ok);
/** ما يُرسل للخادم: لا شيء للتلقائية. */
export const pwBody = (c: PwChoice) => (c.mode === 'manual' ? { password: c.password, mustChange: c.mustChange } : {});

const ALPHA = 'abcdefghjkmnpqrstuvwxyz';
function suggestPassword(): string {
  const b = crypto.getRandomValues(new Uint8Array(8));
  const word = Array.from(b.slice(0, 5), (x) => ALPHA[x % ALPHA.length]).join('');
  return `${word[0]!.toUpperCase()}${word.slice(1)}${1000 + ((b[5]! << 8 | b[6]!) % 9000)}`;
}

export function PasswordChoice({ value, onChange }: { value: PwChoice; onChange: (v: PwChoice) => void }) {
  const [show, setShow] = useState(false);
  const set = (p: Partial<PwChoice>) => onChange({ ...value, ...p });
  return (
    <div className="pw-choice">
      <div className="seg-tabs" role="radiogroup" aria-label="كلمة المرور">
        <button type="button" role="radio" aria-checked={value.mode === 'auto'} className={value.mode === 'auto' ? 'on' : ''} onClick={() => set({ mode: 'auto' })}>كلمة مؤقتة تلقائية</button>
        <button type="button" role="radio" aria-checked={value.mode === 'manual'} className={value.mode === 'manual' ? 'on' : ''} onClick={() => set({ mode: 'manual' })}>أكتبها بنفسي</button>
      </div>
      {value.mode === 'auto' ? (
        <p className="mute small">تظهر كلمة عشوائية مرة واحدة بعد الإنشاء، ويُطلب منه تغييرها عند أول دخول.</p>
      ) : (
        <>
          <label>كلمة المرور
            <span className="pw-input">
              <input dir="ltr" type={show ? 'text' : 'password'} autoComplete="new-password" value={value.password} onChange={(e) => set({ password: e.target.value })} />
              <button type="button" className="icon-btn" aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} aria-pressed={show} onClick={() => setShow(!show)}><Icon name={show ? 'eyeOff' : 'eye'} /></button>
            </span>
          </label>
          <ul className="pw-rules" aria-live="polite">{pwRules(value.password).map((r) => <li key={r.label} className={r.ok ? 'ok' : ''}><Icon name={r.ok ? 'check' : 'close'} size={14} /> {r.label}</li>)}</ul>
          <button type="button" className="btn small" onClick={() => { set({ password: suggestPassword() }); setShow(true); }}><Icon name="sparkle" size={16} /> اقترح كلمة</button>
          <Toggle label="يغيّرها عند أول دخول" hint="مستحسن: لا يبقى أحد غيره يعرف كلمته" checked={value.mustChange} onChange={(v) => set({ mustChange: v })} />
        </>
      )}
    </div>
  );
}

/** اقتراحات اسم مستخدم بديل من رد الخادم عند التعارض. */
export function Suggestions({ items, pick }: { items: string[]; pick: (s: string) => void }) {
  if (!items.length) return null;
  return <div className="chips" aria-label="أسماء متاحة"><span className="mute small">متاح:</span>{items.map((s) => <button type="button" key={s} className="chip" onClick={() => pick(s)}>{s}</button>)}</div>;
}

export type Created = { name?: string | null; username: string; tempPassword: string | null; phoneLogin?: boolean; phone?: string | null; mustChange: boolean; manual: boolean };

/** بطاقة نجاح الإنشاء: اسم الدخول، الكلمة المؤقتة (مرة واحدة)، ملاحظة الهاتف. */
export function CreatedCard({ c, title, done }: { c: Created; title: string; done: () => void }) {
  const copy = (t: string) => void navigator.clipboard?.writeText(t);
  return (
    <div className="card done-card">
      <Icon name="check" size={40} />
      <h2>{title}</h2>
      <dl className="cred">
        <div><dt>اسم الدخول</dt><dd dir="auto" className="num">{c.username}</dd><button type="button" className="icon-btn" aria-label="نسخ اسم الدخول" onClick={() => copy(c.username)}><Icon name="copy" /></button></div>
        {c.tempPassword && <div><dt>كلمة المرور المؤقتة</dt><dd dir="ltr" className="num temp-pass">{c.tempPassword}</dd><button type="button" className="icon-btn" aria-label="نسخ كلمة المرور" onClick={() => copy(c.tempPassword!)}><Icon name="copy" /></button></div>}
      </dl>
      {c.tempPassword && <p className="mute small">تظهر مرة واحدة فقط، ويُطلب تغييرها عند أول دخول.</p>}
      {c.manual && <p className="mute small">{c.mustChange ? 'الكلمة التي اخترتها مؤقتة: سيُطلب منه تغييرها عند أول دخول.' : 'الكلمة التي اخترتها دائمة: أبلغه بها بنفسك.'}</p>}
      {c.phone && c.phoneLogin === false && <p className="notice small">الهاتف حُفظ للتواصل، ولن يُستخدم للدخول لأنه مسجّل لحساب آخر أو بصيغة غير معروفة. يدخل باسم المستخدم.</p>}
      <ShareCredentials name={c.name} username={c.username} tempPassword={c.tempPassword} phone={c.phone} />
      <button type="button" className="btn primary block" onClick={done}>تم</button>
    </div>
  );
}
