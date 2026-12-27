'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLiff } from '@/components/LiffProvider';
import ItemSheet from '@/components/ItemSheet';
import { baht, optText, noteText } from '@/lib/util';

// หน้าสั่งแบบกลุ่ม: เปิดผ่านลิงก์ที่แอดมินแชร์เท่านั้น ไม่มีทางเข้าจากหน้าเมนูปกติ
export default function GroupPage() {
  const { code } = useParams();
  const { ready, user, api } = useLiff();
  const [menu, setMenu] = useState(null);
  const [state, setState] = useState(null); // { group, items, total }
  const [err, setErr] = useState('');
  const [picked, setPicked] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      setState(await api(`/api/groups/${code}`));
      setErr('');
    } catch (e) {
      setErr(e.message);
    }
  }, [api, code]);

  useEffect(() => {
    fetch('/api/menu')
      .then((r) => r.json())
      .then((d) => setMenu(d.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!ready || !user) return;
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [ready, user, load]);

  async function addItem(choices, qty, note) {
    await api(`/api/groups/${code}/items`, {
      method: 'POST',
      body: { item_id: picked.id, choices: choices.map((c) => c.id), qty, note },
    });
    await load();
  }

  async function remove(id) {
    setBusyId(id);
    try {
      await api(`/api/groups/${code}/items/${id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setErr(e.message);
    }
    setBusyId(null);
  }

  if (err && !state) return <p className="p-6 text-center text-red-600">{err}</p>;
  if (!state || !menu) return <p className="p-6 text-center text-mocha">กำลังโหลด…</p>;

  const { group, items, total } = state;
  const open = group.status === 'open';
  const mine = items.filter((i) => i.mine);
  const others = items.filter((i) => !i.mine);
  const myTotal = mine.reduce((s, i) => s + Number(i.unit_price) * i.qty, 0);

  return (
    <>
      <header className="bg-espresso px-5 pb-6 pt-8 text-cream">
        <p className="text-xs font-semibold opacity-70">สั่งรวมกัน 👥</p>
        <h1 className="font-display text-2xl font-bold">{group.title}</h1>
        {group.location && <p className="mt-1 text-sm opacity-80">📍 ส่งที่ {group.location}</p>}
        <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${open ? 'bg-emerald-400 text-emerald-950' : 'bg-latte text-espresso'}`}>
          {open ? 'กำลังรับเมนู' : group.status === 'submitted' ? 'ส่งออเดอร์เข้าร้านแล้ว' : 'ปิดรับเมนูแล้ว'}
        </span>
      </header>

      <div className="space-y-4 p-4">
        {group.note && <p className="rounded-xl bg-latte/60 px-4 py-2 text-sm">📝 {group.note}</p>}

        <section className="space-y-2">
          <h2 className="font-display font-bold">รายการของคุณ</h2>
          {mine.length === 0 && <p className="card text-sm text-mocha">ยังไม่ได้เลือกเมนู</p>}
          {mine.map((i) => (
            <div key={i.id} className="card flex items-center gap-3 !py-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{i.name} × {i.qty}</p>
                {optText(i) && <p className="truncate text-xs text-mocha">{optText(i)}</p>}
                {i.note && <p className="truncate text-xs text-mocha">📝 {i.note}</p>}
              </div>
              <p className="font-semibold">{baht(i.unit_price * i.qty)}</p>
              {open && (
                <button className="text-xl text-mocha" disabled={busyId === i.id} onClick={() => remove(i.id)} aria-label="ลบ">×</button>
              )}
            </div>
          ))}
          {mine.length > 0 && <p className="text-right text-sm font-bold">รวมของคุณ {baht(myTotal)}</p>}
        </section>

        {others.length > 0 && (
          <section className="space-y-1">
            <h2 className="font-display font-bold">เพื่อน ๆ สั่งแล้ว ({others.length})</h2>
            <div className="card space-y-1 text-sm">
              {others.map((i) => (
                <div key={i.id} className="flex justify-between gap-2">
                  <span className="truncate">{i.member_name}: {i.name}{optText(i) ? ` (${optText(i)})` : ''} × {i.qty}{noteText(i)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <p className="text-center text-sm text-mocha">ทั้งกลุ่ม {items.reduce((s, i) => s + i.qty, 0)} แก้ว · {baht(total)}</p>

        {open ? (
          <>
            <h2 className="font-display font-bold">เลือกเมนู</h2>
            {menu.map((c) => (
              <section key={c.id} className="space-y-2">
                <h3 className="text-sm font-bold text-mocha">{c.name}</h3>
                {c.items.map((it) => (
                  <button
                    key={it.id}
                    disabled={!it.is_available}
                    onClick={() => setPicked(it)}
                    className="card flex w-full items-center gap-3 text-left disabled:opacity-50"
                  >
                    {it.image_url && <img src={it.image_url} alt="" className="h-14 w-14 rounded-xl object-cover" />}
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{it.name}</p>
                      {!it.is_available && <p className="text-xs font-semibold text-red-600">หมด</p>}
                    </div>
                    <p className="font-bold">{baht(it.price)}</p>
                  </button>
                ))}
              </section>
            ))}
          </>
        ) : (
          <p className="card text-center text-sm">
            {group.status === 'submitted' ? 'ออเดอร์นี้ส่งเข้าร้านเรียบร้อยแล้ว ขอบคุณที่สั่งกับ CAFT 🐾' : 'ปิดรับเมนูแล้ว รอแอดมินส่งออเดอร์เข้าร้าน'}
          </p>
        )}
        {err && <p className="text-center text-sm text-red-600">{err}</p>}
      </div>

      {picked && <ItemSheet item={picked} onClose={() => setPicked(null)} onAdd={addItem} confirmLabel="เพิ่มเข้ากลุ่ม" />}
    </>
  );
}
