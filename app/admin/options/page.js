'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { jfetch } from '@/lib/client';

const blankChoice = () => ({ id: null, name: '', extra: '', is_default: false, is_available: true });
const EMPTY = { id: null, name: '', multi: false, required: true, choices: [blankChoice(), blankChoice()] };

export default function OptionsPage() {
  const [groups, setGroups] = useState([]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const d = await jfetch('/api/admin/option-groups');
    setGroups(d.groups);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const edit = (g) =>
    setForm({
      id: g.id,
      name: g.name,
      multi: g.multi,
      required: g.required,
      choices: g.choices.map((c) => ({ id: c.id, name: c.name, extra: Number(c.extra) || '', is_default: c.is_default, is_available: c.is_available })),
    });

  const setChoice = (i, patch) =>
    setForm((f) => ({ ...f, choices: f.choices.map((c, idx) => (idx === i ? { ...c, ...patch } : c)) }));

  // ชุดที่เลือกได้อย่างเดียว: ค่าเริ่มต้นมีได้แค่ 1 ตัว
  const setDefault = (i, on) =>
    setForm((f) => ({
      ...f,
      choices: f.choices.map((c, idx) => (idx === i ? { ...c, is_default: on } : !f.multi && on ? { ...c, is_default: false } : c)),
    }));

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { name: form.name, multi: form.multi, required: form.required, choices: form.choices };
      if (form.id) await jfetch(`/api/admin/option-groups/${form.id}`, { method: 'PUT', body });
      else await jfetch('/api/admin/option-groups', { method: 'POST', body });
      setForm(null);
      await load();
    } catch (e2) {
      alert(e2.message);
    }
    setBusy(false);
  }

  async function remove() {
    const g = groups.find((x) => x.id === form.id);
    const msg = g?.used_by ? `ชุดนี้ใช้กับ ${g.used_by} เมนู ลบแล้วจะหลุดจากเมนูเหล่านั้นด้วย ลบเลยไหม?` : `ลบ “${form.name}”?`;
    if (!confirm(msg)) return;
    try {
      await jfetch(`/api/admin/option-groups/${form.id}`, { method: 'DELETE' });
      setForm(null);
      await load();
    } catch (e) {
      alert(e.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/menu" className="text-xs font-semibold text-mocha">← เมนู</Link>
          <h1 className="font-display text-xl font-bold">ชุดตัวเลือก</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setForm({ ...EMPTY, choices: [blankChoice(), blankChoice()] })}>+ ชุดตัวเลือก</button>
      </div>

      <p className="text-sm text-mocha">
        สร้างครั้งเดียว แล้วไปติ๊กใช้กับเมนูไหนก็ได้ เช่น “เมล็ดกาแฟ”, “ความหวาน”, “แยกน้ำแข็ง”
      </p>

      {groups.length === 0 && <p className="py-8 text-center text-mocha">ยังไม่มีชุดตัวเลือก</p>}

      {groups.map((g) => (
        <button key={g.id} onClick={() => edit(g)} className="card block w-full space-y-2 text-left">
          <div className="flex items-start justify-between gap-2">
            <p className="font-bold">{g.name}</p>
            <p className="text-xs text-mocha">
              {g.required ? 'ต้องเลือก' : 'ไม่บังคับ'} · {g.multi ? 'เลือกได้หลายอย่าง' : 'เลือกอย่างเดียว'} · ใช้กับ {g.used_by} เมนู
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {g.choices.map((c) => (
              <span
                key={c.id}
                className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${c.is_available ? 'bg-white ring-latte' : 'bg-latte/50 text-mocha line-through ring-latte'}`}
              >
                {c.name}
                {Number(c.extra) > 0 && ` +${Number(c.extra)}`}
                {c.is_default && ' ★'}
              </span>
            ))}
          </div>
        </button>
      ))}

      {form && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40 sm:items-center" onClick={() => setForm(null)}>
          <form
            onSubmit={save}
            onClick={(e) => e.stopPropagation()}
            className="mx-auto max-h-[92dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-cream p-5 sm:rounded-3xl"
          >
            <h3 className="font-display text-lg font-bold">{form.id ? 'แก้ไขชุดตัวเลือก' : 'สร้างชุดตัวเลือก'}</h3>
            <div>
              <label className="label">ชื่อชุด</label>
              <input className="input" required placeholder="เช่น ความหวาน" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.required} onChange={(e) => setForm({ ...form, required: e.target.checked })} />
                ลูกค้าต้องเลือก
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.multi}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      multi: e.target.checked,
                      choices: e.target.checked ? f.choices : f.choices.map((c, i) => ({ ...c, is_default: i === f.choices.findIndex((x) => x.is_default) && c.is_default })),
                    }))
                  }
                />
                เลือกได้หลายอย่าง
              </label>
            </div>

            <div>
              <label className="label">ตัวเลือก (ราคาที่บวกเพิ่มเว้นว่างได้ · ★ = เลือกไว้ให้ก่อน)</label>
              <div className="space-y-2">
                {form.choices.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input className="input" placeholder="ชื่อ เช่น หวานน้อย" value={c.name} onChange={(e) => setChoice(i, { name: e.target.value })} />
                    <input className="input !w-20" type="number" min="0" step="1" placeholder="+฿" value={c.extra} onChange={(e) => setChoice(i, { extra: e.target.value })} />
                    <button type="button" className={`text-xl ${c.is_default ? 'text-caramel' : 'text-latte'}`} title="เลือกไว้ให้ก่อน" onClick={() => setDefault(i, !c.is_default)}>★</button>
                    <button
                      type="button"
                      className={`text-xs font-bold ${c.is_available ? 'text-emerald-700' : 'text-red-600'}`}
                      title="สลับมี/หมด"
                      onClick={() => setChoice(i, { is_available: !c.is_available })}
                    >
                      {c.is_available ? 'มี' : 'หมด'}
                    </button>
                    <button type="button" className="text-xl text-mocha" onClick={() => setForm((f) => ({ ...f, choices: f.choices.filter((_, idx) => idx !== i) }))}>×</button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-ghost mt-2" onClick={() => setForm((f) => ({ ...f, choices: [...f.choices, blankChoice()] }))}>
                + เพิ่มตัวเลือก
              </button>
            </div>

            <div className="flex gap-2 pt-2">
              <button type="button" className="btn btn-ghost flex-1" onClick={() => setForm(null)}>ยกเลิก</button>
              <button className="btn btn-primary flex-1" disabled={busy}>บันทึก</button>
            </div>
            {form.id && (
              <button type="button" className="btn btn-danger w-full" onClick={remove}>ลบชุดนี้</button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
