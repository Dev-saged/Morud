/** مفتاح تشغيل/إيقاف بعنوان وتلميح، مشترك بين الإعدادات والنماذج. */
export function Toggle({ title, label, hint, on, checked, set, onChange }: { title?: string; label?: string; hint?: string; on?: boolean; checked?: boolean; set?: (v: boolean) => void; onChange?: (v: boolean) => void }) {
  const v = on ?? checked ?? false;
  return (
    <label className="switch-row">
      <span><b>{title ?? label}</b>{hint && <small className="mute">{hint}</small>}</span>
      <input type="checkbox" role="switch" className="switch" checked={v} onChange={(e) => (set ?? onChange)?.(e.target.checked)} aria-checked={v} />
    </label>
  );
}
