'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { jfetch } from '@/lib/client';
import { baht } from '@/lib/util';

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const [range, setRange] = useState('today');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let stop = false;
    const loadStats = () =>
      jfetch(`/api/admin/menu-stats?range=${range}`)
        .then((s) => !stop && setStats(s))
        .catch(() => {});
    loadStats();
    const t = setInterval(loadStats, 30000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [range]);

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
        <Link href="/admin/orders" className="block rounded-2xl bg-espresso p-4 font-bold text-cream">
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
      <section className="card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold">ยอดสั่งแต่ละเมนู</h2>
          <div className="flex gap-1">
            {[
              ['today', 'วันนี้'],
              ['7d', '7 วัน'],
              ['month', 'เดือนนี้'],
            ].map(([k, label]) => (
              <button key={k} onClick={() => setRange(k)} className={`rounded-full px-3 py-1 text-xs font-bold ${range === k ? 'bg-espresso text-cream' : 'bg-latte/60'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {!stats && <p className="text-sm text-mocha">กำลังโหลด…</p>}
        {stats && stats.items.length === 0 && <p className="py-4 text-center text-sm text-mocha">ยังไม่มีออเดอร์ที่ยืนยันแล้วในช่วงนี้</p>}
        {stats && stats.items.length > 0 && (
          <>
            <p className="text-xs text-mocha">รวม {stats.totalQty} แก้ว (delivery {stats.totalDelivery}) · ยอดหน้าร้าน {baht(stats.totalRevenue)} · นับเฉพาะออเดอร์ที่ยืนยันรับเงินแล้ว</p>
            <div className="space-y-2">
              {stats.items.slice(0, 15).map((i, idx) => (
                <div key={i.name}>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="truncate font-semibold">{idx + 1}. {i.name}</span>
                    <span className="shrink-0 font-bold">{i.qty} <span className="text-xs font-normal text-mocha">· ร้าน {i.shop} / delivery {i.delivery}</span></span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-latte/50">
                    <div className="h-2 rounded-full bg-caramel" style={{ width: `${Math.max(4, (i.qty / stats.items[0].qty) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
      <p className="text-center text-xs text-mocha">ยอดรวมของ Grab / LINE MAN ใส่ได้ที่เมนู “บัญชี”</p>
    </div>
  );
}
