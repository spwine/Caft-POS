'use client';

import { useMemo, useState } from 'react';
import { useCart } from '@/components/CartProvider';
import { baht } from '@/lib/util';

// เลือกตัวเลือกของเมนู (ชุดตัวเลือกมาจาก item.groups)
// onAdd(choices, qty) ถ้าไม่ส่งมา จะเพิ่มลงตะกร้า
export default function ItemSheet({ item, onClose, onAdd, confirmLabel = 'เพิ่มลงตะกร้า' }) {
  const { add } = useCart();
  const groups = item.groups || [];

  const [picked, setPicked] = useState(() => {
    const init = {};
    for (const g of groups) {
      const defaults = g.choices.filter((c) => c.is_default).map((c) => c.id);
      if (!g.multi) {
        // เลือกอย่างเดียว: ใช้ค่าเริ่มต้น ถ้าบังคับเลือกและไม่มีค่าเริ่มต้น ใช้ตัวแรก
        init[g.id] = defaults.length ? [defaults[0]] : g.required && g.choices[0] ? [g.choices[0].id] : [];
      } else {
        init[g.id] = defaults;
      }
    }
    return init;
  });
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const choices = useMemo(
    () =>
      groups.flatMap((g) =>
        g.choices.filter((c) => (picked[g.id] || []).includes(c.id)).map((c) => ({ id: c.id, group: g.name, name: c.name, extra: c.extra }))
      ),
    [groups, picked]
  );
  const unit = Number(item.price) + choices.reduce((s, c) => s + Number(c.extra), 0);
  const missing = groups.find((g) => g.required && (picked[g.id] || []).length === 0);

  function toggle(g, c) {
    setPicked((p) => {
      const cur = p[g.id] || [];
      if (g.multi) return { ...p, [g.id]: cur.includes(c.id) ? cur.filter((x) => x !== c.id) : [...cur, c.id] };
      // เลือกอย่างเดียว: กดซ้ำเพื่อยกเลิกได้เฉพาะชุดที่ไม่บังคับ
      if (cur.includes(c.id)) return { ...p, [g.id]: g.required ? cur : [] };
      return { ...p, [g.id]: [c.id] };
    });
  }

  async function submit() {
    if (missing) return setErr(`กรุณาเลือก ${missing.name}`);
    setBusy(true);
    setErr('');
    try {
      if (onAdd) await onAdd(choices, qty, note.trim());
      else add(item, choices, qty, note);
      onClose();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose}>
      <div
        className="mx-auto max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-cream p-5 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold">{item.name}</h3>
            {item.description && <p className="mt-1 text-sm text-mocha">{item.description}</p>}
          </div>
          <button onClick={onClose} className="text-2xl leading-none text-mocha" aria-label="ปิด">×</button>
        </div>

        {groups.map((g) => (
          <div key={g.id} className="mt-4">
            <p className="mb-2 text-sm font-bold">
              {g.name}
              <span className="ml-2 text-xs font-semibold text-mocha">
                {g.required ? 'ต้องเลือก' : 'ไม่บังคับ'}
                {g.multi ? ' · เลือกได้หลายอย่าง' : ''}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {g.choices.map((c) => {
                const on = (picked[g.id] || []).includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggle(g, c)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${
                      on ? 'bg-espresso text-cream ring-espresso' : 'bg-white ring-latte'
                    }`}
                  >
                    {c.name}
                    {Number(c.extra) > 0 && <span className="ml-1 opacity-70">+{c.extra}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div className="mt-4">
          <label className="label" htmlFor="item-note">โน้ตถึงร้าน (ไม่บังคับ)</label>
          <input
            id="item-note"
            className="input"
            value={note}
            maxLength={100}
            onChange={(e) => setNote(e.target.value)}
            placeholder="เช่น หวานน้อยมาก, ไม่ใส่ฝา"
          />
        </div>

        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

        <div className="mt-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button className="btn btn-ghost h-10 w-10 !p-0 text-lg" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
            <span className="w-6 text-center font-bold">{qty}</span>
            <button className="btn btn-ghost h-10 w-10 !p-0 text-lg" onClick={() => setQty((q) => Math.min(20, q + 1))}>+</button>
          </div>
          <button className="btn btn-primary px-6" disabled={busy || !!missing} onClick={submit}>
            {confirmLabel} · {baht(unit * qty)}
          </button>
        </div>
      </div>
    </div>
  );
}
