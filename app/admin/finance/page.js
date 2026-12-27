'use client';

import { useCallback, useEffect, useState } from 'react';
import { jfetch } from '@/lib/client';
import { baht, bkkDate, SOURCE } from '@/lib/util';

const EXPENSE_CATS = ['วัตถุดิบ', 'เมล็ดกาแฟ/ชา', 'บรรจุภัณฑ์', 'อุปกรณ์', 'ค่าที่/ค่าเช่า', 'การตลาด', 'อื่น ๆ'];
const sum = (rows, f) => rows.reduce((a, r) => a + Number(f(r)), 0);

export default function FinancePage() {
  const [month, setMonth] = useState(() => bkkDate().slice(0, 7));
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState('delivery');
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState([]);
  const [qtys, setQtys] = useState({});
  const [f, setF] = useState({ entry_date: bkkDate(), source: 'grab', category: EXPENSE_CATS[0], amount: '', fee: '', orders_count: '', note: '' });

  const load = useCallback(async () => {
    const d = await jfetch(`/api/admin/ledger?month=${month}`);
    setRows(d.entries);
  }, [month]);
  useEffect(() => {
    load().catch(() => {});
  }, [load]);
  useEffect(() => {
    jfetch('/api/admin/menu').then((d) => setMenu(d.items || [])).catch(() => {});
  }, []);
  const itemsPicked = menu
    .filter((m) => Number(qtys[m.id]) > 0)
    .map((m) => ({ item_id: m.id, name: m.name, qty: Number(qtys[m.id]) }));

  const income = rows.filter((r) => r.kind === 'income');
  const expenses = rows.filter((r) => r.kind === 'expense');
  const gross = sum(income, (r) => r.amount);
  const fees = sum(income, (r) => r.fee);
  const net = gross - fees;
  const expense = sum(expenses, (r) => r.amount);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await jfetch('/api/admin/ledger', {
        method: 'POST',
        body: {
          kind: tab === 'expense' ? 'expense' : 'income',
          source: tab === 'expense' ? 'other' : f.source,
          category: tab === 'expense' ? f.category : `ยอด ${SOURCE[f.source]}`,
          entry_date: f.entry_date,
          amount: f.amount,
          fee: tab === 'expense' ? 0 : f.fee,
          orders_count: tab === 'expense' ? 0 : f.orders_count,
          note: f.note,
          items: tab === 'expense' ? [] : itemsPicked,
        },
      });
      setF({ ...f, amount: '', fee: '', orders_count: '', note: '' });
      setQtys({});
      await load();
    } catch (e2) {
      alert(e2.message);
    }
    setBusy(false);
  }

  async function remove(r) {
    if (!confirm('ลบรายการนี้?')) return;
    try {
      await jfetch(`/api/admin/ledger/${r.id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      alert(e.message);
    }
  }

  const bySource = Object.keys(SOURCE)
    .map((k) => {
      const rs = income.filter((r) => r.source === k);
      return { k, gross: sum(rs, (r) => r.amount), fee: sum(rs, (r) => r.fee), orders: sum(rs, (r) => r.orders_count) };
    })
    .filter((s) => s.gross > 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-bold">บัญชีรายรับรายจ่าย</h1>
        <input type="month" className="input !w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="card">
          <p className="text-xs font-semibold text-mocha">รายรับสุทธิ</p>
          <p className="text-xl font-extrabold">{baht(net)}</p>
          {fees > 0 && <p className="text-xs text-mocha">ยอดขาย {baht(gross)} − ค่าหัก {baht(fees)}</p>}
        </div>
        <div className="card">
          <p className="text-xs font-semibold text-mocha">รายจ่าย</p>
          <p className="text-xl font-extrabold">{baht(expense)}</p>
        </div>
        <div className={`card col-span-2 ${net - expense >= 0 ? 'bg-emerald-50' : 'bg-red-50'}`}>
          <p className="text-xs font-semibold text-mocha">กำไร / ขาดทุน</p>
          <p className="text-2xl font-extrabold">{baht(net - expense)}</p>
        </div>
      </div>

      {bySource.length > 0 && (
        <div className="card space-y-1 text-sm">
          <p className="mb-1 font-bold">แยกตามช่องทาง</p>
          {bySource.map((s) => (
            <div key={s.k} className="flex justify-between">
              <span>{SOURCE[s.k]}{s.orders > 0 && ` (${s.orders} ออเดอร์)`}</span>
              <span className="font-semibold">{baht(s.gross - s.fee)}</span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="card space-y-3">
        <div className="flex gap-2">
          <button type="button" className={`btn flex-1 ${tab === 'delivery' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('delivery')}>
            ยอด Delivery
          </button>
          <button type="button" className={`btn flex-1 ${tab === 'expense' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('expense')}>
            รายจ่าย
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">วันที่</label>
            <input type="date" className="input" required value={f.entry_date} onChange={(e) => setF({ ...f, entry_date: e.target.value })} />
          </div>
          {tab === 'delivery' ? (
            <div>
              <label className="label">แพลตฟอร์ม</label>
              <select className="input" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}>
                <option value="grab">Grab</option>
                <option value="lineman">LINE MAN</option>
                <option value="other">อื่น ๆ</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="label">หมวดรายจ่าย</label>
              <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
                {EXPENSE_CATS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="label">{tab === 'delivery' ? 'ยอดขายรวม (บาท)' : 'จำนวนเงิน (บาท)'}</label>
            <input type="number" min="0" step="0.01" required className="input" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
          </div>
          {tab === 'delivery' && (
            <>
              <div>
                <label className="label">ค่าหัก GP/ค่าธรรมเนียม (บาท)</label>
                <input type="number" min="0" step="0.01" className="input" placeholder="0" value={f.fee} onChange={(e) => setF({ ...f, fee: e.target.value })} />
              </div>
              <div>
                <label className="label">จำนวนออเดอร์</label>
                <input type="number" min="0" className="input" value={f.orders_count} onChange={(e) => setF({ ...f, orders_count: e.target.value })} />
              </div>
            </>
          )}
          <div className={tab === 'delivery' ? '' : 'col-span-2'}>
            <label className="label">หมายเหตุ</label>
            <input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </div>
        </div>
        {tab === 'delivery' && menu.length > 0 && (
          <div>
            <p className="label">ยอดสั่งแต่ละเมนู (ไม่บังคับ)</p>
            <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-latte p-2">
              {menu.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{m.name}</span>
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    aria-label={`จำนวน ${m.name}`}
                    className="input !w-20 !py-1.5 text-center"
                    placeholder="0"
                    value={qtys[m.id] ?? ''}
                    onChange={(e) => setQtys({ ...qtys, [m.id]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            {itemsPicked.length > 0 && (
              <p className="mt-1 text-xs text-mocha">รวม {itemsPicked.reduce((s, i) => s + i.qty, 0)} แก้ว จะไปแสดงในสถิติเมนูที่หน้าภาพรวม</p>
            )}
          </div>
        )}
        {tab === 'delivery' && (
          <p className="text-xs text-mocha">ถ้าดูได้แต่ยอดที่ได้รับสุทธิ ให้ใส่เป็นยอดขายรวม แล้วเว้นค่าหักไว้ได้เลย</p>
        )}
        <button className="btn btn-accent w-full" disabled={busy}>บันทึก</button>
      </form>

      <section className="space-y-2">
        <h2 className="text-sm font-bold text-mocha">รายการเดือนนี้ ({rows.length})</h2>
        {rows.map((r) => (
          <div key={r.id} className="card flex items-center justify-between gap-3 !py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {r.kind === 'income' ? SOURCE[r.source] : r.category}
                {r.orders_count > 0 && r.source !== 'pos' && ` · ${r.orders_count} ออเดอร์`}
              </p>
              <p className="text-xs text-mocha">
                {r.entry_date}
                {r.note && ` · ${r.note}`}
                {Array.isArray(r.items) && r.items.length > 0 && ` · ${r.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}`}
                {r.fee > 0 && ` · หัก ${baht(r.fee)}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <p className={`font-extrabold ${r.kind === 'income' ? 'text-emerald-700' : 'text-red-700'}`}>
                {r.kind === 'income' ? '+' : '−'}
                {baht(r.kind === 'income' ? r.amount - r.fee : r.amount)}
              </p>
              {!r.order_id && (
                <button className="text-lg text-mocha" onClick={() => remove(r)} aria-label="ลบ">×</button>
              )}
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="py-6 text-center text-sm text-mocha">ยังไม่มีรายการในเดือนนี้</p>}
      </section>
    </div>
  );
}
