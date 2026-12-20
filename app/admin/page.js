'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { jfetch } from '@/lib/client';
import { baht } from '@/lib/util';

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setD(await jfetch('/api/admin/summary'));
    } catch {}
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  async function toggle() {
    setBusy(true);
    try {
      await jfetch('/api/admin/settings', { method: 'PATCH', body: { is_open: !d.settings.is_open } });
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!d) return <p className="text-center text-mocha">กำลังโหลด…</p>;
  const open = d.settings.is_open;

  return (
    <div className="space-y-4">
      <button
        onClick={toggle}
        disabled={busy}
        className={`w-full rounded-3xl p-6 text-left shadow-sm transition active:scale-[.99] ${open ? 'bg-emerald-500 text-white' : 'bg-latte text-espresso'}`}
      >
        <p className="text-sm font-semibold opacity-80">สถานะร้าน</p>
        <p className="font-display text-3xl font-bold">{open ? 'เปิดรับออเดอร์' : 'ร้านปิดอยู่'}</p>
        <p className="mt-1 text-sm opacity-80">แตะเพื่อ{open ? 'ปิดร้าน' : 'เปิดร้าน'}</p>
      </button>

      {d.pendingSlips > 0 && (
        <Link href="/admin/orders" className="block rounded-2xl bg-caramel p-4 font-bold text-white">
          🔔 มี {d.pendingSlips} ออเดอร์รอตรวจสลิป →
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="card">
          <p className="text-xs font-semibold text-mocha">รายรับสุทธิวันนี้</p>
          <p className="mt-1 text-2xl font-extrabold">{baht(d.income)}</p>
        </div>
        <div className="card">
          <p className="text-xs font-semibold text-mocha">ออเดอร์วันนี้</p>
          <p className="mt-1 text-2xl font-extrabold">{d.orders}</p>
        </div>
        <div className="card">
          <p className="text-xs font-semibold text-mocha">รายจ่ายวันนี้</p>
          <p className="mt-1 text-2xl font-extrabold">{baht(d.expense)}</p>
        </div>
        <div className="card">
          <p className="text-xs font-semibold text-mocha">กำไรวันนี้</p>
          <p className="mt-1 text-2xl font-extrabold">{baht(d.income - d.expense)}</p>
        </div>
      </div>
      <p className="text-center text-xs text-mocha">ยอดรวมของ Grab / LINE MAN ใส่ได้ที่เมนู “บัญชี”</p>
    </div>
  );
}
