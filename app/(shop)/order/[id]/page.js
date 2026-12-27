'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { useLiff } from '@/components/LiffProvider';
import { compressImage } from '@/lib/client';
import { baht, optText, noteText, STATUS } from '@/lib/util';

const STEPS = ['pending_payment', 'slip_uploaded', 'preparing', 'ready', 'completed'];

export default function OrderPage() {
  const { id } = useParams();
  const { ready, user, api, liff } = useLiff();
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!ready || !user) return;
    let stop = false;
    const load = async () => {
      try {
        const d = await api(`/api/orders/${id}`);
        if (!stop) setOrder(d);
      } catch (e) {
        if (!stop) setErr(e.message);
      }
    };
    load();
    const t = setInterval(load, 5000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [ready, user, id, api]);

  async function onFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    setErr('');
    try {
      const file = await compressImage(f);
      const fd = new FormData();
      fd.append('file', file);
      await api(`/api/orders/${id}/slip`, { method: 'POST', body: fd });
      setOrder((o) => ({ ...o, status: 'slip_uploaded', qr_payload: null }));

      // ส่งข้อความเข้าแชท LINE OA ในนามลูกค้า (ใช้ได้เมื่อเปิด LIFF จากในแชท/Rich Menu)
      try {
        const type = liff?.getContext?.()?.type;
        if (liff?.isInClient?.() && ['utou', 'room', 'group'].includes(type)) {
          const lines = order.order_items.map((i) => `• ${i.name}${optText(i) ? ` (${optText(i)})` : ''} x${i.qty}${noteText(i)}`).join('\n');
          await liff.sendMessages([
            { type: 'text', text: `🧾 ออเดอร์ #${order.order_no}\n${lines}\nรวม ${baht(order.total)} (โอนแล้ว แนบสลิปในระบบ)` },
          ]);
        }
      } catch {
        /* ไม่เป็นไร ออเดอร์เข้าระบบแล้ว */
      }
    } catch (e2) {
      setErr(e2.message);
    }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = '';
  }

  if (err && !order) return <p className="p-6 text-center text-red-600">{err}</p>;
  if (!order) return <p className="p-6 text-center text-mocha">กำลังโหลด…</p>;

  const cancelled = order.status === 'cancelled';
  const stepIdx = STEPS.indexOf(order.status);

  return (
    <div className="space-y-4 p-4">
      <div className="text-center">
        <p className="text-sm text-mocha">ออเดอร์ของ {order.customer_name}</p>
        <h1 className="font-display text-3xl font-bold">#{order.order_no}</h1>
        <span className={`mt-2 inline-block rounded-full px-4 py-1 text-sm font-bold ${cancelled ? 'bg-red-100 text-red-700' : 'bg-caramel text-white'}`}>
          {STATUS[order.status]}
        </span>
      </div>

      {!cancelled && (
        <div className="flex gap-1">
          {STEPS.map((s, i) => (
            <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= stepIdx ? 'bg-caramel' : 'bg-latte'}`} />
          ))}
        </div>
      )}

      {order.status === 'pending_payment' && (
        <div className="card space-y-3 text-center">
          {order.qr_payload ? (
            <>
              <p className="font-bold">สแกนจ่ายผ่าน PromptPay</p>
              <div className="mx-auto w-fit rounded-xl bg-white p-3 ring-1 ring-latte">
                <QRCodeSVG value={order.qr_payload} size={220} />
              </div>
              <p className="text-2xl font-extrabold">{baht(order.total)}</p>
              <p className="text-xs text-mocha">แคปหน้าจอ/บันทึก QR แล้วเปิดในแอปธนาคารเพื่อจ่าย จากนั้นแนบสลิปด้านล่าง</p>
            </>
          ) : (
            <p className="text-sm text-red-600">ร้านยังไม่ได้ตั้งค่า PromptPay กรุณาทักแชทร้าน</p>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          <button className="btn btn-accent w-full" disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? 'กำลังอัปโหลด…' : '📎 แนบสลิปการโอน'}
          </button>
        </div>
      )}

      {order.status === 'slip_uploaded' && (
        <p className="card text-center text-sm">ร้านได้รับสลิปแล้ว กำลังตรวจสอบ… หน้านี้จะอัปเดตเองเมื่อมีความคืบหน้า</p>
      )}
      {order.status === 'preparing' && <p className="card text-center text-sm">ยืนยันการชำระเงินแล้ว ☕ ร้านกำลังทำเครื่องดื่มให้</p>}
      {order.status === 'ready' && (
        <p className="card text-center text-sm font-bold">เครื่องดื่มพร้อมรับแล้ว 🐾 {order.location && `(${order.location})`}</p>
      )}
      {cancelled && <p className="card text-center text-sm">ออเดอร์นี้ถูกยกเลิก ทักแชทร้านได้หากมีข้อสงสัย</p>}

      <div className="card">
        {order.order_items.map((i, k) => (
          <div key={k} className="flex justify-between py-1 text-sm">
            <span>{i.name}{optText(i) ? ` (${optText(i)})` : ''} × {i.qty}{noteText(i)}</span>
            <span>{baht(i.unit_price * i.qty)}</span>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t border-latte pt-2 font-bold">
          <span>รวม</span>
          <span>{baht(order.total)}</span>
        </div>
      </div>

      {err && <p className="text-center text-sm text-red-600">{err}</p>}
      <Link href="/" className="btn btn-ghost w-full">กลับไปหน้าเมนู</Link>
    </div>
  );
}
