'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { compressImage, jfetch } from '@/lib/client';
import { baht } from '@/lib/util';

const EMPTY = { id: null, category_id: '', name: '', description: '', price: '', image_url: '', group_ids: [], is_available: true };

export default function MenuPage() {
  const [cats, setCats] = useState([]);
  const [items, setItems] = useState([]);
  const [groups, setGroups] = useState([]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const d = await jfetch('/api/admin/menu');
    setCats(d.categories);
    setItems(d.items);
    setGroups(d.groups);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (e) {
      alert(e.message);
    }
    setBusy(false);
  };

  const addCategory = () => {
    const name = prompt('ชื่อหมวดใหม่ เช่น กาแฟ, ชา, เบเกอรี่');
    if (name) run(() => jfetch('/api/admin/categories', { method: 'POST', body: { name, sort: cats.length } }));
  };
  const renameCategory = (c) => {
    const name = prompt('แก้ชื่อหมวด', c.name);
    if (name) run(() => jfetch(`/api/admin/categories/${c.id}`, { method: 'PATCH', body: { name } }));
  };
  const deleteCategory = (c) => {
    if (confirm(`ลบหมวด “${c.name}”?`)) run(() => jfetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' }));
  };
  const toggleAvail = (it) =>
    run(() => jfetch(`/api/admin/items/${it.id}`, { method: 'PATCH', body: { is_available: !it.is_available } }));

  const edit = (it) =>
    setForm({
      id: it.id,
      category_id: it.category_id,
      name: it.name,
      description: it.description,
      price: it.price,
      image_url: it.image_url || '',
      group_ids: it.group_ids || [],
      is_available: it.is_available,
    });

  const toggleGroup = (gid) =>
    setForm((f) => ({ ...f, group_ids: f.group_ids.includes(gid) ? f.group_ids.filter((x) => x !== gid) : [...f.group_ids, gid] }));

  async function save(e) {
    e.preventDefault();
    const body = {
      category_id: form.category_id,
      name: form.name,
      description: form.description,
      price: form.price,
      image_url: form.image_url,
      is_available: form.is_available,
      group_ids: form.group_ids,
    };
    await run(() =>
      form.id
        ? jfetch(`/api/admin/items/${form.id}`, { method: 'PATCH', body })
        : jfetch('/api/admin/items', { method: 'POST', body })
    );
    setForm(null);
  }

  async function upload(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', await compressImage(f, 800));
      const { url } = await jfetch('/api/admin/upload', { method: 'POST', body: fd });
      setForm((s) => ({ ...s, image_url: url }));
    } catch (e2) {
      alert(e2.message);
    }
    setBusy(false);
  }

  const groupName = (id) => groups.find((g) => g.id === id)?.name;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-bold">จัดการเมนู</h1>
        <div className="flex gap-2">
          <button className="btn btn-ghost" onClick={addCategory}>+ หมวด</button>
          <button
            className="btn btn-primary"
            disabled={cats.length === 0}
            onClick={() => setForm({ ...EMPTY, category_id: cats[0]?.id })}
          >
            + เมนู
          </button>
        </div>
      </div>

      <Link href="/admin/options" className="card flex items-center justify-between text-sm font-bold">
        <span>🧩 จัดการชุดตัวเลือก (เมล็ดกาแฟ, ความหวาน, น้ำแข็ง …)</span>
        <span>→</span>
      </Link>

      {cats.length === 0 && <p className="py-10 text-center text-mocha">เริ่มจากกด “+ หมวด” เพื่อสร้างหมวดแรก</p>}

      {cats.map((c) => (
        <section key={c.id} className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold">{c.name}</h2>
            <div className="flex gap-3 text-xs font-semibold text-mocha">
              <button onClick={() => renameCategory(c)}>แก้ชื่อ</button>
              <button onClick={() => deleteCategory(c)}>ลบ</button>
            </div>
          </div>
          {items.filter((i) => i.category_id === c.id).map((it) => (
            <div key={it.id} className={`card flex items-center gap-3 ${it.is_available ? '' : 'opacity-60'}`}>
              {it.image_url && <img src={it.image_url} alt="" className="h-12 w-12 rounded-lg object-cover" />}
              <button className="min-w-0 flex-1 text-left" onClick={() => edit(it)}>
                <p className="font-bold">{it.name}</p>
                <p className="truncate text-xs text-mocha">
                  {baht(it.price)}
                  {it.group_ids?.length > 0 && ` · ${it.group_ids.map(groupName).filter(Boolean).join(', ')}`}
                </p>
              </button>
              <button className={`btn ${it.is_available ? 'btn-ghost' : 'btn-danger'}`} onClick={() => toggleAvail(it)}>
                {it.is_available ? 'มีขาย' : 'หมด'}
              </button>
            </div>
          ))}
        </section>
      ))}

      {form && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40 sm:items-center" onClick={() => setForm(null)}>
          <form
            onSubmit={save}
            onClick={(e) => e.stopPropagation()}
            className="mx-auto max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-cream p-5 sm:rounded-3xl"
          >
            <h3 className="font-display text-lg font-bold">{form.id ? 'แก้ไขเมนู' : 'เพิ่มเมนู'}</h3>
            <div>
              <label className="label">หมวด</label>
              <select className="input" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">ชื่อเมนู</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">ราคา (บาท)</label>
              <input className="input" type="number" min="0" step="1" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="label">คำอธิบาย</label>
              <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            <div>
              <label className="label">ชุดตัวเลือกที่ใช้กับเมนูนี้</label>
              {groups.length === 0 ? (
                <p className="rounded-xl bg-white p-3 text-xs text-mocha">
                  ยังไม่มีชุดตัวเลือก สร้างได้ที่หน้า “จัดการชุดตัวเลือก” แล้วกลับมาติ๊กเลือกที่นี่
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {groups.map((g) => {
                    const on = form.group_ids.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGroup(g.id)}
                        className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${
                          on ? 'bg-espresso text-cream ring-espresso' : 'bg-white ring-latte'
                        }`}
                      >
                        {on ? '✓ ' : ''}{g.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="label">รูปเมนู</label>
              {form.image_url && <img src={form.image_url} alt="" className="mb-2 h-24 rounded-lg object-cover" />}
              <input type="file" accept="image/*" onChange={upload} className="text-sm" />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.is_available} onChange={(e) => setForm({ ...form, is_available: e.target.checked })} />
              มีขายอยู่
            </label>
            <div className="flex gap-2 pt-2">
              <button type="button" className="btn btn-ghost flex-1" onClick={() => setForm(null)}>ยกเลิก</button>
              <button className="btn btn-primary flex-1" disabled={busy}>บันทึก</button>
            </div>
            {form.id && (
              <button
                type="button"
                className="btn btn-danger w-full"
                onClick={async () => {
                  if (confirm(`ลบ “${form.name}”?`)) {
                    await run(() => jfetch(`/api/admin/items/${form.id}`, { method: 'DELETE' }));
                    setForm(null);
                  }
                }}
              >
                ลบเมนูนี้
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
