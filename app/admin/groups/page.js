'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { jfetch } from '@/lib/client';
import { baht, optText, noteText } from '@/lib/util';

const LIFF_ID = process.env.NEXT_PUBLIC_LIFF_ID;
const linkOf = (code) => `https://liff.line.me/${LIFF_ID}/g/${code}`;
const STATUS = { open: 'กำลังรับเมนู', closed: 'ปิดรับแล้ว', submitted: 'ส่งเข้าร้านแล้ว', cancelled: 'ยกเลิก' };

// ฟีเจอร์ซ่อน: ไม่มีเมนูนำทาง เข้าได้จาก ตั้งค่า หรือพิมพ์ /admin/groups
export default function GroupsPage() {
  const [groups, setGroups] = useState([]);
  const [detail, setDetail] = useState(null); // { group, members, total }
  const [form, setForm] = useState({ title: '', location: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');

  const loadList = useCallback(async () => {
    const d = await jfetch('/api/admin/groups');
    setGroups(d.groups);
  }, []);

  const loadDetail = useCallback(async (id) => {
    setDetail(await jfetch(`/api/admin/groups/${id}`));
  }, []);

  useEffect(() => {
    loadList().catch(() => {});
  }, [loadList]);

  // รีเฟรชรายการของกลุ่มที่เปิดดูอยู่ทุก 5 วินาที
  useEffect(() => {
    if (!detail?.group) return;
    const id = detail.group.id;
    const t = setInterval(() => loadDetail(id).catch(() => {}), 5000);
    return () => clearInterval(t);
  }, [detail?.group?.id, loadDetail]); // eslint-disable-line

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { group } = await jfetch('/api/admin/groups', { method: 'POST', body: form });
      setForm({ title: '', location: '', note: '' });
      await loadList();
      await loadDetail(group.id);
    } catch (e2) {
      alert(e2.message);
    }
    setBusy(false);
  }

  async function act(action) {
    const label = { close: 'ปิดรับเมนู', reopen: 'เปิดรับเมนูอีกครั้ง', cancel: 'ยกเลิกออเดอร์กลุ่มนี้', submit: 'ส่งออเดอร์เข้าร้าน' }[action];
    const extra = action === 'submit' ? `\nรวม ${baht(detail.total)} จะเข้าสถานะ “กำลังทำ” และบันทึกเป็นรายรับทันที` : '';
    if (!confirm(`${label}?${extra}`)) return;
    setBusy(true);
    try {
      const r = await jfetch(`/api/admin/groups/${detail.group.id}`, { method: 'PATCH', body: { action } });
      if (action === 'submit') alert(`ส่งแล้ว เป็นออเดอร์ #${r.order_no} ดูได้ที่หน้า ออเดอร์`);
      await Promise.all([loadList(), loadDetail(detail.group.id)]);
    } catch (e) {
      alert(e.message);
    }
    setBusy(false);
  }

  async function copy(code) {
    try {
      await navigator.clipboard.writeText(linkOf(code));
      setCopied(code);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      prompt('คัดลอกลิงก์นี้', linkOf(code));
    }
  }

  const g = detail?.group;

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/settings" className="text-xs font-semibold text-mocha">← ตั้งค่า</Link>
        <h1 className="font-display text-xl font-bold">ออเดอร์กลุ่ม 👥</h1>
        <p className="text-sm text-mocha">สร้างลิงก์ให้เพื่อนร่วมงานเลือกเมนูกันเอง แล้วแอดมินส่งเข้าร้านเป็นออเดอร์เดียว</p>
      </div>

      {!LIFF_ID && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">ยังไม่ได้ตั้ง NEXT_PUBLIC_LIFF_ID ลิงก์แชร์จะใช้ไม่ได้</p>}

      <form onSubmit={create} className="card space-y-3">
        <p className="font-bold">สร้างออเดอร์กลุ่มใหม่</p>
        <div>
          <label className="label">ชื่อกลุ่ม</label>
          <input className="input" required maxLength={60} placeholder="เช่น ทีมออฟฟิศชั้น 12" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div>
          <label className="label">ที่ส่ง (ที่ทำงาน)</label>
          <input className="input" maxLength={120} placeholder="เช่น บริษัท … อาคาร … ชั้น …" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
        </div>
        <div>
          <label className="label">หมายเหตุ / เวลาส่ง</label>
          <input className="input" maxLength={200} placeholder="เช่น ส่งก่อน 10:00" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </div>
        <button className="btn btn-primary w-full" disabled={busy}>สร้างและรับลิงก์</button>
      </form>

      {g && (
        <section className="card space-y-3 ring-2 ring-caramel">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold">{g.title}</p>
              {g.location && <p className="text-xs text-mocha">📍 {g.location}</p>}
            </div>
            <span className="rounded-full bg-latte px-3 py-1 text-xs font-bold">{STATUS[g.status]}</span>
          </div>

          {g.status !== 'cancelled' && (
            <div className="space-y-2 rounded-xl bg-cream p-3">
              <p className="break-all text-xs text-mocha">{linkOf(g.code)}</p>
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-ghost" onClick={() => copy(g.code)}>{copied === g.code ? 'คัดลอกแล้ว ✓' : 'คัดลอกลิงก์'}</button>
                <a
                  className="btn btn-accent"
                  href={`https://line.me/R/share?text=${encodeURIComponent(`มาสั่งเครื่องดื่ม CAFT ด้วยกัน: ${g.title}\n${linkOf(g.code)}`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  แชร์ผ่านไลน์
                </a>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {detail.members.length === 0 && <p className="text-sm text-mocha">ยังไม่มีใครเลือกเมนู</p>}
            {detail.members.map((m, k) => (
              <div key={k} className="rounded-xl bg-cream p-3 text-sm">
                <div className="flex justify-between font-bold">
                  <span>{m.name}</span>
                  <span>{baht(m.total)}</span>
                </div>
                {m.items.map((i) => (
                  <p key={i.id} className="text-xs text-mocha">• {i.name}{optText(i) ? ` (${optText(i)})` : ''} × {i.qty}{noteText(i)}</p>
                ))}
              </div>
            ))}
          </div>
          <p className="text-right font-extrabold">รวม {baht(detail.total)}</p>

          {(g.status === 'open' || g.status === 'closed') && (
            <div className="flex flex-wrap gap-2">
              {g.status === 'open' ? (
                <button className="btn btn-ghost" disabled={busy} onClick={() => act('close')}>ปิดรับเมนู</button>
              ) : (
                <button className="btn btn-ghost" disabled={busy} onClick={() => act('reopen')}>เปิดรับอีกครั้ง</button>
              )}
              <button className="btn btn-primary" disabled={busy || detail.members.length === 0} onClick={() => act('submit')}>ส่งออเดอร์เข้าร้าน</button>
              <button className="btn btn-danger" disabled={busy} onClick={() => act('cancel')}>ยกเลิก</button>
            </div>
          )}
          {g.status === 'submitted' && <p className="text-sm text-mocha">ส่งแล้ว ติดตามสถานะที่หน้า “ออเดอร์”</p>}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-bold text-mocha">ออเดอร์กลุ่มล่าสุด</h2>
        {groups.map((x) => (
          <button key={x.id} className="card flex w-full items-center justify-between gap-3 text-left" onClick={() => loadDetail(x.id)}>
            <div className="min-w-0">
              <p className="truncate font-bold">{x.title}</p>
              <p className="text-xs text-mocha">{x.members} คน · {x.cups} แก้ว · {STATUS[x.status]}</p>
            </div>
            <p className="font-extrabold">{baht(x.total)}</p>
          </button>
        ))}
        {groups.length === 0 && <p className="py-4 text-center text-sm text-mocha">ยังไม่มีออเดอร์กลุ่ม</p>}
      </section>
    </div>
  );
}
