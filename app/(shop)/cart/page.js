'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/CartProvider';
import { useLiff } from '@/components/LiffProvider';
import { baht } from '@/lib/util';

export default function CartPage() {
  const router = useRouter();
  const { lines, setQty, clear, total } = useCart();
  const { user, ready, error, api } = useLiff();
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (user?.displayName && !name) setName(user.displayName);
  }, [user]); // eslint-disable-line

  async function submit() {
    setBusy(true);
    setErr('');
    try {
      const { id } = await api('/api/orders', {
        method: 'POST',
        body: { name, location, note, items: lines.map((l) => ({ item_id: l.item_id, option: l.option, qty: l.qty })) },
      });
      clear();
      router.replace(`/order/${id}`);
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="p-8 text-center">
        <p className="text-mocha">ตะกร้ายังว่างอยู่</p>
        <Link href="/" className="btn btn-primary mt-4">ไปเลือกเมนู</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm font-semibold text-mocha">← เมนู</Link>
        <h1 className="font-display text-xl font-bold">ตะกร้า</h1>
        <span className="w-10" />
      </div>

      <div className="card divide-y divide-latte/70">
        {lines.map((l) => (
          <div key={l.key} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{l.name}</p>
              {l.option && <p className="text-xs text-mocha">{l.option}</p>}
              <p className="text-sm">{baht(l.unit)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button className="btn btn-ghost h-8 w-8 !p-0" onClick={() => setQty(l.key, l.qty - 1)}>−</button>
              <span className="w-5 text-center font-bold">{l.qty}</span>
              <button className="btn btn-ghost h-8 w-8 !p-0" onClick={() => setQty(l.key, Math.min(20, l.qty + 1))}>+</button>
            </div>
          </div>
        ))}
      </div>

      <div className="card space-y-3">
        <div>
          <label className="label">ชื่อที่ใช้เรียก</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
        </div>
        <div>
          <label className="label">ตึก / ห้อง หรือจุดนัดรับ</label>
          <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} placeholder="เช่น ตึก B ชั้น 5 ห้อง 512" />
        </div>
        <div>
          <label className="label">หมายเหตุ</label>
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="เช่น หวานน้อย" />
        </div>
      </div>

      {(err || error) && <p className="text-sm text-red-600">{err || error}</p>}

      <button className="btn btn-accent w-full py-4 text-base" disabled={busy || !ready || !user || !name.trim()} onClick={submit}>
        {busy ? 'กำลังสร้างออเดอร์…' : `สั่งซื้อ · ${baht(total)}`}
      </button>
      <p className="text-center text-xs text-mocha">หลังสั่งจะแสดง QR PromptPay ให้โอนและแนบสลิป</p>
    </div>
  );
}
