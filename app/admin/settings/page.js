'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { jfetch } from '@/lib/client';

export default function SettingsPage() {
  const router = useRouter();
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    jfetch('/api/admin/settings').then((d) => setS(d.settings));
  }, []);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      const { settings } = await jfetch('/api/admin/settings', {
        method: 'PATCH',
        body: {
          shop_name: s.shop_name,
          closed_message: s.closed_message,
          promptpay_id: s.promptpay_id,
          buildings: String(s.buildingsText ?? (s.buildings || []).join(', ')).split(','),
        },
      });
      setS(settings);
      setMsg('บันทึกแล้ว ✓');
    } catch (e2) {
      setMsg(e2.message);
    }
    setBusy(false);
  }

  async function testNotify() {
    setMsg('');
    try {
      await jfetch('/api/admin/test-notify', { method: 'POST' });
      setMsg('ส่งข้อความทดสอบแล้ว เช็คไลน์ดูนะ');
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function logout() {
    await jfetch('/api/admin/logout', { method: 'POST' });
    router.replace('/admin/login');
  }

  if (!s) return <p className="text-center text-mocha">กำลังโหลด…</p>;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-xl font-bold">ตั้งค่า</h1>
      <form onSubmit={save} className="card space-y-3">
        <div>
          <label className="label">ชื่อร้าน</label>
          <input className="input" value={s.shop_name} onChange={(e) => setS({ ...s, shop_name: e.target.value })} />
        </div>
        <div>
          <label className="label">เบอร์ PromptPay / เลขบัตรประชาชน / เลขนิติบุคคล (ตัวเลขล้วน)</label>
          <input className="input" inputMode="numeric" value={s.promptpay_id} onChange={(e) => setS({ ...s, promptpay_id: e.target.value })} />
        </div>
        <div>
          <label className="label">ตึกที่ส่งได้ (คั่นด้วยเครื่องหมายจุลภาค)</label>
          <input
            className="input"
            value={s.buildingsText ?? (s.buildings || []).join(', ')}
            onChange={(e) => setS({ ...s, buildingsText: e.target.value })}
            placeholder="ตึก A, ตึก B"
          />
        </div>
        <div>
          <label className="label">ข้อความตอนร้านปิด</label>
          <input className="input" value={s.closed_message} onChange={(e) => setS({ ...s, closed_message: e.target.value })} />
        </div>
        <button className="btn btn-primary w-full" disabled={busy}>บันทึก</button>
      </form>

      <Link href="/admin/groups" className="btn btn-ghost w-full">👥 ออเดอร์กลุ่ม (ส่งที่ทำงาน)</Link>
      <button className="btn btn-ghost w-full" onClick={testNotify}>🔔 ทดสอบแจ้งเตือนเข้าไลน์</button>
      {msg && <p className="text-center text-sm text-mocha">{msg}</p>}
      <button className="btn btn-danger w-full" onClick={logout}>ออกจากระบบ</button>
    </div>
  );
}
