'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { jfetch } from '@/lib/client';
import { baht, optText, noteText } from '@/lib/util';

let audioCtx = null;
function beep() {
  try {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.connect(g);
    g.connect(audioCtx.destination);
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.25, audioCtx.currentTime);
    o.start();
    o.stop(audioCtx.currentTime + 0.3);
  } catch {}
}

const GROUPS = [
  ['slip_uploaded', '🧾 รอตรวจสลิป'],
  ['pending_payment', '⏳ รอชำระเงิน'],
  ['preparing', '☕ กำลังทำ'],
  ['ready', '✅ พร้อมรับ'],
  ['completed', 'เสร็จสิ้นวันนี้'],
  ['cancelled', 'ยกเลิกวันนี้'],
];

const ACTIONS = {
  slip_uploaded: [
    ['preparing', 'ยืนยันรับเงิน', 'btn-primary'],
    ['pending_payment', 'สลิปไม่ถูกต้อง', 'btn-ghost'],
    ['cancelled', 'ยกเลิก', 'btn-danger'],
  ],
  pending_payment: [['cancelled', 'ยกเลิก', 'btn-danger']],
  preparing: [['ready', 'พร้อมรับ', 'btn-accent']],
  ready: [['completed', 'รับแล้ว / เสร็จสิ้น', 'btn-primary']],
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [sound, setSound] = useState(false);
  const [busy, setBusy] = useState('');
  const seen = useRef(null);
  const soundRef = useRef(false);
  soundRef.current = sound;

  const load = useCallback(async () => {
    try {
      const { orders } = await jfetch('/api/admin/orders');
      setOrders(orders);
      const ids = new Set(orders.filter((o) => o.status === 'slip_uploaded').map((o) => o.id));
      if (seen.current && [...ids].some((id) => !seen.current.has(id)) && soundRef.current) beep();
      seen.current = ids;
    } catch {}
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  async function setStatus(o, status) {
    if (status === 'cancelled' && !confirm(`ยกเลิกออเดอร์ #${o.order_no}?`)) return;
    setBusy(o.id);
    try {
      await jfetch(`/api/admin/orders/${o.id}`, { method: 'PATCH', body: { status } });
      await load();
    } catch (e) {
      alert(e.message);
    }
    setBusy('');
  }

  function enableSound() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    setSound(true);
    beep();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-bold">ออเดอร์</h1>
        <button className={`btn ${sound ? 'btn-primary' : 'btn-ghost'}`} onClick={sound ? () => setSound(false) : enableSound}>
          {sound ? '🔔 เสียงเปิดอยู่' : '🔕 เปิดเสียงแจ้งเตือน'}
        </button>
      </div>

      {GROUPS.map(([status, title]) => {
        const list = orders.filter((o) => o.status === status);
        if (list.length === 0) return null;
        return (
          <section key={status} className="space-y-2">
            <h2 className="text-sm font-bold text-mocha">{title} ({list.length})</h2>
            {list.map((o) => (
              <div key={o.id} className="card space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold">
                      #{o.order_no} · {o.customer_name}
                      {o.is_group && <span className="ml-2 rounded-full bg-caramel px-2 py-0.5 text-xs text-white">กลุ่ม</span>}
                    </p>
                    {o.location && <p className="text-xs text-mocha">📍 {o.location}</p>}
                    <p className="text-xs text-mocha">
                      {new Date(o.created_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' })}
                    </p>
                  </div>
                  <p className="text-lg font-extrabold">{baht(o.total)}</p>
                </div>
                <ul className="text-sm">
                  {o.order_items.map((i, k) => (
                    <li key={k}>
                      • {i.name}{optText(i) ? ` (${optText(i)})` : ''} × {i.qty}{noteText(i)}
                      {i.member && <span className="text-xs text-mocha"> — {i.member}</span>}
                    </li>
                  ))}
                </ul>
                {o.note && <p className="rounded-lg bg-latte/50 px-3 py-1.5 text-sm">📝 {o.note}</p>}
                {o.slip_url && status === 'slip_uploaded' && (
                  <a href={o.slip_url} target="_blank" rel="noreferrer">
                    <img src={o.slip_url} alt="สลิป" className="max-h-56 rounded-xl object-contain ring-1 ring-latte" />
                  </a>
                )}
                {ACTIONS[status] && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {ACTIONS[status].map(([next, label, cls]) => (
                      <button key={next} disabled={busy === o.id} className={`btn ${cls}`} onClick={() => setStatus(o, next)}>
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        );
      })}
      {orders.length === 0 && <p className="py-10 text-center text-mocha">ยังไม่มีออเดอร์ 🐾</p>}
    </div>
  );
}
