'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/CartProvider';
import { useLiff } from '@/components/LiffProvider';
import { useProfile } from '@/components/ProfileProvider';
import { baht } from '@/lib/util';

export default function CartPage() {
  const router = useRouter();
  const { lines, setQty, clear, total } = useCart();
  const { user, ready, error, api } = useLiff();
  const { profile, edit } = useProfile();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit() {
    setBusy(true);
    setErr('');
    try {
      const { id } = await api('/api/orders', {
        method: 'POST',
        body: {
          note,
          items: lines.map((l) => ({ item_id: l.item_id, choices: l.choices.map((c) => c.id), qty: l.qty, note: l.note })),
        },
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
    <div className="space-y-4 pb-4">
      <div className="flex items-center justify-between px-4 pt-4">
        <Link href="/" className="text-sm font-semibold text-mocha">← เมนู</Link>
        <h1 className="font-display text-xl font-bold">ตะกร้า</h1>
        <span className="w-10" />
      </div>
      <div className="space-y-4 px-4">

      <div className="card divide-y divide-latte/70">
        {lines.map((l) => (
          <div key={l.key} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{l.name}</p>
              {l.choices.length > 0 && <p className="text-xs text-mocha">{l.choices.map((c) => c.name).join(' · ')}</p>}
              {l.note && <p className="text-xs text-mocha">📝 {l.note}</p>}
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
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label !mb-0">ส่งที่</p>
            {profile ? (
              <p className="font-bold">📍 {profile.building}</p>
            ) : (
              <p className="text-sm text-mocha">ยังไม่ได้เลือกตึก</p>
            )}
          </div>
          <button className="btn btn-ghost" onClick={edit}>{profile ? 'เปลี่ยนตึก' : 'เลือกตึก'}</button>
        </div>
        <div>
          <label className="label">หมายเหตุ</label>
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="เช่น ฝากไว้หน้าห้อง" />
        </div>
      </div>

      {(err || error) && <p className="text-sm text-red-600">{err || error}</p>}

      <button className="btn btn-order w-full py-4" disabled={busy || !ready || !user || !profile} onClick={submit}>
        {busy ? 'กำลังสร้างออเดอร์…' : `สั่งซื้อ · ${baht(total)}`}
      </button>
      <p className="text-center text-xs text-mocha">หลังสั่งจะแสดง QR PromptPay ให้โอนและแนบสลิป</p>
      </div>
    </div>
  );
}
